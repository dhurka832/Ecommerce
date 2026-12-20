import contextvars
import json
import re
from typing import Optional

from django.db.models import Count, Q
from django.contrib.auth.models import User
from langchain_core.tools import tool

from .models import Cart, CartItem, Category, Order, Product, Wishlist

# Holds the authenticated Django user ID for the active agent invocation.
# Set from Trusted server/session context (never from LLM tool arguments).
_current_user_id: contextvars.ContextVar[Optional[int]] = contextvars.ContextVar(
    "ecommerce_agent_user_id", default=None
)

_STOP_WORDS = {
    "a", "an", "the", "and", "or", "for", "with", "without", "to", "of", "in",
    "on", "at", "by", "from", "is", "are", "was", "were", "be", "been", "being",
    "do", "does", "did", "have", "has", "had", "can", "could", "would", "should",
    "will", "what", "which", "who", "whom", "where", "when", "why", "how", "i",
    "me", "my", "we", "you", "your", "show", "find", "get", "give", "tell",
    "recommend", "suggest", "looking", "want", "need", "buy", "some", "any",
    "all", "please", "about", "related", "product", "products", "item", "items",
    "something", "anything", "good", "best", "under", "below", "above", "over",
    "less", "more", "than", "price", "cost", "rs", "inr", "rupees",
}


def set_current_user_id(user_id: Optional[int]) -> contextvars.Token:
    """Bind the active user ID to the current execution context."""
    return _current_user_id.set(user_id)


def reset_current_user_id(token: contextvars.Token) -> None:
    """Restore the previous user ID context."""
    _current_user_id.reset(token)


def _get_authenticated_user() -> Optional[User]:
    """Return the authenticated User for the current context, or None."""
    user_id = _current_user_id.get()
    if not user_id:
        return None
    return User.objects.filter(pk=user_id).first()


def _serialize_product(product: Product) -> dict:
    return {
        "id": product.pk,
        "name": product.name,
        "category": product.category.name,
        "price": product.price,
        "description": product.description,
        "url": f"/product/{product.pk}/",
    }


def _resolve_product(product_identifier: str) -> tuple[Optional[Product], Optional[str]]:
    """Resolve a product by ID, exact name, or unambiguous partial name."""
    ident = (product_identifier or "").strip()
    if not ident:
        return None, "Please provide a product name or product ID."

    numeric_candidate = ident.lstrip("#")
    if numeric_candidate.isdigit():
        product = Product.objects.select_related("category").filter(pk=int(numeric_candidate)).first()
        if product:
            return product, None
        return None, f"No product found with ID {numeric_candidate}."

    exact = Product.objects.select_related("category").filter(name__iexact=ident).first()
    if exact:
        return exact, None

    partial_matches = list(
        Product.objects.select_related("category").filter(name__icontains=ident)[:6]
    )
    if len(partial_matches) == 1:
        return partial_matches[0], None
    if len(partial_matches) > 1:
        options = ", ".join(f"{p.name} (ID {p.pk}, ₹{p.price:.0f})" for p in partial_matches)
        return None, f"Multiple products match '{ident}': {options}. Please specify the exact product name or ID."

    tokens = [t for t in re.findall(r"[a-z0-9]+", ident.lower()) if t not in _STOP_WORDS]
    if tokens:
        qs = Product.objects.select_related("category").all()
        for tok in tokens:
            qs = qs.filter(
                Q(name__icontains=tok) | Q(description__icontains=tok) | Q(category__name__icontains=tok)
            )
        token_matches = list(qs[:6])
        if len(token_matches) == 1:
            return token_matches[0], None
        if len(token_matches) > 1:
            options = ", ".join(f"{p.name} (ID {p.pk}, ₹{p.price:.0f})" for p in token_matches)
            return None, f"Multiple products match '{ident}': {options}. Please specify which one."

    return None, f"No product found matching '{ident}'."


@tool
def list_categories() -> str:
    """List all product categories available in LUXE Store with product counts."""
    categories = Category.objects.annotate(product_count=Count("product")).order_by("name")
    data = [
        {"id": cat.pk, "name": cat.name, "product_count": cat.product_count}
        for cat in categories
    ]
    return json.dumps({"categories": data}, ensure_ascii=False)


