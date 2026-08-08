# RAG Customer Support Chatbot with Tool-Calling

This document details the Retrieval-Augmented Generation (RAG) customer support chatbot implemented in the ShopyCart backend.

---

## 🤖 Chatbot Architecture

The support assistant answers questions about shipping policy, return rules, payment details, and search catalog items using local pgvector retrieval, and calls a secure tool to check actual customer orders.

```mermaid
sequenceDiagram
    autonumber
    actor User as Next.js Client
    participant API as Django /api/chat/
    participant DB as Postgres DB (pgvector)
    participant LLM as Groq API (Llama 3.1)

    User->>API: POST /api/chat/ { "message": "Where is order #5?" }
    API->>DB: Cosine Similarity Context Lookup (q="Where is order #5?")
    DB-->>API: Returns matching FAQ chunks & products
    API->>LLM: Call Llama 3.1 8B (history + context + tools list) [Non-Stream]
    
    alt Model requests order lookup tool
        LLM-->>API: Tool Call: get_order_status(order_id=5)
        Note over API: Auth Check: Verify request user email
        API->>DB: Query Orders: get(order_id=5, email=user.email)
        DB-->>API: Returns order details & tracking logs
        API->>LLM: Send tool result context to LLM
        API->>LLM: Stream final response tokens [Stream=True]
        LLM-->>User: Server-Sent Events (SSE) data tokens
    else No tool call requested
        LLM-->>User: Stream initial text tokens directly
    end
```

---

## 🛠️ Integrated Tool: `get_order_status`

To provide dynamic data (and avoid hallucinating tracking updates), the chatbot integrates a tool call schema:

```json
{
  "name": "get_order_status",
  "description": "Look up payment and shipping status of an order using its order_id.",
  "parameters": {
    "type": "object",
    "properties": {
      "order_id": { "type": "integer" }
    },
    "required": ["order_id"]
  }
}
```

### 🛡️ Authentication & Scoped Queries Guard
1.  **Auth Check**: If the user is anonymous (not logged in) and asks about "my order", the backend intercepts the tool call request and outputs: *"To check your order status, please sign in to your ShopyCart account first."*
2.  **Email Scope Guard**: When querying the order database, we match the `order_id` **and** force the query to check `email=request.user.email` (decoded from the user's secure HTTP session). This prevents a user from querying order `#12` if it belongs to another customer's email.

---

## 🌊 SSE Streaming Response

The chatbot returns a `StreamingHttpResponse` with `content-type: text/event-stream`.
- **Why Streaming?** Llama 3.1 takes 500ms to 2s to generate a complete answer. Streaming yields tokens character-by-character immediately as they are computed, lowering perceived latency to under 50ms.
- **Data Shape**:
  ```http
  data: {"text": "Hello"}
  data: {"text": " there"}
  ```

---

## 🗣️ Interview Q&A Cheatsheet

### Q: Why run a two-phase call (non-streaming, then streaming) for Tool-calling?
> In standard OpenAI/Groq compatible APIs, tool calls are processed in full before the final response is generated. When a model decides to execute a function, it halts text output and returns the function arguments block.
> By making an initial non-streaming check, we determine if we need to execute local DB functions. If yes, we run the function, append the results, and then stream the final text generation. If no tool is requested, we stream the text response directly.

### Q: How do you handle chat history memory at scale?
> In this implementation, we read the conversation history directly from the frontend request payload (to keep the backend stateless). For production, we load/save history from Redis under `chat_history:<session_id>` with a 30-minute Time-To-Live (TTL) to avoid token context bloat and secure server-side session persistence.

### Q: What happens if the context retrieved from vector search is irrelevant?
> We use strict system prompt instructions: *"Answer questions ONLY using the retrieved context. If the context does not contain the answer, say: 'I am sorry, I don't have that information. Is there anything else I can help you with?'"* This limits hallucination and keeps the bot focused strictly on support.
