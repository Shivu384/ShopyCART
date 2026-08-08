"""
tasks.py — Celery async tasks for the ShopyCart backend.

All tasks use @shared_task so they work without a hard reference to the app instance
and can be called from any Django app (or from tests without a running broker).

Retry strategy (for email tasks):
  - max_retries = 3
  - Exponential backoff: delay = BASE_COUNTDOWN * 2^retry_count
    retry 0 (first fail) → wait  60s
    retry 1              → wait 120s
    retry 2              → wait 240s
  - After 3 failures the task enters FAILURE state and logs the error.

Beat task (flag_abandoned_orders):
  - Scheduled via CELERY_BEAT_SCHEDULE in settings.py
  - Runs daily at 02:00 UTC
  - Idempotent — safe to run multiple times
"""
import logging
import os
from datetime import timedelta

from celery import shared_task
from django.conf import settings
from django.core.mail import EmailMessage
from django.template.loader import render_to_string
from django.utils import timezone

logger = logging.getLogger(__name__)

MAX_RETRIES    = 3
BASE_COUNTDOWN = 60   # seconds; doubles on each retry (60 → 120 → 240)


# ─────────────────────────────────────────────────────────────────────────────
# Helpers
# ─────────────────────────────────────────────────────────────────────────────

def _backoff(retry_count: int) -> int:
    """Exponential backoff: 60s, 120s, 240s."""
    return BASE_COUNTDOWN * (2 ** retry_count)


def _send(subject: str, body: str, to: list[str], html: bool = False) -> None:
    """Build and send an EmailMessage. Raises on SMTP error (triggers retry)."""
    from_email = settings.EMAIL_HOST_USER or 'noreply@shopycart.com'
    msg = EmailMessage(subject=subject, body=body, from_email=from_email, to=to)
    if html:
        msg.content_subtype = 'html'
    msg.send()


# ─────────────────────────────────────────────────────────────────────────────
# Task 1 — Order Confirmation Email
# ─────────────────────────────────────────────────────────────────────────────

@shared_task(
    bind=True,
    max_retries=MAX_RETRIES,
    name='ecommerceapp.tasks.send_order_confirmation_email',
)
def send_order_confirmation_email(self, order_id: int) -> dict:
    """
    Send an order confirmation email to the customer after successful payment.

    Triggered by: ecommerceapp.views.handlerequest() when Paytm confirms PAID.
    Async because: SMTP latency (1–10s) must not block the Paytm callback response.
    Retry:         3× exponential backoff on SMTP failures.
    """
    from ecommerceapp.models import Orders

    try:
        order = Orders.objects.get(order_id=order_id)
        subject = f'Order Confirmation — ShopyCart #{order_id}'
        body = (
            f'Hi {order.name},\n\n'
            f'Your order #{order_id} has been confirmed and payment received.\n\n'
            f'  Amount paid  : ₹{order.amountpaid}\n'
            f'  Paytm TXN ID : {order.oid}\n'
            f'  Shipping to  : {order.address1}, {order.city}, {order.state} – {order.zip_code}\n\n'
            f'We will notify you once your order is shipped.\n\n'
            f'Thank you for shopping with ShopyCart!\n'
        )
        _send(subject, body, [order.email])
        logger.info('[TASK] Confirmation email → %s (order #%s)', order.email, order_id)
        return {'status': 'sent', 'order_id': order_id, 'recipient': order.email}

    except Orders.DoesNotExist:
        logger.error('[TASK] Order #%s not found — skip confirmation email', order_id)
        return {'status': 'skipped', 'reason': 'order_not_found'}

    except Exception as exc:
        logger.warning(
            '[TASK] Confirmation email failed for order #%s (attempt %s): %s',
            order_id, self.request.retries + 1, exc,
        )
        raise self.retry(exc=exc, countdown=_backoff(self.request.retries))


# ─────────────────────────────────────────────────────────────────────────────
# Task 2 — Account Activation Email
# ─────────────────────────────────────────────────────────────────────────────