@tool
def search_products(
    query: str = "",
    category: str = "",
    min_price: Optional[float] = None,
    max_price: Optional[float] = None,
) -> str:
    """Search and fetch products by category, keyword/question, or price range.

    Args:
        query: Product name, keyword, or natural-language question (e.g. 'hydrate', 'travel', 'sweater', 'winter wear').
        category: Category name to filter by (e.g. 'fruits', 'shoes', 'shirts', 'mobiles', 'bags', 'vegetables', 'caps', 'sweater', 'water bottle').
        min_price: Optional minimum price in INR.
        max_price: Optional maximum price in INR.
    """
    qs = Product.objects.select_related("category").all()

    if category and category.strip():
        cat_text = category.strip()
        cat_qs = qs.filter(category__name__icontains=cat_text)
        if not cat_qs.exists() and cat_text.lower().endswith("s") and len(cat_text) > 2:
            cat_qs = qs.filter(category__name__icontains=cat_text[:-1])
        qs = cat_qs

    if min_price is not None:
        qs = qs.filter(price__gte=min_price)
    if max_price is not None:
        qs = qs.filter(price__lte=max_price)

    products = list(qs.order_by("id"))

    clean_query = (query or "").strip()
    if clean_query:
        tokens = [t for t in re.findall(r"[a-z0-9]+", clean_query.lower()) if t not in _STOP_WORDS]
        if not tokens:
            tokens = re.findall(r"[a-z0-9]+", clean_query.lower())

        scored: list[tuple[int, Product]] = []
        for product in products:
            haystack = f"{product.name} {product.category.name} {product.description}".lower()
            score = 0
            if clean_query.lower() in haystack:
                score += 5
            for tok in tokens:
                variants = {tok}
                if tok.endswith("s") and len(tok) > 3:
                    variants.add(tok[:-1])
                if any(v in product.name.lower() for v in variants):
                    score += 3
                elif any(v in product.category.name.lower() for v in variants):
                    score += 2
                elif any(v in product.description.lower() for v in variants):
                    score += 1
            if score > 0:
                scored.append((score, product))

        scored.sort(key=lambda pair: (-pair[0], pair[1].pk))
        matched_products = [p for _, p in scored]
    else:
        matched_products = products

    if not matched_products:
        available_cats = list(Category.objects.values_list("name", flat=True))
        return json.dumps(
            {
                "count": 0,
                "products": [],
                "message": "No exact product matches found for your criteria.",
                "available_categories": available_cats,
            },
            ensure_ascii=False,
        )

    return json.dumps(
        {
            "count": len(matched_products),
            "products": [_serialize_product(p) for p in matched_products],
        },
        ensure_ascii=False,
    )


@tool
def get_product_details(product_identifier: str) -> str:
    """Fetch complete details for a specific product by its ID or name.

    Args:
        product_identifier: Product name (e.g. 'Adidas T-shirt') or numeric ID (e.g. '1').
    """
    product, error = _resolve_product(product_identifier)
    if error or not product:
        return json.dumps({"status": "not_found", "message": error}, ensure_ascii=False)
    return json.dumps({"status": "ok", "product": _serialize_product(product)}, ensure_ascii=False)


@tool
def add_to_cart(product_identifier: str, quantity: int = 1) -> str:
    """Add a product to the authenticated user's shopping cart.

    Args:
        product_identifier: Product name (e.g. 'Travel Bag') or product ID.
        quantity: Positive integer quantity to add (defaults to 1).
    """
    user = _get_authenticated_user()
    if not user:
        return json.dumps(
            {
                "status": "auth_required",
                "message": "You need to sign in first at /login/ before adding items to your shopping bag.",
            },
            ensure_ascii=False,
        )

    if quantity < 1:
        return json.dumps(
            {"status": "invalid_quantity", "message": "Quantity must be at least 1."},
            ensure_ascii=False,
        )

    product, error = _resolve_product(product_identifier)
    if error or not product:
        return json.dumps({"status": "not_found", "message": error}, ensure_ascii=False)

    cart_obj, _ = Cart.objects.get_or_create(user=user)
    item, created = CartItem.objects.get_or_create(cart=cart_obj, product=product)
    if created:
        item.quantity = quantity
    else:
        item.quantity += quantity
    item.save()

    cart_items = CartItem.objects.filter(cart=cart_obj).select_related("product")
    cart_total = sum(ci.total_price for ci in cart_items)
    total_units = sum(ci.quantity for ci in cart_items)

    return json.dumps(
        {
            "status": "added",
            "product": _serialize_product(product),
            "added_quantity": quantity,
            "item_quantity_in_cart": item.quantity,
            "cart_total_units": total_units,
            "cart_total_price": cart_total,
            "cart_url": "/cart/",
            "message": f"Added {quantity} x {product.name} to your shopping bag.",
        },
        ensure_ascii=False,
    )


