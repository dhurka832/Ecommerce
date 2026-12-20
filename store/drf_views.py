from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated, AllowAny
from rest_framework.response import Response
from rest_framework import status
from django.shortcuts import get_object_or_404
from django.db.models import Q

from .models import Product, Category, Cart, CartItem, Wishlist
from .serializers import ProductSerializer, CartItemSerializer, WishlistSerializer


def _get_cart_payload(user):
    cart_obj, _ = Cart.objects.get_or_create(user=user)
    items = list(
        CartItem.objects.filter(cart=cart_obj)
        .select_related("product", "product__category")
        .order_by("id")
    )
    total = sum(item.total_price for item in items)
    item_count = sum(item.quantity for item in items)
    item_serializer = CartItemSerializer(items, many=True)
    return {
        "items": item_serializer.data,
        "total": total,
        "item_count": item_count,
    }


def _get_wishlist_payload(user):
    items = list(
        Wishlist.objects.filter(user=user)
        .select_related("product", "product__category")
        .order_by("-id")
    )
    serializer = WishlistSerializer(items, many=True)
    return {
        "items": serializer.data,
        "count": len(items),
    }


@api_view(['GET'])
@permission_classes([AllowAny])
def drf_product_list(request):
    """1. List products & 2. Search & 3. Filter by category and price."""
    query = (request.GET.get("q") or "").strip()
    category_id = (request.GET.get("category") or "").strip()
    min_price = request.GET.get("min_price")
    max_price = request.GET.get("max_price")

    products = Product.objects.select_related("category").all().order_by("id")

    if query:
        for tok in query.split():
            variants = [tok]
            if tok.lower().endswith("s") and len(tok) > 3:
                variants.append(tok[:-1])
            q_obj = Q()
            for variant in variants:
                q_obj |= (
                    Q(name__icontains=variant)
                    | Q(description__icontains=variant)
                    | Q(category__name__icontains=variant)
                )
            products = products.filter(q_obj)

    if category_id:
        products = products.filter(category_id=category_id)

    if min_price is not None:
        try:
            products = products.filter(price__gte=float(min_price))
        except ValueError:
            pass

    if max_price is not None:
        try:
            products = products.filter(price__lte=float(max_price))
        except ValueError:
            pass

    serializer = ProductSerializer(products, many=True)
    return Response({"products": serializer.data})


@api_view(['GET'])
@permission_classes([AllowAny])
def drf_product_detail(request, pk):
    """4. Retrieve product details."""
    product = get_object_or_404(Product.objects.select_related("category"), pk=pk)
    serializer = ProductSerializer(product)
    return Response({"product": serializer.data})


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def drf_cart_detail(request):
    """5. View authenticated user's cart."""
    return Response(_get_cart_payload(request.user))


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def drf_add_to_cart(request, pk):
    """6. Add product to cart."""
    product = get_object_or_404(Product, pk=pk)
    try:
        quantity = int(request.data.get("quantity", 1))
    except (TypeError, ValueError):
        quantity = 1

    if quantity < 1:
        return Response({"error": "Quantity must be at least 1."}, status=status.HTTP_400_BAD_REQUEST)

    cart_obj, _ = Cart.objects.get_or_create(user=request.user)
    item, created = CartItem.objects.get_or_create(cart=cart_obj, product=product)
    if created:
        item.quantity = quantity
    else:
        item.quantity += quantity
    item.save()

    payload = _get_cart_payload(request.user)
    payload["ok"] = True
    payload["message"] = f'"{product.name}" added to cart!'
    return Response(payload)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def drf_update_cart(request, pk):
    """7. Update cart quantity."""
    item = get_object_or_404(CartItem, pk=pk, cart__user=request.user)
    try:
        qty = int(request.data.get("quantity", 1))
    except (TypeError, ValueError):
        return Response({"error": "Invalid quantity."}, status=status.HTTP_400_BAD_REQUEST)

    if qty > 0:
        item.quantity = qty
        item.save()
    else:
        item.delete()

    payload = _get_cart_payload(request.user)
    payload["ok"] = True
    return Response(payload)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def drf_wishlist_detail(request):
    """9. View authenticated user's wishlist."""
    return Response(_get_wishlist_payload(request.user))


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def drf_add_to_wishlist(request, pk):
    """10. Add product to wishlist."""
    product = get_object_or_404(Product, pk=pk)
    _, created = Wishlist.objects.get_or_create(user=request.user, product=product)

    payload = _get_wishlist_payload(request.user)
    payload["ok"] = True
    payload["created"] = created
    payload["message"] = (
        f'"{product.name}" added to wishlist!'
        if created
        else f'"{product.name}" is already in your wishlist.'
    )
    return Response(payload)
