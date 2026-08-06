# Asynchronous Task Processing with Celery & Redis

This document explains the asynchronous architecture of the ShopyCart backend using Celery with Redis as the broker and result store.

---

## 🛠️ Celery Architecture Overview

We offload time-consuming, network-bound, or resource-heavy operations to background workers. This keeps our HTTP request/response cycle under 50ms, improving user experience and server throughput.

```
[ Django HTTP Request ] ───( .delay() )───> [ Redis Broker (Queue) ]
                                                   │
                                                   ▼
                                            [ Celery Worker ] ───> [ reportlab PDF / SMTP Email ]
```

---

## 📋 Celery Tasks & Triggers

We have migrated 5 synchronous operations to Celery tasks and set up 1 daily periodic task (Celery Beat):

| Task Name / Path | Triggered By | Why Asynchronous? | Retry Strategy |
| :--- | :--- | :--- | :--- |
| `send_activation_email` | User signup (`authcart` views & API `RegisterView`) | SMTP server roundtrips take 1-3 seconds. Users expect immediate signup feedback. | 3 retries with exponential backoff (`60s`, `120s`, `240s`) |
| `send_password_reset_email` | Password reset request | Avoid blocking the HTTP threads with email network overhead. | 3 retries with exponential backoff (`60s`, `120s`, `240s`) |
| `send_order_confirmation_email`| Successful Paytm callback verification | Webhooks (like Paytm's) require quick HTTP responses (usually < 2 seconds). Sending email synchronously risks webhook timeout/retries. | 3 retries with exponential backoff (`60s`, `120s`, `240s`) |
| `send_contact_notification_email`| Contact form submission | Sending admin emails shouldn't block the user's confirmation message. | 3 retries with exponential backoff (`60s`, `120s`, `240s`) |
| `generate_order_invoice_pdf` | Successful Paytm callback verification | Rendering PDFs is CPU-heavy and takes 500ms to 2s. We do it asynchronously and save it to media storage. | No retry needed (idempotent; overwrites previous file on error resolution). |
| `flag_abandoned_orders` *(Beat)*| Cron schedule (Daily at 02:00 UTC) | Periodic cleanup job. Identifies orders stuck in "PENDING" for >24h and marks them "FAILED". | Run once daily. Idempotent logic. |

---

## 🔁 Retry Logic & Exponential Backoff

Emails can fail due to temporary network issues or SMTP rate limits. All email tasks are decorated with automatic retry policies:

```python
@shared_task(bind=True, max_retries=3)
def send_email_task(self, ...):
    try:
        # send email logic...
    except Exception as exc:
        # base countdown is 60s. Formula: 60 * (2^retry_count)
        # Attempt 1 failed -> wait 60s
        # Attempt 2 failed -> wait 120s
        # Attempt 3 failed -> wait 240s
        raise self.retry(exc=exc, countdown=60 * (2 ** self.request.retries))
```

---

## 📜 PDF Invoice Generation

We use **ReportLab** to generate styling-rich PDF invoices.
- **Why ReportLab?** It is a pure Python library. Unlike WeasyPrint, it doesn't require complex binary GTK/Pango installations on the server, making it highly portable (works on local Windows dev and light Docker containers).
- **Storage**: Invoices are saved under `media/invoices/invoice_<order_id>.pdf` and can be retrieved by the frontend or attached directly to emails.

---

## 🗣️ Interview Q&A Cheatsheet

### Q: Why use Celery instead of threading or async/await (ASGI/coroutines) in Django?
> Async/await and threading still run inside the main Django application process. If a task crashes the process, consumes all CPU (like PDF rendering), or leaks memory, it directly impacts web request performance. Celery runs tasks in a completely separate process (often on a different server/container). It also provides built-in message queuing, persistent retry states, scheduling (beat), and distributed scaling which standard threading cannot provide.

### Q: What is Celery Beat, and how does it schedule tasks?
> Celery Beat is a scheduler service. It reads the schedule configured in settings (`CELERY_BEAT_SCHEDULE`) and kicks off tasks by pushing messages to the Redis broker at specified intervals (like a cron daemon). It does *not* execute tasks itself; it only queues them for Celery Workers.

### Q: How do you prevent two Celery Beat instances from triggering the same periodic task twice?
> For scaled production environments, we run only a single Celery Beat container instance to avoid duplicate scheduling. Alternatively, we use distributed locking (e.g. using `django-celery-beat` database scheduler or Redis lock via `redlock`) to ensure only one worker processes the task even if duplicate events are dispatched.
