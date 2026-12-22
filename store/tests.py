import json
from typing import Any, List, Optional
from unittest.mock import patch

from django.contrib.auth.models import User
from django.test import TestCase
from langchain_core.language_models.chat_models import BaseChatModel
from langchain_core.messages import AIMessage, BaseMessage
from langchain_core.outputs import ChatGeneration, ChatResult
from langgraph.checkpoint.memory import MemorySaver

from store.agent import build_agent_graph, extract_message_text, run_ecommerce_agent
from store.agent_tools import (
    add_to_cart,
    add_to_wishlist,
    get_product_details,
    get_user_orders,
    list_categories,
    reset_current_user_id,
    search_products,
    set_current_user_id,
    view_cart,
    view_wishlist,
)
from store.models import Cart, CartItem, Category, Order, OrderItem, Product, Wishlist


class FakeToolCallingLLM(BaseChatModel):
    """Deterministic chat model for testing LangGraph tool loops without external API calls."""

    responses: List[AIMessage]
    call_index: int = 0

    @property
    def _llm_type(self) -> str:
        return "fake-tool-calling-llm"

    def bind_tools(self, tools: Any, **kwargs: Any):
        return self

    def _generate(
        self,
        messages: List[BaseMessage],
        stop: Optional[List[str]] = None,
        run_manager: Any = None,
        **kwargs: Any,
    ) -> ChatResult:
        idx = min(self.call_index, len(self.responses) - 1)
        self.call_index += 1
        return ChatResult(generations=[ChatGeneration(message=self.responses[idx])])


class EcommerceAgentToolsTests(TestCase):
    def setUp(self):
        self.user = User.objects.create_user(username="alice", password="Password123!")
        self.other_user = User.objects.create_user(username="bob", password="Password123!")

        self.cat_fruits = Category.objects.create(name="fruits")
        self.cat_shoes = Category.objects.create(name="shoes")
        self.cat_bags = Category.objects.create(name="bags")

        self.oranges = Product.objects.create(
            name="Oranges",
            price=150.0,
            description="fresh juicy citrus for glow skin",
            category=self.cat_fruits,
        )
        self.mango = Product.objects.create(
            name="Mango",
            price=200.0,
            description="alphonse sweet variety",
            category=self.cat_fruits,
        )
        self.sports_shoe = Product.objects.create(
            name="Sports Shoe",
            price=750.0,
            description="lightweight running shoe to play and enjoy",
            category=self.cat_shoes,
        )
        self.cotton_socks = Product.objects.create(
            name="Cotton Socks",
            price=250.0,
            description="prevent your legs from sweat",
            category=self.cat_shoes,
        )
        self.travel_bag = Product.objects.create(
            name="Travel Bag",
            price=1200.0,
            description="durable carry-on luggage to enjoy your travel",
            category=self.cat_bags,
        )

        self.alice_order = Order.objects.create(user=self.user, total_price=900.0, status="Paid")
        OrderItem.objects.create(order=self.alice_order, product=self.sports_shoe, quantity=1)
        OrderItem.objects.create(order=self.alice_order, product=self.oranges, quantity=1)

        self.bob_order = Order.objects.create(user=self.other_user, total_price=1200.0, status="Pending")
        OrderItem.objects.create(order=self.bob_order, product=self.travel_bag, quantity=1)

    def test_list_categories(self):
        data = json.loads(list_categories.invoke({}))
        names = {c["name"]: c["product_count"] for c in data["categories"]}
        self.assertEqual(names["fruits"], 2)
        self.assertEqual(names["shoes"], 2)
        self.assertEqual(names["bags"], 1)

    def test_search_products_category_wise(self):
        data = json.loads(search_products.invoke({"category": "fruits"}))
        self.assertEqual(data["count"], 2)
        returned_names = {p["name"] for p in data["products"]}
        self.assertEqual(returned_names, {"Oranges", "Mango"})

    def test_search_products_question_and_price_filter(self):
        data = json.loads(
            search_products.invoke({"query": "what helps prevent sweat or running", "max_price": 800})
        )
        self.assertGreaterEqual(data["count"], 1)
        returned_names = [p["name"] for p in data["products"]]
        self.assertIn("Cotton Socks", returned_names)
        self.assertNotIn("Travel Bag", returned_names)

    def test_get_product_details(self):
        data = json.loads(get_product_details.invoke({"product_identifier": "Travel Bag"}))
        self.assertEqual(data["status"], "ok")
        self.assertEqual(data["product"]["id"], self.travel_bag.pk)
        self.assertEqual(data["product"]["price"], 1200.0)

    def test_add_to_cart_requires_auth(self):
        token = set_current_user_id(None)
        try:
            data = json.loads(add_to_cart.invoke({"product_identifier": "Oranges", "quantity": 1}))
            self.assertEqual(data["status"], "auth_required")
            self.assertEqual(CartItem.objects.count(), 0)
        finally:
            reset_current_user_id(token)

    def test_add_to_cart_and_view_cart(self):
        token = set_current_user_id(self.user.pk)
        try:
            first = json.loads(add_to_cart.invoke({"product_identifier": "Oranges", "quantity": 2}))
            self.assertEqual(first["status"], "added")
            self.assertEqual(first["item_quantity_in_cart"], 2)

            second = json.loads(add_to_cart.invoke({"product_identifier": "Oranges", "quantity": 1}))
            self.assertEqual(second["item_quantity_in_cart"], 3)
            self.assertEqual(second["cart_total_price"], 450.0)

            cart_data = json.loads(view_cart.invoke({}))
            self.assertEqual(cart_data["status"], "ok")
            self.assertEqual(len(cart_data["items"]), 1)
            self.assertEqual(cart_data["items"][0]["quantity"], 3)
            self.assertEqual(cart_data["total_price"], 450.0)
        finally:
            reset_current_user_id(token)

    def test_add_to_wishlist_and_view_wishlist(self):
        token = set_current_user_id(self.user.pk)
        try:
            added = json.loads(add_to_wishlist.invoke({"product_identifier": "Travel Bag"}))
            self.assertEqual(added["status"], "added")
            self.assertEqual(added["wishlist_count"], 1)

            duplicate = json.loads(add_to_wishlist.invoke({"product_identifier": "Travel Bag"}))
            self.assertEqual(duplicate["status"], "already_in_wishlist")
            self.assertEqual(Wishlist.objects.filter(user=self.user).count(), 1)

            wl = json.loads(view_wishlist.invoke({}))
            self.assertEqual(wl["status"], "ok")
            self.assertEqual(wl["items"][0]["name"], "Travel Bag")
        finally:
            reset_current_user_id(token)

    def test_get_user_orders_isolated_per_user(self):
        token = set_current_user_id(self.user.pk)
        try:
            data = json.loads(get_user_orders.invoke({}))
            self.assertEqual(data["status"], "ok")
            self.assertEqual(data["count"], 1)
            order = data["orders"][0]
            self.assertEqual(order["order_id"], self.alice_order.pk)
            self.assertEqual(order["status"], "Paid")
            item_names = {i["product_name"] for i in order["items"]}
            self.assertEqual(item_names, {"Sports Shoe", "Oranges"})

            other_order = json.loads(get_user_orders.invoke({"order_id": self.bob_order.pk}))
            self.assertEqual(other_order["status"], "empty")
        finally:
            reset_current_user_id(token)


