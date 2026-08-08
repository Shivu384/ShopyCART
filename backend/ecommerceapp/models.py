from django.db import models
from django.conf import settings
from django.core.validators import MinValueValidator
from pgvector.django import VectorField


# ---------------------------------------------------------------------------
# Contact
# ---------------------------------------------------------------------------
class Contact(models.Model):
    name = models.CharField(max_length=50)
    email = models.EmailField()                         # was missing EmailField — fixed
    desc = models.TextField(max_length=500)
    phonenumber = models.CharField(max_length=20)       # was IntegerField — phones aren't ints

    def __str__(self):
        return f"{self.name} <{self.email}>"

    class Meta:
        ordering = ['-id']


# ---------------------------------------------------------------------------
# Product
# ---------------------------------------------------------------------------
class Product(models.Model):
    # product_id was `= models.AutoField` (missing parens — was a class ref, not a field).
    # Removed: Django creates `id` (BigAutoField) automatically via DEFAULT_AUTO_FIELD.
    product_name = models.CharField(max_length=100)
    category     = models.CharField(max_length=100, default="", db_index=True)   # filtered often
    subcategory  = models.CharField(max_length=50,  default="", db_index=True)   # filtered often
    price        = models.IntegerField(
        default=0,
        validators=[MinValueValidator(0)],              # application-level validation
    )
    desc  = models.CharField(max_length=300)
    image = models.ImageField(upload_to='images/images')
    
    # pgvector semantic embedding fields
    embedding    = VectorField(dimensions=384, null=True, blank=True)
    content_hash = models.CharField(max_length=64, blank=True)

    class Meta:
        ordering = ['product_name']
        constraints = [
            # DB-level constraint — price can never be negative even via raw SQL
            models.CheckConstraint(
                check=models.Q(price__gte=0),
                name='product_price_non_negative',
            )
        ]

    def __str__(self):
        return self.product_name


# ---------------------------------------------------------------------------
# KnowledgeChunk (RAG Chatbot FAQ & policy documents)
# ---------------------------------------------------------------------------
class KnowledgeChunk(models.Model):
    SOURCE_FAQ = "FAQ"
    SOURCE_POLICY = "POLICY"
    SOURCE_CHOICES = [
        (SOURCE_FAQ, "FAQ"),
        (SOURCE_POLICY, "Policy"),
    ]

    content     = models.TextField()
    source_type = models.CharField(max_length=20, choices=SOURCE_CHOICES, default=SOURCE_FAQ, db_index=True)
    metadata    = models.JSONField(default=dict, blank=True)
    embedding   = VectorField(dimensions=384, null=True, blank=True)
    created_at  = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        title = self.metadata.get("title", "Untitled Chunk")
        return f"[{self.source_type}] {title} — {self.content[:40]}"



# ---------------------------------------------------------------------------
# Orders
# ---------------------------------------------------------------------------
class Orders(models.Model):
    PAYMENT_PENDING = 'PENDING'
    PAYMENT_PAID    = 'PAID'
    PAYMENT_FAILED  = 'FAILED'
    PAYMENT_STATUS_CHOICES = [
        (PAYMENT_PENDING, 'Pending'),
        (PAYMENT_PAID,    'Paid'),
        (PAYMENT_FAILED,  'Failed'),
    ]

    order_id      = models.AutoField(primary_key=True)
    items_json    = models.JSONField(default=list)          # was CharField(5000) storing raw JSON
    amount        = models.IntegerField(default=0, validators=[MinValueValidator(0)])
    name          = models.CharField(max_length=90)
    email         = models.EmailField(db_index=True)        # was CharField — now proper + indexed
    address1      = models.CharField(max_length=200)
    address2      = models.CharField(max_length=200, blank=True, default="")
    city          = models.CharField(max_length=100)
    state         = models.CharField(max_length=100)
    zip_code      = models.CharField(max_length=100)
    oid           = models.CharField(max_length=150, blank=True)
    amountpaid    = models.CharField(max_length=500, blank=True, null=True)
    paymentstatus = models.CharField(
        max_length=20,
        blank=True,
        choices=PAYMENT_STATUS_CHOICES,
        default=PAYMENT_PENDING,
        db_index=True,                                      # filtered by payment status
    )
    phone      = models.CharField(max_length=30, default="")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']
        verbose_name_plural = 'Orders'

    def __str__(self):
        return f"Order #{self.order_id} — {self.name}"


# ---------------------------------------------------------------------------
# OrderUpdate
# ---------------------------------------------------------------------------
class OrderUpdate(models.Model):
    update_id   = models.AutoField(primary_key=True)
    order_id    = models.IntegerField(default=0, db_index=True)  # indexed: always used in filter
    update_desc = models.TextField(max_length=5000)
    delivered   = models.BooleanField(default=False)
    timestamp   = models.DateTimeField(auto_now_add=True)        # was DateField — DateTimeField better

    class Meta:
        ordering = ['timestamp']

    def __str__(self):
        return f"Update for order #{self.order_id}: {self.update_desc[:40]}"


# ---------------------------------------------------------------------------
# Cart  (new — for DRF API; one cart per user)
# ---------------------------------------------------------------------------
class Cart(models.Model):
    user       = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='cart',
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"Cart of {self.user.username}"

    @property
    def total(self):
        return sum(item.subtotal for item in self.items.select_related('product'))

    @property
    def item_count(self):
        return self.items.count()


# ---------------------------------------------------------------------------
# CartItem  (new — each line in a user's cart)
# ---------------------------------------------------------------------------
class CartItem(models.Model):
    cart     = models.ForeignKey(Cart, on_delete=models.CASCADE, related_name='items')
    product  = models.ForeignKey(Product, on_delete=models.CASCADE)
    quantity = models.PositiveIntegerField(default=1)

    class Meta:
        unique_together = ('cart', 'product')             # one row per product per cart

    def __str__(self):
        return f"{self.quantity}× {self.product.product_name}"

    @property
    def subtotal(self):
        return self.product.price * self.quantity