@shared_task(
    bind=True,
    max_retries=MAX_RETRIES,
    name='ecommerceapp.tasks.send_activation_email',
)
def send_activation_email(
    self,
    user_id: int,
    uidb64: str,
    token: str,
    domain: str = '127.0.0.1:8000',
) -> dict:
    """
    Send account activation link email to a new user.

    Triggered by: authcart.views.signup() and api.views.RegisterView.
    Async because: SMTP delays should not slow down the signup HTTP response.
    Retry:         3× exponential backoff.
    """
    from django.contrib.auth.models import User

    try:
        user = User.objects.get(pk=user_id)
        subject = 'Activate Your ShopyCart Account'
        body = render_to_string('activate.html', {
            'user':   user,
            'domain': domain,
            'uidb64': uidb64,
            'token':  token,
        })
        _send(subject, body, [user.email], html=True)
        logger.info('[TASK] Activation email → %s (user #%s)', user.email, user_id)
        return {'status': 'sent', 'user_id': user_id}

    except User.DoesNotExist:
        logger.error('[TASK] User #%s not found — skip activation email', user_id)
        return {'status': 'skipped', 'reason': 'user_not_found'}

    except Exception as exc:
        logger.warning(
            '[TASK] Activation email failed for user #%s (attempt %s): %s',
            user_id, self.request.retries + 1, exc,
        )
        raise self.retry(exc=exc, countdown=_backoff(self.request.retries))


# ─────────────────────────────────────────────────────────────────────────────
# Task 3 — Password Reset Email
# ─────────────────────────────────────────────────────────────────────────────

@shared_task(
    bind=True,
    max_retries=MAX_RETRIES,
    name='ecommerceapp.tasks.send_password_reset_email',
)
def send_password_reset_email(
    self,
    user_id: int,
    uid: str,
    token: str,
    domain: str = '127.0.0.1:8000',
) -> dict:
    """
    Send a password reset link email.

    Triggered by: authcart.views.RequestResetEmailView.post().
    Async because: Users expect an instant 'Check your inbox' response.
    Retry:         3× exponential backoff.
    """
    from django.contrib.auth.models import User

    try:
        user = User.objects.get(pk=user_id)
        subject = '[ShopyCart] Reset Your Password'
        body = render_to_string('reset-user-password.html', {
            'domain': domain,
            'uid':    uid,
            'token':  token,
        })
        _send(subject, body, [user.email], html=True)
        logger.info('[TASK] Password reset email → %s (user #%s)', user.email, user_id)
        return {'status': 'sent', 'user_id': user_id}

    except User.DoesNotExist:
        logger.error('[TASK] User #%s not found — skip password reset email', user_id)
        return {'status': 'skipped', 'reason': 'user_not_found'}

    except Exception as exc:
        logger.warning(
            '[TASK] Password reset email failed for user #%s (attempt %s): %s',
            user_id, self.request.retries + 1, exc,
        )
        raise self.retry(exc=exc, countdown=_backoff(self.request.retries))


# ─────────────────────────────────────────────────────────────────────────────
# Task 4 — Contact Form Notification
# ─────────────────────────────────────────────────────────────────────────────

@shared_task(
    bind=True,
    max_retries=MAX_RETRIES,
    name='ecommerceapp.tasks.send_contact_notification_email',
)
def send_contact_notification_email(self, contact_id: int) -> dict:
    """
    Notify the admin inbox when a new contact form message arrives.

    Triggered by: api.views.ContactViewSet.create() and ecommerceapp.views.contact().
    Async because: The sender's 'Thank you' response must be instant — admin
                   notification is fire-and-forget.
    Retry:         3× exponential backoff.
    """
    from ecommerceapp.models import Contact

    try:
        contact = Contact.objects.get(pk=contact_id)
        admin_email = settings.EMAIL_HOST_USER or ''

        if not admin_email:
            logger.warning('[TASK] No EMAIL_HOST_USER set — skip contact notification')
            return {'status': 'skipped', 'reason': 'no_admin_email'}

        subject = f'[ShopyCart Contact] New message from {contact.name}'
        body = (
            f'New contact form submission:\n\n'
            f'  Name  : {contact.name}\n'
            f'  Email : {contact.email}\n'
            f'  Phone : {contact.phonenumber}\n\n'
            f'Message:\n{contact.desc}\n\n'
            f'Reply directly to: {contact.email}'
        )
        msg = EmailMessage(
            subject=subject,
            body=body,
            from_email=settings.EMAIL_HOST_USER,
            to=[admin_email],
            reply_to=[contact.email],
        )
        msg.send()
        logger.info('[TASK] Contact notification → admin (contact #%s)', contact_id)
        return {'status': 'sent', 'contact_id': contact_id}

    except Contact.DoesNotExist:
        logger.error('[TASK] Contact #%s not found', contact_id)
        return {'status': 'skipped', 'reason': 'contact_not_found'}

    except Exception as exc:
        logger.warning(
            '[TASK] Contact notification failed for #%s (attempt %s): %s',
            contact_id, self.request.retries + 1, exc,
        )
        raise self.retry(exc=exc, countdown=_backoff(self.request.retries))


# ─────────────────────────────────────────────────────────────────────────────
# Task 5 — PDF Invoice Generation (ReportLab)
# ─────────────────────────────────────────────────────────────────────────────

