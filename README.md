# 🛒 Smart Grocery — Billing & Management System

A full-featured grocery store billing and management system built as a college project. Dark, terminal-inspired admin panel with real-time inventory, POS-style billing, and sales reporting — no backend server required.

**Live demo:** https://saikot0x.github.io/Smart-Grocery-Billing-System/
               https://smart-grocery-billing-system.vercel.app/

---

## ✨ Features

- 🔐 **Admin Authentication** — secure email/password login via Firebase Auth
- 📊 **Dashboard** — today's sales, low-stock alerts, weekly sales chart, recent activity feed
- 📦 **Product Management** — full CRUD with image upload, stock tracking, low-stock threshold
- 🏷️ **Category Management** — organize products into categories
- 👤 **Customer Management** — CRUD, plus quick "add customer" right from the billing screen
- 🧾 **POS-Style Billing** — click-to-cart product picker, live totals, discounts, atomic stock deduction
- 🖨️ **Printable Invoices** — receipt-style layout with itemized price/qty/total breakdown
- 📈 **Sales Reports** — date-range filtering, top products, daily sales chart
- 📱 **Fully Responsive** — works on desktop, tablet, and mobile

## 🛠️ Tech Stack

- **Frontend:** HTML5, CSS3, Vanilla JavaScript (ES6)
- **Backend:** Firebase Authentication + Firebase Realtime Database
- **Hosting:** GitHub Pages (static, no server needed)

## 📁 Project Structure

```
smart-grocery/
├── index.html          → redirects to login.html
├── login.html           → sign-in screen
├── dashboard.html        → overview, stats, charts
├── products.html         → product CRUD + image upload
├── categories.html       → category CRUD
├── customers.html        → customer CRUD
├── billing.html           → POS billing + invoice
├── reports.html           → sales reports
├── css/
│   ├── style.css          → theme, layout, components
│   └── dashboard.css      → charts, POS layout, invoice/print styles
├── js/
│   ├── firebase.js        → Firebase config + database refs
│   ├── app.js               → shared utilities (toast, auth guard, sidebar)
│   ├── auth.js               → login logic
│   ├── products.js           → product CRUD + image handling
│   ├── categories.js         → category CRUD
│   ├── customers.js          → customer CRUD
│   ├── billing.js             → cart, checkout, invoice generation
│   ├── dashboard.js           → dashboard stats/chart
│   └── reports.js             → sales report logic
└── README.md
```

## 🚀 Running Locally

```bash
git clone https://github.com/<your-username>/<repo-name>.git
cd <repo-name>
python3 -m http.server 8000
```

Then open `http://localhost:8000/login.html`. (Or use the VS Code **Live Server** extension.)

> Note: Firebase Authentication requires an `http://` origin — opening `login.html` directly via `file://` won't work.

## ⚙️ Firebase Configuration

This project connects to a Firebase project for Authentication and the Realtime Database. `js/firebase.js` holds the config. If you fork this repo to run your own instance, replace the config in that file with your own Firebase project's values, and remember to add your deployed domain under **Authentication → Settings → Authorized domains**.

## 🖼️ Notes on Images

Product images are resized client-side (max ~320px, JPEG) and stored directly as base64 strings in the Realtime Database — no Firebase Storage or billing account required.

## 🧑‍💻 Author

**Saikot** — Diploma in Computer Science & Technology
GitHub: [@saikot0x](https://github.com/saikot0x)

Built as a college project exploring frontend development, Firebase, and real-time data-driven UI.

## 📄 License

This project is open for educational use. Feel free to fork and build on it.
