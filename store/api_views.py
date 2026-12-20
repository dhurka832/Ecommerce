import json

import stripe
from django.conf import settings
from django.contrib.auth import authenticate, login, logout
from django.contrib.auth.forms import UserCreationForm
from django.db.models import Count, Q
from django.http import JsonResponse
from django.shortcuts import get_object_or_404
from django.views.decorators.csrf import ensure_csrf_cookie
from django.views.decorators.http import require_GET, require_http_methods, require_POST

from .models import Cart, CartItem, Category, Order, OrderItem, Product, Wishlist


def _parse_json_body(request) -> dict:
    if not request.body:
        return {}
    try:
        data = json.loads(request.body)
        return data if isinstance(data, dict) else {}
    except (json.JSONDecodeError, UnicodeDecodeError):
        return {}


def _serialize_product(product: Product) -> dict:
    return {
        "id": product.pk,
        "name": product.name,
        "price": product.price,
        "description": product.description,
        "image_url": f"/media/{product.image.name}" if product.image else None,
        "category": {
            "id": product.category.pk,
            "name": product.category.name,
        },
    }


def _serialize_cart(user) -> dict:
    cart_obj, _ = Cart.objects.get_or_create(user=user)
    items = list(
        CartItem.objects.filter(cart=cart_obj)
        .select_related("product", "product__category")
        .order_by("id")
    )
    serialized_items = [
        {
            "id": item.pk,
            "product": _serialize_product(item.product),
            "quantity": item.quantity,
            "total_price": item.total_price,
        }
        for item in items
    ]
    total = sum(item.total_price for item in items)
    item_count = sum(item.quantity for item in items)
    return {"items": serialized_items, "total": total, "item_count": item_count}


def _serialize_wishlist(user) -> dict:
    items = list(
        Wishlist.objects.filter(user=user)
        .select_related("product", "product__category")
        .order_by("-id")
    )
    return {
        "items": [
            {
                "id": item.pk,
                "product": _serialize_product(item.product),
            }
            for item in items
        ],
        "count": len(items),
    }


def _auth_required_response() -> JsonResponse:
    return JsonResponse({"error": "Authentication required."}, status=401)


@ensure_csrf_cookie
@require_GET
def auth_me(request):
    if request.user.is_authenticated:
        return JsonResponse(
            {
                "authenticated": True,
                "user": {"id": request.user.pk, "username": request.user.username},
            }
        )
    return JsonResponse({"authenticated": False, "user": None})


@require_POST
def auth_login(request):
    data = _parse_json_body(request)
    username = (data.get("username") or "").strip()
    password = data.get("password") or ""
    if not username or not password:
        return JsonResponse({"error": "Username and password are required."}, status=400)

    user = authenticate(request, username=username, password=password)
    if user is None:
        return JsonResponse({"error": "Invalid username or password."}, status=400)

    login(request, user)
    return JsonResponse(
        {
            "ok": True,
            "user": {"id": user.pk, "username": user.username},
        }
    )


@require_POST
def auth_register(request):
    data = _parse_json_body(request)
    form = UserCreationForm(data)
    if form.is_valid():
        user = form.save()
        login(request, user)
        return JsonResponse(
            {
                "ok": True,
                "user": {"id": user.pk, "username": user.username},
            },
            status=201,
        )

    errors = {
        field: [str(err) for err in errs]
        for field, errs in form.errors.items()
    }
    first_error = next((errs[0] for errs in errors.values() if errs), "Registration failed.")
    return JsonResponse({"error": first_error, "errors": errors}, status=400)


@require_POST
def auth_logout(request):
    logout(request)
    return JsonResponse({"ok": True})


@require_GET
def api_categories(request):
    categories = Category.objects.annotate(product_count=Count("product")).order_by("name")
    return JsonResponse(
        {
            "categories": [
                {"id": c.pk, "name": c.name, "product_count": c.product_count}
                for c in categories
            ]
        }
    )


@require_GET
def api_products(request):
    query = (request.GET.get("q") or "").strip()
    category_id = (request.GET.get("category") or "").strip()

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

    return JsonResponse({"products": [_serialize_product(p) for p in products]})


@require_GET
def api_product_detail(request, pk):
    product = get_object_or_404(Product.objects.select_related("category"), pk=pk)
    return JsonResponse({"product": _serialize_product(product)})


@require_GET
def api_cart(request):
    if not request.user.is_authenticated:
        return _auth_required_response()
    return JsonResponse(_serialize_cart(request.user))


@require_POST
def api_add_to_cart(request, pk):
    if not request.user.is_authenticated:
        return _auth_required_response()

    product = get_object_or_404(Product, pk=pk)
    data = _parse_json_body(request)
    try:
        quantity = int(data.get("quantity", 1))
    except (TypeError, ValueError):
        quantity = 1
    if quantity < 1:
        return JsonResponse({"error": "Quantity must be at least 1."}, status=400)

    cart_obj, _ = Cart.objects.get_or_create(user=request.user)
    item, created = CartItem.objects.get_or_create(cart=cart_obj, product=product)
    if created:
        item.quantity = quantity
    else:
        item.quantity += quantity
    item.save()

    cart_payload = _serialize_cart(request.user)
    cart_payload["ok"] = True
    cart_payload["message"] = f'"{product.name}" added to cart!'
    return JsonResponse(cart_payload)