@shared_task(
    name='ecommerceapp.tasks.generate_order_invoice_pdf',
    ignore_result=False,
)
def generate_order_invoice_pdf(order_id: int) -> dict:
    """
    Generate a PDF invoice for a paid order using ReportLab.
    Saves to media/invoices/invoice_<order_id>.pdf.

    Triggered by: ecommerceapp.views.handlerequest() after PAID status confirmed.
    Async because: PDF rendering (0.5–2s) must not block the Paytm webhook callback.
    No retry:      Idempotent — running twice overwrites the same file safely.
    """
    from reportlab.lib.pagesizes import A4
    from reportlab.lib.units import cm
    from reportlab.lib import colors
    from reportlab.lib.styles import getSampleStyleSheet
    from reportlab.platypus import (
        SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, HRFlowable,
    )
    from ecommerceapp.models import Orders

    try:
        order = Orders.objects.get(order_id=order_id)
    except Orders.DoesNotExist:
        logger.error('[TASK] Order #%s not found — cannot generate invoice', order_id)
        return {'status': 'skipped', 'reason': 'order_not_found'}

    # Ensure output directory exists
    invoice_dir = os.path.join(settings.MEDIA_ROOT, 'invoices')
    os.makedirs(invoice_dir, exist_ok=True)
    pdf_path = os.path.join(invoice_dir, f'invoice_{order_id}.pdf')

    try:
        doc    = SimpleDocTemplate(pdf_path, pagesize=A4, rightMargin=2*cm, leftMargin=2*cm)
        styles = getSampleStyleSheet()
        story  = []

        # ── Header ────────────────────────────────────────────────────────────
        story.append(Paragraph('🛒 ShopyCart', styles['Title']))
        story.append(Paragraph(f'Invoice — Order #{order_id}', styles['Heading2']))
        story.append(HRFlowable(width='100%', thickness=1, color=colors.HexColor('#2d6a4f')))
        story.append(Spacer(1, 0.4 * cm))

        # ── Customer details ─────────────────────────────────────────────────
        story.append(Paragraph(f'<b>Customer</b>: {order.name}', styles['Normal']))
        story.append(Paragraph(f'<b>Email</b>: {order.email}', styles['Normal']))
        story.append(Paragraph(f'<b>Phone</b>: {order.phone}', styles['Normal']))
        story.append(Paragraph(
            f'<b>Shipping address</b>: {order.address1}'
            + (f', {order.address2}' if order.address2 else '')
            + f', {order.city}, {order.state} — {order.zip_code}',
            styles['Normal'],
        ))
        story.append(Spacer(1, 0.4 * cm))

        # ── Payment details ──────────────────────────────────────────────────
        story.append(Paragraph(f'<b>Order date</b>: {order.created_at.strftime("%d %b %Y, %H:%M UTC")}', styles['Normal']))
        story.append(Paragraph(f'<b>Paytm TXN ID</b>: {order.oid}', styles['Normal']))
        story.append(Paragraph(f'<b>Payment status</b>: {order.paymentstatus}', styles['Normal']))
        story.append(Spacer(1, 0.5 * cm))

        # ── Items table ──────────────────────────────────────────────────────
        items = order.items_json if isinstance(order.items_json, list) else []
        if items:
            col_w = [8.5*cm, 2.5*cm, 3*cm, 3*cm]
            table_data = [['Product', 'Qty', 'Unit Price', 'Subtotal']]
            for item in items:
                name     = item.get('name', 'N/A')
                qty      = item.get('qty', 1)
                price    = item.get('price', 0)
                subtotal = price * qty
                table_data.append([name, str(qty), f'₹{price}', f'₹{subtotal}'])
            table_data.append(['', '', 'Total', f'₹{order.amountpaid}'])

            HEADER_BG  = colors.HexColor('#2d6a4f')
            STRIPE_BG  = colors.HexColor('#f0f7f4')

            tbl = Table(table_data, colWidths=col_w)
            tbl.setStyle(TableStyle([
                # Header row
                ('BACKGROUND',   (0, 0), (-1, 0), HEADER_BG),
                ('TEXTCOLOR',    (0, 0), (-1, 0), colors.white),
                ('FONTNAME',     (0, 0), (-1, 0), 'Helvetica-Bold'),
                ('FONTSIZE',     (0, 0), (-1, 0), 11),
                # Body stripes
                ('ROWBACKGROUNDS', (0, 1), (-1, -2), [colors.white, STRIPE_BG]),
                # Total row
                ('FONTNAME',     (0, -1), (-1, -1), 'Helvetica-Bold'),
                ('LINEABOVE',    (0, -1), (-1, -1), 1, colors.HexColor('#2d6a4f')),
                # General
                ('ALIGN',        (1, 0), (-1, -1), 'CENTER'),
                ('VALIGN',       (0, 0), (-1, -1), 'MIDDLE'),
                ('ROWPADDING',   (0, 0), (-1, -1), 6),
                ('GRID',         (0, 0), (-1, -1), 0.3, colors.HexColor('#cccccc')),
            ]))
            story.append(tbl)
        else:
            story.append(Paragraph(f'<b>Total amount paid</b>: ₹{order.amountpaid}', styles['Normal']))

        story.append(Spacer(1, 1 * cm))
        story.append(Paragraph('Thank you for shopping with ShopyCart!', styles['Italic']))

        doc.build(story)
        logger.info('[TASK] Invoice PDF saved: %s', pdf_path)
        return {'status': 'generated', 'path': pdf_path, 'order_id': order_id}

    except Exception as exc:
        logger.error('[TASK] PDF generation failed for order #%s: %s', order_id, exc)
        return {'status': 'error', 'reason': str(exc)}


