from django.urls import path, re_path

from . import api_views, drf_views, views

urlpatterns = [
    # Authentication API
    path("api/auth/me/", api_views.auth_me, name="api_auth_me"),
    path("api/auth/login/", api_views.auth_login, name="api_auth_login"),
    path("api/auth/register/", api_views.auth_register, name="api_auth_register"),
    path("api/auth/logout/", api_views.auth_logout, name="api_auth_logout"),
    # Catalog API
    path("api/categories/", api_views.api_categories, name="api_categories"),
    path("api/products/", api_views.api_products, name="api_products"),
    path("api/products/<int:pk>/", api_views.api_product_detail, name="api_product_detail"),
    # DRF Catalog API
    path("api/drf/products/", drf_views.drf_product_list, name="drf_product_list"),
    path("api/drf/products/<int:pk>/", drf_views.drf_product_detail, name="drf_product_detail"),
    # DRF Cart API
    path("api/drf/cart/", drf_views.drf_cart_detail, name="drf_cart_detail"),
    path("api/drf/cart/add/<int:pk>/", drf_views.drf_add_to_cart, name="drf_add_to_cart"),
    path("api/drf/cart/update/<int:pk>/", drf_views.drf_update_cart, name="drf_update_cart"),
    # DRF Wishlist API
    path("api/drf/wishlist/", drf_views.drf_wishlist_detail, name="drf_wishlist_detail"),
    path("api/drf/wishlist/add/<int:pk>/", drf_views.drf_add_to_wishlist, name="drf_add_to_wishlist"),
    # Cart API
    path("api/cart/", api_views.api_cart, name="api_cart"),
    path("api/cart/add/<int:pk>/", api_views.api_add_to_cart, name="api_add_to_cart"),
    path("api/cart/update/<int:pk>/", api_views.api_update_cart, name="api_update_cart"),
    path("api/cart/remove/<int:pk>/", api_views.api_remove_from_cart, name="api_remove_from_cart"),
    # Wishlist API
    path("api/wishlist/", api_views.api_wishlist, name="api_wishlist"),
    path("api/wishlist/add/<int:pk>/", api_views.api_add_to_wishlist, name="api_add_to_wishlist"),
    path("api/wishlist/remove/<int:pk>/", api_views.api_remove_from_wishlist, name="api_remove_from_wishlist"),
    # Checkout & Orders API
    path("api/checkout/", api_views.api_checkout, name="api_checkout"),
    path("api/orders/", api_views.api_orders, name="api_orders"),
    # LangGraph AI Agent API
    path("api/chatbot/", views.chatbot_api, name="chatbot_api"),
    # React SPA Entry & Client-Side Routing Fallback
    path("", views.spa_index, name="home"),
    re_path(r"^(?!api/|admin/|media/|static/).*$", views.spa_index, name="spa_fallback"),
]