@tool
def view_cart() -> str:
    """View all items currently in the authenticated user's shopping cart."""
    user = _get_authenticated_user()
    if not user:
        return json.dumps(
            {
                "status": "auth_required",
                "message": "Please sign in at /login/ to view your shopping bag.",
            },
            ensure_ascii=False,
        )

    cart_obj = Cart.objects.filter(user=user).first()
    if not cart_obj:
        return json.dumps({"status": "empty", "items": [], "total_price": 0}, ensure_ascii=False)

    items = list(CartItem.objects.filter(cart=cart_obj).select_related("product", "product__category"))
    if not items:
        return json.dumps({"status": "empty", "items": [], "total_price": 0}, ensure_ascii=False)

    serialized = [
        {
            "cart_item_id": ci.pk,
            "product_id": ci.product.pk,
            "product_name": ci.product.name,
            "category": ci.product.category.name,
            "unit_price": ci.product.price,
            "quantity": ci.quantity,
            "subtotal": ci.total_price,
        }
        for ci in items
    ]
    total = sum(ci.total_price for ci in items)
    return json.dumps(
        {"status": "ok", "items": serialized, "total_price": total, "cart_url": "/cart/"},
        ensure_ascii=False,
    )


@tool
def add_to_wishlist(product_identifier: str) -> str:
    """Save a product to the authenticated user's wishlist.

    Args:
        product_identifier: Product name (e.g. 'Adidas Cap') or product ID.
    """
    user = _get_authenticated_user()
    if not user:
        return json.dumps(
            {
                "status": "auth_required",
                "message": "You need to sign in first at /login/ before saving items to your wishlist.",
            },
            ensure_ascii=False,
        )

    product, error = _resolve_product(product_identifier)
    if error or not product:
        return json.dumps({"status": "not_found", "message": error}, ensure_ascii=False)

    _, created = Wishlist.objects.get_or_create(user=user, product=product)
    wishlist_count = Wishlist.objects.filter(user=user).count()

    return json.dumps(
        {
            "status": "added" if created else "already_in_wishlist",
            "product": _serialize_product(product),
            "wishlist_count": wishlist_count,
            "wishlist_url": "/wishlist/",
            "message": (
                f"Saved {product.name} to your wishlist."
                if created
                else f"{product.name} is already in your wishlist."
            ),
        },
        ensure_ascii=False,
    )


@tool
def view_wishlist() -> str:
    """View all products saved in the authenticated user's wishlist."""
    user = _get_authenticated_user()
    if not user:
        return json.dumps(
            {
                "status": "auth_required",
                "message": "Please sign in at /login/ to view your wishlist.",
            },
            ensure_ascii=False,
        )

    items = list(Wishlist.objects.filter(user=user).select_related("product", "product__category"))
    if not items:
        return json.dumps({"status": "empty", "items": []}, ensure_ascii=False)

    return json.dumps(
        {
            "status": "ok",
            "count": len(items),
            "items": [_serialize_product(w.product) for w in items],
            "wishlist_url": "/wishlist/",
        },
        ensure_ascii=False,
    )


@tool
def get_user_orders(order_id: Optional[int] = None, status: str = "") -> str:
    """Fetch order history and line-item details for the authenticated user.

    Args:
        order_id: Optional numeric order ID (for example, 5 for receipt #LX-00005).
        status: Optional order status filter (e.g. 'Paid', 'Pending').
    """
    user = _get_authenticated_user()
    if not user:
        return json.dumps(
            {
                "status": "auth_required",
                "message": "Please sign in at /login/ to view your order history and tracking details.",
            },
            ensure_ascii=False,
        )

    qs = (
        Order.objects.filter(user=user)
        .prefetch_related("orderitem_set__product")
        .order_by("-created_at")
    )
    if order_id is not None:
        qs = qs.filter(pk=order_id)
    if status and status.strip():
        qs = qs.filter(status__icontains=status.strip())

    orders = list(qs)
    if not orders:
        return json.dumps(
            {
                "status": "empty",
                "orders": [],
                "orders_url": "/orders/",
                "message": "No matching orders found for your account.",
            },
            ensure_ascii=False,
        )

    serialized_orders = []
    for order in orders:
        order_items = [
            {
                "product_id": oi.product.pk,
                "product_name": oi.product.name,
                "quantity": oi.quantity,
                "unit_price": oi.product.price,
                "subtotal": oi.total_price,
            }
            for oi in order.orderitem_set.all()
        ]
        serialized_orders.append(
            {
                "order_id": order.pk,
                "receipt_number": f"#LX-{order.pk:05d}",
                "status": order.status,
                "total_price": order.total_price,
                "created_at": order.created_at.strftime("%B %d, %Y %I:%M %p"),
                "items": order_items,
            }
        )

    return json.dumps(
        {
            "status": "ok",
            "count": len(serialized_orders),
            "orders": serialized_orders,
            "orders_url": "/orders/",
        },
        ensure_ascii=False,
    )


ECOMMERCE_TOOLS = [
    list_categories,
    search_products,
    get_product_details,
    add_to_cart,
    view_cart,
    add_to_wishlist,
    view_wishlist,
    get_user_orders,
]
