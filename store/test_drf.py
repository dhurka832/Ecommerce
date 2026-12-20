from django.contrib.auth.models import User
from django.test import TestCase
from rest_framework.test import APIClient
from store.models import Category, Product, Cart, CartItem, Wishlist


class DRFApiEndpointsTestCase(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.user1 = User.objects.create_user(username="alice", password="Password123!")
        self.user2 = User.objects.create_user(username="bob", password="Password123!")

        self.cat1 = Category.objects.create(name="Fruits")
        self.cat2 = Category.objects.create(name="Electronics")

        self.product1 = Product.objects.create(
            name="Apple", price=100.0, description="Fresh red apple", category=self.cat1
        )
        self.product2 = Product.objects.create(
            name="Smartphone", price=15000.0, description="Android phone", category=self.cat2
        )

    def test_1_fetch_all_products(self):
        response = self.client.get("/api/drf/products/")
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertEqual(len(data["products"]), 2)

    def test_2_search_products(self):
        response = self.client.get("/api/drf/products/?q=Apple")
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertEqual(len(data["products"]), 1)
        self.assertEqual(data["products"][0]["name"], "Apple")

    def test_3_filter_products_category_and_price(self):
        response = self.client.get(f"/api/drf/products/?category={self.cat2.pk}&min_price=10000")
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertEqual(len(data["products"]), 1)
        self.assertEqual(data["products"][0]["name"], "Smartphone")

    def test_4_fetch_product_details(self):
        response = self.client.get(f"/api/drf/products/{self.product1.pk}/")
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertEqual(data["product"]["name"], "Apple")
        self.assertEqual(data["product"]["price"], 100.0)

    def test_5_cart_authentication_and_retrieval(self):
        response = self.client.get("/api/drf/cart/")
        self.assertEqual(response.status_code, 403)

        self.client.force_authenticate(user=self.user1)
        response = self.client.get("/api/drf/cart/")
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertEqual(data["item_count"], 0)

    def test_6_add_to_cart(self):
        self.client.force_authenticate(user=self.user1)
        response = self.client.post(
            f"/api/drf/cart/add/{self.product1.pk}/",
            {"quantity": 3},
            format="json",
        )
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertTrue(data["ok"])
        self.assertEqual(data["item_count"], 3)
        self.assertEqual(data["total"], 300.0)

    def test_7_update_cart_quantity(self):
        self.client.force_authenticate(user=self.user1)
        add_resp = self.client.post(
            f"/api/drf/cart/add/{self.product1.pk}/",
            {"quantity": 2},
            format="json",
        )
        item_id = add_resp.json()["items"][0]["id"]

        update_resp = self.client.post(
            f"/api/drf/cart/update/{item_id}/",
            {"quantity": 5},
            format="json",
        )
        self.assertEqual(update_resp.status_code, 200)
        self.assertEqual(update_resp.json()["item_count"], 5)
        self.assertEqual(update_resp.json()["total"], 500.0)

    def test_8_wishlist_authentication_and_retrieval(self):
        response = self.client.get("/api/drf/wishlist/")
        self.assertEqual(response.status_code, 403)

        self.client.force_authenticate(user=self.user1)
        response = self.client.get("/api/drf/wishlist/")
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertEqual(data["count"], 0)

    def test_9_add_to_wishlist(self):
        self.client.force_authenticate(user=self.user1)
        response = self.client.post(f"/api/drf/wishlist/add/{self.product2.pk}/")
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertTrue(data["ok"])
        self.assertTrue(data["created"])
        self.assertEqual(data["count"], 1)
        self.assertEqual(data["items"][0]["product"]["name"], "Smartphone")
