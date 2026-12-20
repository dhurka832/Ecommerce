# 🛍️ LUXE STORE — Full-Stack AI E-Commerce Platform & Agentic Shopping Assistant

A full-stack e-commerce web platform built with **Django 5 & Django REST Framework**, **React.js (Vite + React Router)**, **LangGraph + LangChain (Google Gemini / OpenAI)** AI Shopping Concierge, and **Stripe Payment** integration.

---

## ✨ Features

- **LangGraph AI Shopping Concierge (Login-Protected):**
  - Fetch products **category-wise** or via **natural-language questions** (e.g., *"something for travel under ₹1000"*, *"fruits category"*).
  - **Add to Cart** and **Add to Wishlist** directly through conversation with live React UI sync and **Human-in-the-Loop approval**.
  - **Fetch User Order Details & Tracking** (`#LX-xxxxx` receipts, status, timestamps, and line items) scoped strictly to the signed-in user.
  - Multi-turn conversation memory via LangGraph `MemorySaver`.
- **React.js Single Page Application:**
  - Built with React, Vite, and React Router (`frontend/`) and served directly by Django (`frontend/dist/`).
- **Smart Product Discovery:** Live search across product names, descriptions, and categories, plus instant category pill filtering.
- **Cart & Wishlist Management:** Persistent user cart with quantity steppers, quick wishlist saving, and move-to-bag actions.
- **Secure Stripe Checkout:** Interactive virtual credit card preview, 1-click Stripe test card presets, and order confirmation.
- **Order History & Authentication:** Session-based registration, sign-in, logout, and CSRF protection (`CSRF_TRUSTED_ORIGINS` configured for both Django and Vite dev server).

---

## Screenshots 

### Banner Page
<img width="1920" height="1020" alt="banner" src="https://github.com/user-attachments/assets/656f6d0f-2715-454f-914d-feba778994e3" />

### All Products
<img width="1920" height="1020" alt="all_products" src="https://github.com/user-attachments/assets/a6d47d6e-dfcd-4dc0-940d-1a8b3dd027da" />

### Ecommerce Agent - Show and Filter Products
<img width="1920" height="1020" alt="ecommerce_agent" src="https://github.com/user-attachments/assets/6cedfe89-f162-45ed-a9e6-9f863a608f0c" />

### Ecommerce Agent - Add Cart
<img width="1920" height="1020" alt="ecommerce_agent(2)" src="https://github.com/user-attachments/assets/11b6ca8e-34f7-484b-aa1d-5c75a73b8e42" />

### Ecommerce Agent - Order Details
<img width="1920" height="1020" alt="ecommerce_agent(3)" src="https://github.com/user-attachments/assets/de9cb875-eb99-4c96-9dae-6675c10f3219" />

### Cart Page
<img width="1920" height="1020" alt="cart" src="https://github.com/user-attachments/assets/8aa21291-d60a-491c-8457-6b19fef02c13" />

### Checkout Page
<img width="1920" height="1020" alt="checkout" src="https://github.com/user-attachments/assets/d88f60df-250f-442f-aa9a-7bf3dc448dc8" />

### Order Success
<img width="1920" height="1020" alt="order_confirm" src="https://github.com/user-attachments/assets/64de6111-eedd-4b88-8f34-b6177f350e75" />

### Orders History
<img width="1920" height="1020" alt="orders" src="https://github.com/user-attachments/assets/14f9ba2e-8242-4a68-b5d7-e1dfa80ddc92" />

### Wishlist Page
<img width="1920" height="1020" alt="wishlist" src="https://github.com/user-attachments/assets/177428b3-b80c-4bd5-aab1-ed99bb0909ce" />

### Login Page
<img width="1920" height="1020" alt="login" src="https://github.com/user-attachments/assets/94cf98be-d03c-4fef-9fe5-c5a063e150f1" />

### Register Page
<img width="1920" height="1020" alt="register" src="https://github.com/user-attachments/assets/699533f0-7af8-409a-b51d-86e99ef8721b" />

## 🛠️ Tech Stack

| Layer | Technologies |
|---|---|
| **Backend & API** | Python 3.10+, Django 5, Django REST Framework, Django ORM, SQLite |
| **AI Agent** | LangGraph (`StateGraph`, `MemorySaver`), LangChain (`@tool`), Google Gemini / OpenAI |
| **Frontend** | React, Vite, React Router, CSS3 |
| **Payments** | Stripe API |
| **Testing** | Pytest, Django Test Runner (`python manage.py test`) |

---

## 🚀 Quick Start

### 1. Setup Backend Environment
```bash
python -m venv venv
# Windows:
venv\Scripts\activate
# macOS/Linux:
source venv/bin/activate

pip install -r requirements.txt
```

### 2. Configure Environment Variables
Create a `.env` file in the project root:
```env
STRIPE_SECRET_KEY=sk_test_your_secret_key
STRIPE_PUBLISHABLE_KEY=pk_test_your_publishable_key
GEMINI_API_KEY=your_google_gemini_api_key
OPENAI_API_KEY=your_openai_api_key
```

### 3. Build React Frontend
```bash
cd frontend
npm install
npm run build
cd ..
```

### 4. Run Migrations & Start Server
```bash
python manage.py migrate
python manage.py runserver
```
Visit `http://localhost:8000`

### Optional: Frontend Development Mode (Hot Reload)
Run Django in one terminal (`python manage.py runserver`) and Vite in another:
```bash
cd frontend
npm run dev
```
Visit `http://localhost:5173` (Vite proxies `/api`, `/media`, and `/admin` to `http://127.0.0.1:8000`).

---

## 🔑 Demo Account
- **Username:** `Dhurka`
- **Password:** `Dhurka@345`

---

## 🧪 Running Tests

```bash
python manage.py test
```

---

## 📁 Project Structure

```text
Ecommerce/
├── ecommerce/                # Django core settings & master URLs
├── store/                    # Django backend, DRF APIs, & AI agent
│   ├── agent.py              # LangGraph StateGraph workflow & MemorySaver runner
│   ├── agent_tools.py        # LangChain tools (search, cart, wishlist, orders)
│   ├── drf_views.py          # Django REST Framework API endpoints
│   ├── models.py             # Product, Category, Cart, Order, Wishlist
│   ├── views.py              # SPA index entrypoint & chatbot API view
│   ├── urls.py               # API routes & SPA fallback routing
│   ├── tests.py              # Unit, LangGraph, & API tests
│   └── test_drf.py           # DRF endpoint & security tests
├── frontend/                 # React + Vite SPA
├── media/                    # Product media assets
└── manage.py                 # Django CLI management script
```
