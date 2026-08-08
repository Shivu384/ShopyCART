# locust/locustfile.py — ShopyCart load test scenarios
#
# Run (100 users, 30s ramp-up, target local backend):
#   locust -f locustfile.py --host=http://localhost:8000 \
#          --users=100 --spawn-rate=3 --run-time=3m --headless \
#          --html=report.html
#
# Or open the interactive web UI:
#   locust -f locustfile.py --host=http://localhost:8000

import random
from locust import HttpUser, task, between, tag


# ──────────────────────────────────────────────────────────────────────────────
# Shared product IDs — update these after running seed_products
# ──────────────────────────────────────────────────────────────────────────────
PRODUCT_IDS = [1, 2, 3, 4, 5, 6]

SEARCH_KEYWORDS = [
    "headphones", "backpack", "keyboard", "hoodie", "speakers", "bag",
    "audio", "fashion", "electronics", "clothing",
]

SEMANTIC_QUERIES = [
    "something warm to wear in winter",
    "wireless audio with good bass",
    "productivity tools for desk setup",
    "travel essentials lightweight",
    "premium everyday carry",
]


class StorefrontUser(HttpUser):
    """
    Simulates a realistic shopping journey:
      1. Browse product list (most common action)
      2. View a random product detail page
      3. Occasionally add to cart (requires login — skipped for anonymous users)
      4. Rarely trigger a checkout (rarely tested to avoid polluting order data)

    wait_time = between(1, 5) simulates human reading/thinking time between actions.
    This is critical for realistic load tests — without it you measure concurrency,
    not realistic throughput.
    """
    wait_time = between(1, 5)

    @task(10)
    @tag("product-list")
    def browse_product_list(self):
        """Most frequent action — browse the product catalog."""
        params = {}
        if random.random() < 0.3:
            params["category"] = random.choice(["Electronics", "Fashion"])
        if random.random() < 0.2:
            params["ordering"] = random.choice(["price", "-price"])

        with self.client.get(
            "/api/v1/products/",
            params=params,
            name="/api/v1/products/ [list]",
            catch_response=True,
        ) as response:
            if response.status_code == 200:
                response.success()
            else:
                response.failure(f"Unexpected status {response.status_code}")

    @task(5)
    @tag("product-detail")
    def view_product_detail(self):
        """View a specific product page."""
        product_id = random.choice(PRODUCT_IDS)
        with self.client.get(
            f"/api/v1/products/{product_id}/",
            name="/api/v1/products/[id]/ [detail]",
            catch_response=True,
        ) as response:
            if response.status_code in (200, 404):
                response.success()
            else:
                response.failure(f"Unexpected status {response.status_code}")

    @task(3)
    @tag("keyword-search")
    def keyword_search(self):
        """Simulate keyword search — baseline to compare against semantic search."""
        query = random.choice(SEARCH_KEYWORDS)
        with self.client.get(
            "/api/v1/products/",
            params={"search": query},
            name="/api/v1/products/ [keyword-search]",
            catch_response=True,
        ) as response:
            if response.status_code == 200:
                response.success()
            else:
                response.failure(f"Unexpected status {response.status_code}")

    @task(2)
    @tag("categories")
    def fetch_categories(self):
        """Fetch category list (cached — should be very fast)."""
        self.client.get(
            "/api/v1/products/categories/",
            name="/api/v1/products/categories/",
        )

    @task(1)
    @tag("health")
    def health_check(self):
        """Validate the health endpoint stays responsive under load."""
        with self.client.get(
            "/health/",
            name="/health/ [liveness]",
            catch_response=True,
        ) as response:
            if response.status_code == 200:
                response.success()
            else:
                response.failure(f"Health check returned {response.status_code}")


class SemanticSearchUser(HttpUser):
    """
    Hammers the semantic search endpoint specifically.
    Compare its p95 latency and RPS against StorefrontUser's keyword_search task
    to measure the overhead of embedding generation per query.

    Expected finding: semantic search will be significantly slower per request
    (embedding inference on CPU). The solution is to add a cache layer for
    popular/repeated queries.
    """
    wait_time = between(0.5, 2)   # More aggressive — simulating a search-heavy user

    @task
    @tag("semantic-search")
    def semantic_search(self):
        query = random.choice(SEMANTIC_QUERIES)
        with self.client.get(
            "/api/v1/products/semantic-search/",
            params={"q": query},
            name="/api/v1/products/semantic-search/ [semantic]",
            catch_response=True,
        ) as response:
            if response.status_code == 200:
                data = response.json()
                if isinstance(data, list):
                    response.success()
                else:
                    response.failure("Expected list response")
            elif response.status_code == 500:
                response.failure("Server error on semantic search")
            else:
                response.success()   # 400 (missing q) is still a valid test case
