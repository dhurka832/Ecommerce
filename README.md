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
- **Order History & Authentication:** Session-based registration, sign-in, logout, and CSRF protection.

---

## 🚀 Local Quick Start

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
SECRET_KEY=your-django-secret-key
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

---

## ☁️ Live Deployment on Render

You can easily deploy this full-stack application live on **Render** as a Python Web Service. Follow these steps:

### Step 1: Push your Code to GitHub
Ensure your repository is pushed to GitHub.

### Step 2: Create a New Web Service on Render
1. Go to your [Render Dashboard](https://dashboard.render.com/).
2. Click **New** → **Web Service**.
3. Connect your GitHub repository.

### Step 3: Configure Build & Start Settings on Render
Configure your Render Web Service with these exact settings:
- **Environment:** `Python 3`
- **Build Command:**
  ```bash
  pip install -r requirements.txt && cd frontend && npm install && npm run build && cd .. && python manage.py collectstatic --noinput && python manage.py migrate
  ```
- **Start Command:**
  ```bash
  gunicorn ecommerce.wsgi:application
  ```

### Step 4: Set Environment Variables on Render
In your Render dashboard under **Environment**, add your production secrets:
- `SECRET_KEY` = `your-secure-production-secret-key`
- `DEBUG` = `False`
- `ALLOWED_HOSTS` = `your-render-app-name.onrender.com`
- `CSRF_TRUSTED_ORIGINS` = `https://your-render-app-name.onrender.com`
- `STRIPE_SECRET_KEY` = `sk_test_...`
- `STRIPE_PUBLISHABLE_KEY` = `pk_test_...`
- `GEMINI_API_KEY` = `your_gemini_api_key`

Click **Save Changes**, and Render will build and deploy your full-stack AI e-commerce application live!

---

## 🔑 Demo Account
- **Username:** `Dhurka`
- **Password:** `Dhurka@345`

---

## 🧪 Running Tests

```bash
python manage.py test
```
