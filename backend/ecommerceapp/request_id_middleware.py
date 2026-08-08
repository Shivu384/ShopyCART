"""
backend/ecommerceapp/request_id_middleware.py

RequestIDMiddleware — generates and propagates a unique X-Request-ID header
for each HTTP request so that a single request can be traced across:
  - Django view logs
  - Celery task logs (passed as task keyword argument)
  - External API calls

Why this matters:
  In a distributed/async system, logs from different services are interleaved.
  Without a correlation ID, debugging a failed order (which triggers emails,
  PDF generation, and cache invalidation across 3+ services) is extremely hard.
  With X-Request-ID, you can grep all services for a single ID and reconstruct
  the exact timeline of events.
"""
import uuid
import logging
import threading

logger = logging.getLogger(__name__)

# Thread-local storage so the request ID is accessible anywhere in the process
# without passing it through every function call
_local = threading.local()


def get_current_request_id() -> str:
    """Return the current request's ID, or 'no-request-id' if called outside a request."""
    return getattr(_local, 'request_id', 'no-request-id')


class RequestIDMiddleware:
    """
    Django middleware that:
    1. Reads X-Request-ID from the incoming request (useful if a load balancer sets it)
    2. Generates a new UUID if no ID is present
    3. Stores it in thread-local so log formatters can access it
    4. Attaches it to the response header so clients/frontends can correlate errors
    """

    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        # Use the upstream ID if provided (e.g. from nginx or Vercel), else generate
        request_id = request.headers.get('X-Request-ID') or str(uuid.uuid4())

        # Store in thread-local for the duration of this request
        _local.request_id = request_id

        # Attach to request object for use in views/serializers
        request.request_id = request_id

        response = self.get_response(request)

        # Propagate the ID in the response so frontend and nginx logs can correlate
        response['X-Request-ID'] = request_id

        return response
