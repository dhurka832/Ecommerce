# 🛍️ LUXE — Full-Stack AI E-Commerce Platform & Agentic Shopping Assistant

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
