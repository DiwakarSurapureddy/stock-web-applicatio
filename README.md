# 📉 Stock Market Analysis AI

A full-stack **Stock Price Analysis & Prediction Dashboard** built with React (frontend) and FastAPI (backend). It fetches real-time historical stock data using **yfinance** and predicts the next-day closing price using an **Ensemble Model** (LSTM Simulation + Linear Regression + WMA + Exponential Smoothing).

---

## 🚀 Live Demo

| Service | URL |
|---------|-----|
| Frontend | https://your-app.vercel.app |
| Backend API | https://your-api.onrender.com |
| API Docs | https://your-api.onrender.com/docs |

---

## 🖼️ Screenshots

> Dashboard with Price Chart, RSI, MACD, Volume Chart and AI Prediction

---

## 🗂️ Project Structure

```
STOCK PRICE ANALYSIS/
│
├── frontend/                    ← React App (Vercel)
│   ├── public/
│   │   └── index.html
│   ├── src/
│   │   ├── App.jsx
│   │   ├── index.js
│   │   └── components/
│   │       ├── LineChart.jsx
│   │       ├── VolumeChart.jsx
│   │       ├── RSIChart.jsx
│   │       └── MACDChart.jsx
│   ├── .env
│   └── package.json
│
└── backend/                     ← FastAPI App (Render)
    ├── main.py
    ├── requirements.txt
    └── render.yaml
```

---

## ⚙️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React.js, SVG Charts, Axios |
| Backend | FastAPI, Python 3.12 |
| Data Source | yfinance (Yahoo Finance) |
| Prediction Model | Ensemble (LSTM Sim + Linear Regression + WMA + EXP) |
| Deployment | Vercel (frontend) + Render (backend) |

---

## 📊 Features

- 🔍 **Stock Search** — Search any stock by ticker symbol (e.g. AAPL, TSLA, RELIANCE.NS)
- 📈 **Price Chart** — Closing price with SMA 20, SMA 50, Bollinger Bands overlay
- 📊 **Volume Chart** — Daily trading volume (green = bullish, red = bearish)
- ⚡ **RSI Indicator** — 14-period Relative Strength Index with overbought/oversold zones
- 🔀 **MACD Chart** — MACD line, Signal line, Histogram
- 🤖 **AI Prediction** — Next-day closing price prediction with confidence score and Bullish/Bearish signal
- 📋 **Historical Data Table** — Full 1-year OHLCV data table with daily change column

---

## 🛠️ Run Locally

### Backend
```bash
cd backend
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

### Frontend
```bash
cd frontend
npm install
npm start
```

Create `frontend/.env`:
```env
REACT_APP_API_URL=http://localhost:8000
```

Open `http://localhost:3000` in your browser.

---

## 🌐 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/` | API health check |
| GET | `/stock/{ticker}` | Fetch 1-year OHLCV data + indicators |
| GET | `/predict/{ticker}` | Predict next-day closing price |
| GET | `/health` | Server status |

### Example Response — `/stock/AAPL`
```json
{
  "ticker": "AAPL",
  "name": "Apple Inc.",
  "sector": "Technology",
  "current_price": 189.50,
  "indicators": {
    "rsi": 58.3,
    "macd": 1.234,
    "bb_upper": 195.2,
    "bb_lower": 180.1
  },
  "data": [...]
}
```

### Example Response — `/predict/AAPL`
```json
{
  "ticker": "AAPL",
  "current_price": 189.50,
  "predicted_price": 191.20,
  "change": 1.70,
  "change_pct": 0.90,
  "signal": "Bullish",
  "confidence": "82%",
  "model": "Ensemble (LSTM Sim + LR + WMA + EXP)"
}
```

---

## 🚀 Deployment

### Backend → Render
1. Push `backend/` to GitHub
2. Go to [render.com](https://render.com) → New Web Service
3. Connect GitHub repo
4. Set **Build Command**: `pip install -r requirements.txt`
5. Set **Start Command**: `uvicorn main:app --host 0.0.0.0 --port $PORT`
6. Deploy → Copy the URL

### Frontend → Vercel
1. Update `frontend/.env` with Render URL
2. Push `frontend/` to GitHub
3. Go to [vercel.com](https://vercel.com) → New Project → Import repo
4. Add Environment Variable: `REACT_APP_API_URL=https://your-api.onrender.com`
5. Deploy ✅

---

## 🤖 Prediction Model

The prediction uses a **weighted ensemble** of 4 models:

```
40% — LSTM Simulation  (k-NN on normalized price sequences)
30% — Linear Regression (trend extrapolation)
20% — Weighted Moving Average (recent price weighted higher)
10% — Exponential Smoothing (alpha=0.3)
```

---

## 📦 Dependencies

### Backend
```
fastapi
uvicorn
yfinance
numpy
pandas
scikit-learn
```

### Frontend
```
react
axios
```

---

## 👨‍💻 Author

**Diwakar**

---

## 📄 License

This project is open source and available under the [MIT License](LICENSE).