@require_POST
def api_update_cart(request, pk):
    if not request.user.is_authenticated:
        return _auth_required_response()

    item = get_object_or_404(CartItem, pk=pk, cart__user=request.user)
    data = _parse_json_body(request)
    try:
        qty = int(data.get("quantity", 1))
    except (TypeError, ValueError):
        return JsonResponse({"error": "Invalid quantity."}, status=400)

    if qty > 0:
        item.quantity = qty
        item.save()
    else:
        item.delete()

    cart_payload = _serialize_cart(request.user)
    cart_payload["ok"] = True
    return JsonResponse(cart_payload)


@require_http_methods(["POST", "DELETE"])
def api_remove_from_cart(request, pk):
    if not request.user.is_authenticated:
        return _auth_required_response()

    item = get_object_or_404(CartItem, pk=pk, cart__user=request.user)
    item.delete()
    cart_payload = _serialize_cart(request.user)
    cart_payload["ok"] = True
    return JsonResponse(cart_payload)


@require_GET
def api_wishlist(request):
    if not request.user.is_authenticated:
        return _auth_required_response()
    return JsonResponse(_serialize_wishlist(request.user))


@require_POST
def api_add_to_wishlist(request, pk):
    if not request.user.is_authenticated:
        return _auth_required_response()

    product = get_object_or_404(Product, pk=pk)
    _, created = Wishlist.objects.get_or_create(user=request.user, product=product)
    payload = _serialize_wishlist(request.user)
    payload["ok"] = True
    payload["created"] = created
    payload["message"] = (
        f'"{product.name}" added to wishlist!'
        if created
        else f'"{product.name}" is already in your wishlist.'
    )
    return JsonResponse(payload)


@require_http_methods(["POST", "DELETE"])
def api_remove_from_wishlist(request, pk):
    if not request.user.is_authenticated:
        return _auth_required_response()

    item = get_object_or_404(Wishlist, pk=pk, user=request.user)
    item.delete()
    payload = _serialize_wishlist(request.user)
    payload["ok"] = True
    return JsonResponse(payload)


@require_POST
def api_checkout(request):
    if not request.user.is_authenticated:
        return _auth_required_response()

    cart_obj, _ = Cart.objects.get_or_create(user=request.user)
    items = list(CartItem.objects.filter(cart=cart_obj).select_related("product"))
    if not items:
        return JsonResponse({"error": "Your shopping bag is empty."}, status=400)

    total = sum(i.product.price * i.quantity for i in items)
    data = _parse_json_body(request)
    card_number = (data.get("card_number") or "").replace(" ", "")

    test_card_tokens = {
        "4242424242424242": "tok_visa",
        "4000000000000002": "tok_chargeDeclined",
        "4000000000009995": "tok_chargeDeclinedInsufficientFunds",
    }
    token = test_card_tokens.get(card_number)
    if not token:
        return JsonResponse(
            {"error": "Invalid test card number. Please use one of the test cards shown below."},
            status=400,
        )

    stripe.api_key = settings.STRIPE_SECRET_KEY
    try:
        stripe.Charge.create(amount=int(total * 100), currency="inr", source=token)
    except stripe.error.StripeError as exc:
        return JsonResponse({"error": str(exc.user_message or exc)}, status=400)

    order = Order.objects.create(user=request.user, total_price=total, status="Paid")
    for item in items:
        OrderItem.objects.create(order=order, product=item.product, quantity=item.quantity)
    CartItem.objects.filter(cart=cart_obj).delete()

    return JsonResponse(
        {
            "ok": True,
            "order": {
                "id": order.pk,
                "receipt_number": f"#LX-{order.pk:05d}",
                "total_price": order.total_price,
                "status": order.status,
            },
        }
    )


@require_GET
def api_orders(request):
    if not request.user.is_authenticated:
        return _auth_required_response()

    orders = (
        Order.objects.filter(user=request.user)
        .prefetch_related("orderitem_set__product")
        .order_by("-created_at")
    )
    serialized_orders = [
        {
            "id": order.pk,
            "receipt_number": f"#LX-{order.pk:05d}",
            "total_price": order.total_price,
            "status": order.status,
            "created_at": order.created_at.strftime("%B %d, %Y · %I:%M %p"),
            "items": [
                {
                    "id": oi.pk,
                    "product_id": oi.product.pk,
                    "product_name": oi.product.name,
                    "quantity": oi.quantity,
                    "unit_price": oi.product.price,
                    "total_price": oi.total_price,
                }
                for oi in order.orderitem_set.all()
            ],
        }
        for order in orders
    ]
    return JsonResponse({"orders": serialized_orders})