# ─────────────────────────────────────────────────────────────────────────────
# Task 6 — Flag Abandoned Orders (Celery Beat — Daily)
# ─────────────────────────────────────────────────────────────────────────────

@shared_task(name='ecommerceapp.tasks.flag_abandoned_orders')
def flag_abandoned_orders() -> dict:
    """
    Celery Beat task — runs every day at 02:00 UTC.

    Marks orders stuck in PENDING for more than 24 hours as FAILED.
    Business rule: after 24h with no Paytm callback, the payment session is
    certainly expired and the order will never complete.

    Idempotent: running twice on the same orders has no additional effect.
    """
    from ecommerceapp.models import Orders, OrderUpdate

    cutoff    = timezone.now() - timedelta(hours=24)
    abandoned = Orders.objects.filter(
        paymentstatus=Orders.PAYMENT_PENDING,
        created_at__lt=cutoff,
    )
    count = abandoned.count()

    if count == 0:
        logger.info('[BEAT] flag_abandoned_orders: no abandoned orders.')
        return {'status': 'ok', 'flagged': 0}

    # Create audit trail before bulk update
    OrderUpdate.objects.bulk_create([
        OrderUpdate(
            order_id=order.order_id,
            update_desc=(
                'Order automatically flagged as FAILED: '
                'no payment received within 24 hours.'
            ),
        )
        for order in abandoned
    ])

    abandoned.update(paymentstatus=Orders.PAYMENT_FAILED)
    logger.info('[BEAT] flag_abandoned_orders: flagged %s orders as FAILED.', count)
    return {'status': 'ok', 'flagged': count}


# ─────────────────────────────────────────────────────────────────────────────
# Task 7 — Generate Single Product Embedding (CPU local model)
# ─────────────────────────────────────────────────────────────────────────────

@shared_task(name='ecommerceapp.tasks.generate_single_product_embedding')
def generate_single_product_embedding(product_id: int) -> dict:
    """
    Generate and save a 384-dimensional semantic embedding for a single product.

    Triggered by: post_save signal on the Product model.
    Async because: downloading/running sentence-transformers is CPU/network heavy
                   and must not block HTTP threads or admin panel saves.
    """
    import hashlib
    from ecommerceapp.models import Product
    from ecommerceapp.cache_utils import invalidate_product_cache

    try:
        product = Product.objects.get(pk=product_id)
        text = f"{product.product_name} {product.desc}".strip()
        text_hash = hashlib.md5(text.encode('utf-8'), usedforsecurity=False).hexdigest()

        # Check if already processed
        if product.content_hash == text_hash and product.embedding is not None:
            return {'status': 'skipped', 'reason': 'content_unchanged', 'product_id': product_id}

        from sentence_transformers import SentenceTransformer
        model = SentenceTransformer('all-MiniLM-L6-v2')
        embedding_vector = model.encode(text).tolist()

        product.embedding = embedding_vector
        product.content_hash = text_hash
        product.save()

        # Invalidate the product lists/details cache since product data changed
        invalidate_product_cache(product_id)

        logger.info("[TASK] Generated vector embedding for product id=%s (%s)", product_id, product.product_name)
        return {'status': 'success', 'product_id': product_id}

    except Product.DoesNotExist:
        logger.error("[TASK] Product id=%s not found — skip embedding generation", product_id)
        return {'status': 'skipped', 'reason': 'product_not_found'}
    except Exception as exc:
        logger.error("[TASK] Failed embedding generation for product id=%s: %s", product_id, exc)
        return {'status': 'error', 'reason': str(exc)}

