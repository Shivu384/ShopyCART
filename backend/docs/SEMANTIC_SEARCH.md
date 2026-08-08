# Semantic Product Search (Vector-based)

This document describes the pgvector-based semantic product search integration in the ShopyCart backend.

---

## 🚀 Concept Overview

Keyword-based search (like SQL `LIKE` or basic search indexes) fails to understand search *intent* and *synonyms*. For example, searching for "winter clothing" won't match a product described as "organic cotton loops warm hoodie" unless the words "winter" or "clothing" are explicitly typed.

Semantic Search solves this by projecting text into a high-dimensional vector space (using a neural network). Sentences with similar meanings are located close to each other, allowing us to find products based on conceptual similarity.

```
"winter clothing"  ──[Embedding Model]──> [ 0.12, -0.45, 0.88, ... ]
                                                      │
                                                      ▼  (Cosine Distance)
"organic cotton warm hoodie" ─────────────> [ 0.14, -0.41, 0.82, ... ] (Similarity: 88%)
```

---

## 🧠 Model Choice: `all-MiniLM-L6-v2`

We use the **SentenceTransformers all-MiniLM-L6-v2** model:
- **Why this model?** It is extremely lightweight (only 80MB), runs entirely locally on CPU, has zero inference API cost, is fast (generates query embeddings in <15ms), and produces high-quality 384-dimensional vectors.
- **Input Text**: We combine the product's `product_name` and `desc` (description) to compute the embedding.

---

## ⚙️ Ingestion & Signal Automation

- **Management Command**: `python manage.py generate_product_embeddings`
  - Scans all products in the database.
  - **Idempotency**: Computes an MD5 hash of `product_name + desc` and stores it in `content_hash`. It skips any product whose current text hash matches the stored `content_hash`, avoiding redundant embedding recalculations.
- **Signals**: When a product is created or updated via the Django Admin panel or shell, a `post_save` signal computes the content hash. If changed, it fires a background Celery task `generate_single_product_embedding.delay(product_id)` to re-embed the product asynchronously.

---

## 🔍 Cosine Similarity & Fallback Architecture

### 1. Production (pgvector on Postgres)
The pgvector extension adds a custom `vector` column type and vector distance operators to Postgres.
We use the cosine distance operator `<=>` (annotated in Django as `1 - CosineDistance('embedding', query_vector)`).
Queries are extremely fast and can be indexed for scale.

### 2. Development Fallback (Numpy on SQLite)
SQLite does not support `pgvector` or vector types. To allow developers to run the project locally on SQLite without setup friction, our `SemanticSearchView` implements an automatic fallback:
- If the database engine is SQLite, it fetches all products with embeddings, loads their vectors into memory, computes cosine similarities using `numpy.dot()`, and returns the top matches.

---

## 🗣️ Interview Q&A Cheatsheet

### Q: How does Cosine Similarity differ from Euclidean (L2) distance for text search?
> Euclidean distance checks the straight-line distance between two vector coordinates. Cosine similarity checks the angle difference between the two vector directions, ignoring magnitude. In text retrieval, document length can scale magnitude, making Cosine similarity the standard choice since we care about semantic direction rather than document length.

### Q: How do you scale vector search in Postgres as the catalog grows to millions of products?
> We build vector indexes. pgvector supports two index types:
> 1. **HNSW (Hierarchical Navigable Small World)**: Creates a multi-layer graph index. Highly performant with very high recall, but takes longer to build and consumes more memory.
> 2. **IVFFlat (Inverted File with Flat Estimates)**: Divides vectors into clusters. Faster build times and less memory, but requires periodic rebuilding as data distributions shift.