class LangGraphAgentExecutionTests(TestCase):
    def setUp(self):
        self.user = User.objects.create_user(username="shopper", password="Password123!")
        self.cat = Category.objects.create(name="caps")
        self.cap = Product.objects.create(
            name="Adidas Cap",
            price=300.0,
            description="stylish cap",
            category=self.cat,
        )
        self.order = Order.objects.create(user=self.user, total_price=300.0, status="Paid")
        OrderItem.objects.create(order=self.order, product=self.cap, quantity=1)

    def test_extract_message_text_handles_str_and_blocks(self):
        self.assertEqual(extract_message_text("  Hello  "), "Hello")
        self.assertEqual(
            extract_message_text([{"type": "text", "text": "Part 1"}, {"type": "text", "text": "Part 2"}]),
            "Part 1\nPart 2",
        )

    def test_langgraph_multi_tool_loop_and_memory(self):
        fake_llm = FakeToolCallingLLM(
            responses=[
                AIMessage(
                    content="",
                    tool_calls=[
                        {"name": "add_to_cart", "args": {"product_identifier": "Adidas Cap", "quantity": 2}, "id": "call_1"},
                        {"name": "add_to_wishlist", "args": {"product_identifier": "Adidas Cap"}, "id": "call_2"},
                    ],
                ),
                AIMessage(
                    content=[{"type": "text", "text": "Added 2 x **Adidas Cap** to your cart and saved it to your wishlist."}]
                ),
                AIMessage(
                    content="",
                    tool_calls=[
                        {"name": "get_user_orders", "args": {}, "id": "call_3"},
                    ],
                ),
                AIMessage(content="You have 1 Paid order (#LX-00001) for Adidas Cap (₹300)."),
            ]
        )
        graph = build_agent_graph(llm=fake_llm, checkpointer=MemorySaver())

        turn1 = run_ecommerce_agent(
            message="Yes, please add 2 Adidas Cap to my cart and wishlist",
            user_id=self.user.pk,
            thread_id="test-thread-1",
            graph=graph,
        )
        self.assertEqual(turn1["tools_used"], ["add_to_cart", "add_to_wishlist"])
        self.assertIn("Adidas Cap", turn1["reply"])
        self.assertEqual(CartItem.objects.get(cart__user=self.user, product=self.cap).quantity, 2)
        self.assertTrue(Wishlist.objects.filter(user=self.user, product=self.cap).exists())

        turn2 = run_ecommerce_agent(
            message="Now show my orders",
            user_id=self.user.pk,
            thread_id="test-thread-1",
            graph=graph,
        )
        self.assertEqual(turn2["tools_used"], ["get_user_orders"])
        self.assertIn("#LX-00001", turn2["reply"])

    def test_human_approval_pause(self):
        fake_llm = FakeToolCallingLLM(
            responses=[
                AIMessage(
                    content="",
                    tool_calls=[
                        {"name": "add_to_cart", "args": {"product_identifier": "Adidas Cap", "quantity": 1}, "id": "call_1"},
                    ],
                ),
            ]
        )
        graph = build_agent_graph(llm=fake_llm, checkpointer=MemorySaver())
        turn = run_ecommerce_agent(
            message="Add Adidas Cap to cart",
            user_id=self.user.pk,
            thread_id="test-approval-thread",
            graph=graph,
        )
        # Without confirmation words ("yes"/"confirm"), tools should not be executed yet, prompting confirmation
        self.assertEqual(turn["tools_used"], [])
        self.assertIn("Please confirm", turn["reply"])
        self.assertEqual(CartItem.objects.filter(cart__user=self.user).count(), 0)

        # Ensure pending tool_calls are closed cleanly in checkpoint state (no dangling tool_calls)
        state_msgs = graph.get_state({"configurable": {"thread_id": "test-approval-thread"}}).values["messages"]
        self.assertEqual(state_msgs[-2].tool_call_id, "call_1")
        self.assertIn("Please confirm", state_msgs[-1].content)

    def test_human_approval_word_boundary_prevents_substring_bypass(self):
        fake_llm = FakeToolCallingLLM(
            responses=[
                AIMessage(
                    content="",
                    tool_calls=[
                        {"name": "add_to_cart", "args": {"product_identifier": "Adidas Cap", "quantity": 1}, "id": "call_sub"},
                    ],
                ),
            ]
        )
        graph = build_agent_graph(llm=fake_llm, checkpointer=MemorySaver())
        turn = run_ecommerce_agent(
            message="Look at Adidas Cap and book it to my cart",
            user_id=self.user.pk,
            thread_id="test-substring-thread",
            graph=graph,
        )
        self.assertEqual(turn["tools_used"], [])
        self.assertIn("Please confirm", turn["reply"])
        self.assertEqual(CartItem.objects.filter(cart__user=self.user).count(), 0)


