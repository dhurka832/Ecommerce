from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand
from django.db import transaction

from store.models import Category, Product

INITIAL_CATEGORIES = [
    "shirts",
    "water bottle",
    "fruits",
    "bags",
    "shoes",
    "vegetables",
    "caps",
    "sweater",
    "mobiles",
]

INITIAL_PRODUCTS = [
    {
        "name": "Adidas T-shirt",
        "price": 850.0,
        "description": "stylish tshirt",
        "image": "products/product1.jpg",
        "category": "shirts",
    },
    {
        "name": "Stylish Sweater",
        "price": 1500.0,
        "description": "prevent cold",
        "image": "products/product2.jpg",
        "category": "sweater",
    },
    {
        "name": "Travel Bag",
        "price": 650.0,
        "description": "enjoy ur travel",
        "image": "products/product7.jpg",
        "category": "bags",
    },
    {
        "name": "Adidas Cap",
        "price": 300.0,
        "description": "stylish cap",
        "image": "products/product6.jpg",
        "category": "caps",
    },
    {
        "name": "Adidas Water Bottle",
        "price": 250.0,
        "description": "hydrate ur body",
        "image": "products/product3.jpg",
        "category": "water bottle",
    },
    {
        "name": "Sports Shoe",
        "price": 750.0,
        "description": "play and enjoy",
        "image": "products/product8.jpg",
        "category": "shoes",
    },
    {
        "name": "Oranges",
        "price": 150.0,
        "description": "glow skin",
        "image": "products/orange.jpeg",
        "category": "fruits",
    },
    {
        "name": "Plums",
        "price": 200.0,
        "description": "enjoy and taste",
        "image": "products/plum_2.34.57PM.jpeg",
        "category": "fruits",
    },
    {
        "name": "Blue Berry",
        "price": 350.0,
        "description": "...",
        "image": "products/berry.jpeg",
        "category": "fruits",
    },
    {
        "name": "IPhone",
        "price": 35000.0,
        "description": "capture ur happiness",
        "image": "products/product9.jpeg",
        "category": "mobiles",
    },
    {
        "name": "Cotton Socks",
        "price": 250.0,
        "description": "preventur legs from sweat",
        "image": "products/cotton-socks_2.34.50PM.png",
        "category": "shoes",
    },
    {
        "name": "Broccali",
        "price": 80.0,
        "description": "green broccali",
        "image": "products/broccali.jpeg",
        "category": "vegetables",
    },
    {
        "name": "Cauliflower",
        "price": 60.0,
        "description": "...",
        "image": "products/cauliflower.jpg",
        "category": "vegetables",
    },
    {
        "name": "Mango",
        "price": 150.0,
        "description": "alphonse variety",
        "image": "products/images-4.jpeg",
        "category": "fruits",
    },
]


class Command(BaseCommand):
    """Populate initial store categories, products, and demo user if missing."""

    help = "Idempotently seed categories, products, and demo user for deployment."

    @transaction.atomic
    def handle(self, *args, **options):
        categories_by_name = {}
        for name in INITIAL_CATEGORIES:
            category, _ = Category.objects.get_or_create(name=name)
            categories_by_name[name] = category

        created_products = 0
        for item in INITIAL_PRODUCTS:
            category = categories_by_name[item["category"]]
            _, created = Product.objects.get_or_create(
                name=item["name"],
                defaults={
                    "price": item["price"],
                    "description": item["description"],
                    "image": item["image"],
                    "category": category,
                },
            )
            if created:
                created_products += 1

        user_model = get_user_model()
        if not user_model.objects.filter(username="Dhurka").exists():
            user_model.objects.create_user(username="Dhurka", password="Dhurka@345")

        self.stdout.write(
            self.style.SUCCESS(
                f"Seed complete (categories={len(categories_by_name)}, new_products={created_products})."
            )
        )
