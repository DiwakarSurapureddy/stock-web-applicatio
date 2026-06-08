#cd backend
#uvicorn main:app --reload --port 8000

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
import yfinance as yf
import numpy as np
from sklearn.preprocessing import MinMaxScaler
from sklearn.linear_model import LinearRegression
import uvicorn
import warnings
warnings.filterwarnings("ignore")

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Prediction ────────────────────────────────────────────────────────────────

def weighted_moving_average(closes, window):
    arr = np.array(closes[-window:])
    w   = np.arange(1, window + 1, dtype=float)
    return float(np.dot(arr, w) / w.sum())

def exponential_smoothing(closes, alpha=0.3):
    r = closes[0]
    for p in closes[1:]:
        r = alpha * p + (1 - alpha) * r
    return float(r)

def linear_regression_predict(closes, lookback=30):
    arr = np.array(closes[-lookback:])
    X   = np.arange(lookback).reshape(-1, 1)
    return float(LinearRegression().fit(X, arr).predict([[lookback]])[0])

def lstm_simulation(closes, lookback=60):
    if len(closes) < lookback + 5:
        return linear_regression_predict(closes)
    arr    = np.array(closes).reshape(-1, 1)
    scaler = MinMaxScaler()
    scaled = scaler.fit_transform(arr).flatten()
    seqs, targets = [], []
    for i in range(lookback, len(scaled)):
        seqs.append(scaled[i - lookback:i])
        targets.append(scaled[i])
    seqs    = np.array(seqs)
    targets = np.array(targets)
    query   = scaled[-lookback:]
    dots    = seqs @ query
    norms   = np.linalg.norm(seqs, axis=1) * np.linalg.norm(query)
    norms   = np.where(norms == 0, 1e-9, norms)
    sims    = dots / norms
    k       = min(5, len(sims))
    top_k   = np.argsort(sims)[-k:]
    w       = sims[top_k] - sims[top_k].min() + 1e-9
    w      /= w.sum()
    pred    = float(np.dot(w, targets[top_k]))
    return float(scaler.inverse_transform([[pred]])[0][0])

def ensemble_predict(closes):
    return round(
        0.40 * lstm_simulation(closes,            min(60, len(closes) - 5))
      + 0.30 * linear_regression_predict(closes,  min(30, len(closes) - 2))
      + 0.20 * weighted_moving_average(closes,    min(20, len(closes)))
      + 0.10 * exponential_smoothing(closes), 2)

# ── Indicators ────────────────────────────────────────────────────────────────

def compute_rsi(closes, period=14):
    if len(closes) < period + 1:
        return 50.0
    gains, losses = [], []
    for i in range(1, period + 1):
        d = closes[-i] - closes[-i - 1]
        (gains if d > 0 else losses).append(abs(d))
    rs = (np.mean(gains) if gains else 0) / (np.mean(losses) if losses else 1e-9)
    return round(100 - 100 / (1 + rs), 2)

def compute_macd(closes):
    def ema(arr, n):
        k, r = 2/(n+1), [arr[0]]
        for v in arr[1:]: r.append(v*k + r[-1]*(1-k))
        return np.array(r)
    e12  = ema(closes, 12)
    e26  = ema(closes, 26)
    mc   = e12 - e26
    sig  = ema(mc, 9)
    return round(float(mc[-1]),4), round(float(sig[-1]),4), round(float((mc-sig)[-1]),4)

def compute_bollinger(closes, period=20):
    if len(closes) < period:
        return None, None, None
    sl  = closes[-period:]
    avg = np.mean(sl)
    std = np.std(sl)
    return round(avg+2*std,2), round(float(avg),2), round(avg-2*std,2)

# ── Routes ────────────────────────────────────────────────────────────────────

@app.get("/")
def root():
    return {"message": "Stock Market Analysis AI API is running", "status": "ok"}

@app.get("/health")
def health():
    return {"status": "ok"}

@app.get("/stock/{ticker}")
def get_stock(ticker: str, period: str = "1y"):
    ticker = ticker.upper().strip()
    try:
        stock = yf.Ticker(ticker)
        df    = stock.history(period=period)
    except Exception as e:
        return JSONResponse(status_code=500, content={"detail": f"yfinance error: {str(e)}"})

    if df is None or df.empty:
        return JSONResponse(status_code=404, content={
            "detail": f"Ticker '{ticker}' not found. Indian stocks: add .NS suffix e.g. RELIANCE.NS"
        })

    df.reset_index(inplace=True)
    closes = df["Close"].tolist()

    try:
        info   = stock.info
        name   = info.get("longName") or info.get("shortName") or ticker
        sector = info.get("sector", "N/A")
        mktcap = info.get("marketCap")
        pe     = info.get("trailingPE")
    except Exception:
        name, sector, mktcap, pe = ticker, "N/A", None, None

    rsi_val               = compute_rsi(closes)
    macd_v, sig_v, hist_v = compute_macd(closes)
    bb_u, bb_m, bb_l      = compute_bollinger(closes)

    return {
        "ticker":        ticker,
        "name":          name,
        "sector":        sector,
        "current_price": round(float(df["Close"].iloc[-1]), 2),
        "market_cap":    mktcap,
        "pe_ratio":      pe,
        "indicators": {
            "rsi":         rsi_val,
            "macd":        macd_v,
            "macd_signal": sig_v,
            "macd_hist":   hist_v,
            "bb_upper":    bb_u,
            "bb_middle":   bb_m,
            "bb_lower":    bb_l,
        },
        "data": [
            {
                "date":   str(r["Date"])[:10],
                "open":   round(float(r["Open"]),  2),
                "high":   round(float(r["High"]),  2),
                "low":    round(float(r["Low"]),   2),
                "close":  round(float(r["Close"]), 2),
                "volume": int(r["Volume"]),
            }
            for _, r in df.iterrows()
        ],
    }

@app.get("/predict/{ticker}")
def predict(ticker: str):
    ticker = ticker.upper().strip()
    try:
        df = yf.Ticker(ticker).history(period="1y")
    except Exception as e:
        return JSONResponse(status_code=500, content={"detail": f"yfinance error: {str(e)}"})

    if df is None or df.empty:
        return JSONResponse(status_code=404, content={"detail": f"Ticker '{ticker}' not found."})

    closes  = df["Close"].tolist()
    curr    = round(closes[-1], 2)

    try:
        pred = ensemble_predict(closes)
    except Exception as e:
        return JSONResponse(status_code=500, content={"detail": f"Prediction failed: {str(e)}"})

    change  = round(pred - curr, 2)
    chg_pct = round(change / curr * 100, 2)
    vol     = round(float(np.std(closes[-30:]) / np.mean(closes[-30:])) * 100, 2)
    conf    = max(60, round(100 - vol * 2, 1))

    return {
        "ticker":          ticker,
        "current_price":   curr,
        "predicted_price": pred,
        "change":          change,
        "change_pct":      chg_pct,
        "signal":          "Bullish" if change > 0 else "Bearish",
        "confidence":      f"{conf}%",
        "model":           "Ensemble (LSTM Sim + LR + WMA + EXP)",
    }

if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
