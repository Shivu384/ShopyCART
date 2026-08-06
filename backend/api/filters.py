"""
django-filter FilterSet for Product queries.

Supports:
  ?category=Electronics
  ?subcategory=Headphones
  ?min_price=500
  ?max_price=5000
  ?search=sony          (icontains on product_name + desc)
"""
import django_filters
from ecommerceapp.models import Product


class ProductFilter(django_filters.FilterSet):
    # Price range filters — user-friendly names (min_price / max_price)
    min_price = django_filters.NumberFilter(field_name='price', lookup_expr='gte',
                                            label='Minimum price')
    max_price = django_filters.NumberFilter(field_name='price', lookup_expr='lte',
                                            label='Maximum price')

    # Text search across name and description (case-insensitive)
    search = django_filters.CharFilter(field_name='product_name',
                                       lookup_expr='icontains',
                                       label='Search by name')

    class Meta:
        model  = Product
        fields = ['category', 'subcategory']   # exact match on these two
