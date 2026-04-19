# 🌑 InvestIn — Smart Investment Analytics Platform

A full-stack MERN application with dark purple theme, AI chatbot, real estate & gold investment analytics.

---

## 📁 Project Structure

```
InvestIn/
├── backend/
│   ├── controllers/
│   │   ├── authController.js        # Signup, Login, GetMe
│   │   ├── realEstateController.js  # Predict, Compare, Locations
│   │   ├── goldController.js        # Predict, Trends
│   │   └── portfolioController.js   # Save, Get, UpdateStatus, Delete
│   ├── data/
│   │   ├── real_estate_data.csv     # 2600+ Chennai property records
│   │   └── gold_data.csv            # 10+ years 22K/24K gold prices
│   ├── middleware/authMiddleware.js
│   ├── models/
│   │   ├── User.js                  # Mongoose User schema (bcrypt)
│   │   └── Investment.js            # Schema with investmentStatus field
│   ├── routes/ (auth, realEstate, gold, portfolio)
│   ├── .env
│   └── server.js
│
└── frontend/
    ├── public/index.html
    └── src/
        ├── components/
        │   ├── Navbar.js            # Dark purple sticky navbar
        │   ├── RecommendationBadge.js
        │   └── Chatbot.js           # 🤖 AI Investment Advisor (Claude API)
        ├── context/AuthContext.js
        ├── pages/
        │   ├── Home.js              # Dark landing page
        │   ├── Login.js / Signup.js
        │   ├── Dashboard.js
        │   ├── RealEstate.js        # Predict + WHY explanation + trend analysis
        │   ├── Gold.js
        │   ├── Portfolio.js         # Invested/Analyzed toggle + Next suggestions
        │   └── Strategies.js
        ├── App.js                   # Routes + global Chatbot
        └── index.css                # Dark purple Tailwind theme
```

---

## 🚀 Setup Instructions

### Prerequisites
- Node.js v18+
- MongoDB running on `mongodb://localhost:27017`

### Step 1 — Unzip & Install
```bash
unzip InvestIn.zip
cd InvestIn

# Backend
cd backend && npm install

# Frontend
cd ../frontend && npm install
```

### Step 2 — Start MongoDB
```bash
# macOS: brew services start mongodb-community
# Linux: sudo systemctl start mongod
```

### Step 3 — Start Backend (Terminal 1)
```bash
cd backend
npm run dev     # uses nodemon
# OR: node server.js
```
→ Runs on http://localhost:5000

### Step 4 — Start Frontend (Terminal 2)
```bash
cd frontend
npm start
```
→ Opens http://localhost:3000

---

## 🤖 Chatbot Setup

The chatbot uses the Anthropic Claude API directly from the browser.

**Important:** The chatbot API call is made from the frontend. For production, proxy it through your backend with an API key. For development, the call is made directly.

If you see a chatbot error, the API call may be blocked in certain environments. The rest of the app works independently.

---

## 🔑 API Endpoints

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | /api/auth/signup | ❌ | Register |
| POST | /api/auth/login | ❌ | Login + JWT |
| GET | /api/auth/me | ✅ | Current user |
| POST | /api/realestate/predict | ✅ | Predict future price + WHY |
| GET | /api/realestate/locations | ✅ | List known areas |
| POST | /api/realestate/compare | ✅ | Compare 2 areas |
| POST | /api/gold/predict | ✅ | Predict gold price |
| GET | /api/gold/trends | ✅ | Historical trends |
| POST | /api/portfolio/save | ✅ | Save prediction |
| GET | /api/portfolio/get | ✅ | Get all investments |
| PATCH | /api/portfolio/:id/status | ✅ | Toggle invested/analyzed |
| DELETE | /api/portfolio/:id | ✅ | Remove entry |

---

## ✨ New Features in v2

- **Dark Purple + White + Black theme** throughout
- **Recommendation Explanation** — Real Estate page now shows WHY the recommendation is Buy/Wait/Sell with factor-by-factor breakdown
- **Trend Analysis section** — explains historical vs predicted data, formula used, and what the chart shows
- **AI Chatbot (InvestBot)** — floating bottom-right, only answers investment questions, powered by Claude
- **Portfolio: Invested vs Analyzed** — toggle each entry as "Invested" (with optional investment number) or "Analyzed only"
- **Next Investment Suggestions** — smart suggestions at bottom of portfolio based on what you already have
- **Area Chart** with gradient fill for price trends

---

## 📦 Create InvestIn.zip

```bash
# macOS/Linux
cd ..
zip -r InvestIn.zip InvestIn/ --exclude "*/node_modules/*" --exclude "*/.git/*"

# Windows PowerShell
Compress-Archive -Path InvestIn -DestinationPath InvestIn.zip
```

---

## 🛠 Tech Stack

- **Backend**: Node.js, Express, MongoDB, Mongoose, JWT, bcryptjs, csv-parse
- **Frontend**: React 18, React Router v6, Tailwind CSS, Recharts, Axios
- **AI**: Anthropic Claude API (claude-sonnet-4-20250514)
- **Charts**: Recharts (AreaChart, LineChart, BarChart, RadarChart)