class ReactSPAAndAPIEndpointTests(TestCase):
    def setUp(self):
        self.user = User.objects.create_user(username="webuser", password="Password123!")
        self.category = Category.objects.create(name="shirts")
        self.product = Product.objects.create(
            name="Adidas T-shirt",
            price=850.0,
            description="stylish tshirt",
            category=self.category,
        )
        self.order = Order.objects.create(user=self.user, total_price=850.0, status="Paid")
        OrderItem.objects.create(order=self.order, product=self.product, quantity=1)

    def test_spa_routes_serve_react_entry(self):
        for route in ["/", "/cart", "/wishlist", "/orders", f"/product/{self.product.pk}"]:
            resp = self.client.get(route)
            self.assertEqual(resp.status_code, 200)
            self.assertContains(resp, '<div id="root"></div>')

    def test_auth_login_me_and_logout(self):
        me_anon = self.client.get("/api/auth/me/")
        self.assertEqual(me_anon.status_code, 200)
        self.assertFalse(me_anon.json()["authenticated"])

        login_resp = self.client.post(
            "/api/auth/login/",
            data=json.dumps({"username": "webuser", "password": "Password123!"}),
            content_type="application/json",
        )
        self.assertEqual(login_resp.status_code, 200)
        self.assertEqual(login_resp.json()["user"]["username"], "webuser")

        me_auth = self.client.get("/api/auth/me/")
        self.assertTrue(me_auth.json()["authenticated"])

        logout_resp = self.client.post("/api/auth/logout/")
        self.assertEqual(logout_resp.status_code, 200)
        self.assertFalse(self.client.get("/api/auth/me/").json()["authenticated"])

    def test_csrf_trusted_origin_for_vite_dev_server(self):
        from django.test import Client

        csrf_client = Client(enforce_csrf_checks=True)
        csrf_client.get("/api/auth/me/")
        csrf_token = csrf_client.cookies["csrftoken"].value
        resp = csrf_client.post(
            "/api/auth/login/",
            data=json.dumps({"username": "webuser", "password": "Password123!"}),
            content_type="application/json",
            HTTP_X_CSRFTOKEN=csrf_token,
            HTTP_ORIGIN="http://localhost:5173",
            HTTP_REFERER="http://localhost:5173/login",
        )
        self.assertEqual(resp.status_code, 200)
        self.assertEqual(resp.json()["user"]["username"], "webuser")

    def test_catalog_api_categories_and_products(self):
        cats = self.client.get("/api/categories/").json()["categories"]
        self.assertEqual(len(cats), 1)
        self.assertEqual(cats[0]["name"], "shirts")

        prods = self.client.get(f"/api/products/?category={self.category.pk}").json()["products"]
        self.assertEqual(len(prods), 1)
        self.assertEqual(prods[0]["name"], "Adidas T-shirt")

        by_cat_query = self.client.get("/api/products/?q=shirts").json()["products"]
        self.assertEqual(len(by_cat_query), 1)
        self.assertEqual(by_cat_query[0]["name"], "Adidas T-shirt")

        by_desc_query = self.client.get("/api/products/?q=stylish").json()["products"]
        self.assertEqual(len(by_desc_query), 1)

        detail = self.client.get(f"/api/products/{self.product.pk}/").json()["product"]
        self.assertEqual(detail["price"], 850.0)

    def test_cart_wishlist_and_orders_api(self):
        self.assertEqual(self.client.get("/api/cart/").status_code, 401)
        self.client.force_login(self.user)

        add_cart = self.client.post(
            f"/api/cart/add/{self.product.pk}/",
            data=json.dumps({"quantity": 2}),
            content_type="application/json",
        )
        self.assertEqual(add_cart.status_code, 200)
        self.assertEqual(add_cart.json()["item_count"], 2)
        self.assertEqual(add_cart.json()["total"], 1700.0)

        item_id = add_cart.json()["items"][0]["id"]
        upd_cart = self.client.post(
            f"/api/cart/update/{item_id}/",
            data=json.dumps({"quantity": 3}),
            content_type="application/json",
        )
        self.assertEqual(upd_cart.json()["total"], 2550.0)

        add_wl = self.client.post(f"/api/wishlist/add/{self.product.pk}/")
        self.assertEqual(add_wl.status_code, 200)
        self.assertEqual(add_wl.json()["count"], 1)

        orders = self.client.get("/api/orders/").json()["orders"]
        self.assertEqual(len(orders), 1)
        self.assertEqual(orders[0]["receipt_number"], f"#LX-{self.order.pk:05d}")

    def test_chatbot_api_rejects_get(self):
        resp = self.client.get("/api/chatbot/")
        self.assertEqual(resp.status_code, 405)

    def test_chatbot_api_requires_auth(self):
        resp = self.client.post(
            "/api/chatbot/",
            data=json.dumps({"message": "Hello"}),
            content_type="application/json",
        )
        self.assertEqual(resp.status_code, 401)

    def test_chatbot_api_empty_message(self):
        self.client.force_login(self.user)
        resp = self.client.post(
            "/api/chatbot/",
            data=json.dumps({"message": ""}),
            content_type="application/json",
        )
        self.assertEqual(resp.status_code, 200)
        self.assertIn("reply", resp.json())

    @patch("store.views.run_ecommerce_agent")
    def test_chatbot_api_invokes_agent_with_authenticated_user(self, mock_agent):
        mock_agent.return_value = {"reply": "Here are your orders.", "tools_used": ["get_user_orders"]}
        self.client.force_login(self.user)
        resp = self.client.post(
            "/api/chatbot/",
            data=json.dumps({"message": "Show my orders"}),
            content_type="application/json",
        )
        self.assertEqual(resp.status_code, 200)
        payload = resp.json()
        self.assertEqual(payload["reply"], "Here are your orders.")
        self.assertEqual(payload["tools_used"], ["get_user_orders"])
        mock_agent.assert_called_once_with(
            message="Show my orders",
            user_id=self.user.pk,
            thread_id=f"user-{self.user.pk}",
        )
