// App.jsx — Stock Market Analysis AI
// Fixed: API URL, ticker symbols, error handling

import React, { useState, useEffect } from "react";
import axios from "axios";
import LineChart   from "./components/LineChart";
import VolumeChart from "./components/VolumeChart";
import RSIChart    from "./components/RSIChart";
import MACDChart   from "./components/MACDChart";
import PredictionCompareChart from "./components/PredictionCompareChart";

// ── API Base URL ─────────────────────────────────────────────────────────────
const API = process.env.REACT_APP_API_URL || "http://localhost:8000";

// ── Correct Yahoo Finance ticker symbols ─────────────────────────────────────
const QUICK_TICKERS = [
  "AAPL", "GOOG", "MSFT", "TSLA",
  "AMZN", "NVDA", "META", "NFLX",
];

// ── Inline styles ─────────────────────────────────────────────────────────────
const s = {
  page:  { minHeight:"100vh", background:"#0a0e1a", color:"#e2e8f0", padding:"16px" },
  card:  { background:"#111827", border:"1px solid #1e2d45", borderRadius:"12px", padding:"16px" },
  tab:   (a) => ({
    background: a ? "linear-gradient(135deg,#3b82f6,#6366f1)" : "#111827",
    border: `1px solid ${a ? "#3b82f6" : "#1e2d45"}`,
    borderRadius: "7px", padding: "6px 14px",
    color: a ? "#fff" : "#8892a4",
    fontSize: "12px", cursor: "pointer", fontWeight: a ? 700 : 400,
  }),
  btn: (bg = "linear-gradient(135deg,#3b82f6,#6366f1)") => ({
    background: bg, border: "none", borderRadius: "8px",
    padding: "9px 18px", color: "#fff", fontWeight: 700,
    fontSize: "13px", cursor: "pointer",
  }),
  input: {
    background: "#0a0e1a", border: "1px solid #1e2d45",
    borderRadius: "8px", padding: "8px 12px",
    color: "#e2e8f0", fontSize: "14px",
    width: "200px", outline: "none",
  },
  statBox: {
    background: "#0a0e1a", border: "1px solid #1e2d45",
    borderRadius: "8px", padding: "10px 14px",
  },
};

export default function App() {
  const [ticker,     setTicker]     = useState("AAPL");
  const [input,      setInput]      = useState("AAPL");
  const [stockData,  setStockData]  = useState(null);
  const [predicted,  setPredicted]  = useState(null);
  const [loading,    setLoading]    = useState(false);
  const [predicting, setPredicting] = useState(false);
  const [error,      setError]      = useState("");
  const [activeTab,  setActiveTab]  = useState("price");
  const [showBoll,   setShowBoll]   = useState(false);
  const [showSMA30,  setShowSMA30]  = useState(true);
  const [showSMA90,  setShowSMA90]  = useState(true);

  // ── Fetch stock OHLCV ──────────────────────────────────────────────────────
  const fetchStock = async (sym) => {
    setLoading(true);
    setError("");
    setPredicted(null);
    setStockData(null);

    try {
      const url = `${API}/stock/${sym}`;
      console.log("Fetching:", url);           // debug log

      const res = await axios.get(url, { timeout: 15000 });

      // Normalise keys → lowercase for chart components
      const norm = {
        ...res.data,
        data: res.data.data.map((r) => ({
          date:   r.date   || r.Date,
          open:   r.open   || r.Open,
          high:   r.high   || r.High,
          low:    r.low    || r.Low,
          close:  r.close  || r.Close,
          volume: r.volume || r.Volume,
        })),
      };
      setStockData(norm);
    } catch (err) {
      console.error("Fetch error:", err);
      if (err.code === "ERR_NETWORK" || err.message === "Network Error") {
        setError("Cannot connect to backend. Make sure backend is running on port 8000.");
      } else {
        setError(
          err.response?.data?.detail ||
          `Failed to load '${sym}'. Check the ticker symbol.`
        );
      }
    } finally {
      setLoading(false);
    }
  };

  // ── LSTM Prediction ────────────────────────────────────────────────────────
  const runPrediction = async () => {
    setPredicting(true);
    setError("");
    try {
      const res = await axios.get(`${API}/predict/${ticker}`, { timeout: 30000 });
      setPredicted(res.data);
    } catch (err) {
      setError(err.response?.data?.detail || "Prediction failed. Please try again.");
    } finally {
      setPredicting(false);
    }
  };

  const handleSearch = () => {
    const sym = input.toUpperCase().trim();
    if (!sym) return;
    setTicker(sym);
    fetchStock(sym);
  };

  const downloadHistoricalData = () => {
    if (!rows.length) return;
    const header = ["Date,Open,High,Low,Close,Volume"].join(",");
    const csv = rows
      .map((r) => `${r.date},${r.open},${r.high},${r.low},${r.close},${r.volume}`)
      .join("\r\n");
    const blob = new Blob([header + "\r\n" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${ticker}_historical_data.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  useEffect(() => { fetchStock("AAPL"); }, []);

  // ── Derived values ─────────────────────────────────────────────────────────
  const rows   = stockData?.data || [];
  const reversedRows = [...rows].reverse();
  const curr   = rows[rows.length - 1];
  const prev   = rows[rows.length - 2];
  const chg    = curr && prev ? (curr.close - prev.close).toFixed(2)                      : null;
  const chgPct = curr && prev ? (((curr.close - prev.close) / prev.close) * 100).toFixed(2) : null;
  const isUp   = chg > 0;

  const stats = curr ? [
    { label: "Open",     value: `$${curr.open}`  },
    { label: "High",     value: `$${curr.high}`  },
    { label: "Low",      value: `$${curr.low}`   },
    { label: "Close",    value: `$${curr.close}` },
    { label: "Volume",   value: `${(curr.volume / 1e6).toFixed(2)}M` },
    { label: "52W High", value: `$${Math.max(...rows.map((d) => d.high)).toFixed(2)}` },
    { label: "52W Low",  value: `$${Math.min(...rows.map((d) => d.low)).toFixed(2)}`  },
    { label: "Avg Vol",  value: `${(rows.reduce((a, d) => a + d.volume, 0) / rows.length / 1e6).toFixed(2)}M` },
  ] : [];

  const tabs = [
    { id: "price",  label: "📈 Price Chart"   },
    { id: "volume", label: "📊 Volume Chart"  },
    { id: "rsi",    label: "⚡ RSI Indicator" },
    { id: "macd",   label: "🔀 MACD Chart"   },
  ];

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <div style={s.page}>

      {/* Header */}
      <div style={{ display:"flex", justifyContent:"space-between",
                    alignItems:"center", marginBottom:"20px",
                    flexWrap:"wrap", gap:"12px" }}>
        <div>
          <h1 style={{ margin:0, fontSize:"22px", fontWeight:800,
                       background:"linear-gradient(135deg,#3b82f6,#a855f7)",
                       WebkitBackgroundClip:"text", WebkitTextFillColor:"transparent" }}>
            📉 Stock Market Analysis AI
          </h1>
          <p style={{ margin:"2px 0 0", fontSize:"12px", color:"#8892a4" }}>
            LSTM-Powered Stock Price Analysis &amp; Prediction Dashboard
          </p>
        </div>

        <div style={{ display:"flex", gap:"8px", alignItems:"center" }}>
          <input
            value={input}
            style={s.input}
            placeholder="e.g. AAPL, GOOG, TSLA"
            onChange={(e) => setInput(e.target.value.toUpperCase())}
            onKeyDown={(e) => e.key === "Enter" && handleSearch()}
          />
          <button style={s.btn()} onClick={handleSearch}>Search</button>
        </div>
      </div>

      {/* Quick Tickers */}
      <div style={{ display:"flex", gap:"6px", flexWrap:"wrap", marginBottom:"16px" }}>
        {QUICK_TICKERS.map((sym) => (
          <button key={sym} style={s.tab(ticker === sym)}
            onClick={() => { setInput(sym); setTicker(sym); fetchStock(sym); }}>
            {sym}
          </button>
        ))}
      </div>

      {/* Error Banner */}
      {error && (
        <div style={{ background:"#2d0f0f", border:"1px solid #ef4444",
                      borderRadius:"8px", padding:"12px 16px",
                      color:"#ef4444", marginBottom:"14px", fontSize:"13px",
                      display:"flex", alignItems:"flex-start", gap:"8px" }}>
          <span>⚠️</span>
          <div>
            <strong>Error:</strong> {error}
            <div style={{ marginTop:"6px", fontSize:"12px", color:"#fca5a5" }}>
              Make sure backend is running: <code>uvicorn main:app --reload --port 8000</code>
            </div>
          </div>
        </div>
      )}

      {/* Loading */}
      {loading && (
        <div style={{ textAlign:"center", padding:"80px 0", color:"#8892a4" }}>
          <div style={{ fontSize:"40px", marginBottom:"16px" }}>⏳</div>
          <p style={{ fontSize:"15px" }}>
            Fetching market data for&nbsp;
            <strong style={{ color:"#3b82f6" }}>{ticker}</strong>…
          </p>
        </div>
      )}

      {/* Main Dashboard */}
      {!loading && stockData && (
        <>
          {/* Stock Info Bar */}
          <div style={{ ...s.card, display:"flex", flexWrap:"wrap",
                        gap:"24px", alignItems:"center", marginBottom:"16px" }}>
            <div>
              <div style={{ fontSize:"22px", fontWeight:800 }}>{ticker}</div>
              <div style={{ fontSize:"12px", color:"#8892a4" }}>
                {stockData.name} &middot; {stockData.sector}
              </div>
            </div>

            <div>
              <div style={{ fontSize:"28px", fontWeight:700 }}>
                ${curr?.close?.toFixed(2)}
              </div>
              <div style={{ fontSize:"13px", fontWeight:600,
                            color: isUp ? "#10b981" : "#ef4444" }}>
                {isUp ? "▲" : "▼"}&nbsp;
                {Math.abs(chg)}&nbsp;({Math.abs(chgPct)}%)&nbsp;
                {isUp ? "Today's Gain" : "Today's Loss"}
              </div>
            </div>

            {/* Prediction Badge */}
            {predicted && (
              <div style={{ background:"#1a1040", border:"1px solid #a855f755",
                            borderRadius:"10px", padding:"12px 18px" }}>
                <div style={{ fontSize:"11px", color:"#a855f7",
                              fontWeight:600, marginBottom:"4px" }}>
                  🤖 AI Predicted Next-Day Price
                </div>
                <div style={{ fontSize:"24px", fontWeight:700, color:"#a855f7" }}>
                  ${predicted.predicted_price}
                </div>
                <div style={{ fontSize:"12px", marginTop:"2px",
                              color: predicted.change > 0 ? "#10b981" : "#ef4444" }}>
                  {predicted.signal}&nbsp;&nbsp;
                  {predicted.change > 0 ? "+" : ""}{predicted.change}
                  &nbsp;({predicted.change_pct}%)
                </div>
                {predicted.confidence && (
                  <div style={{ fontSize:"11px", color:"#8892a4", marginTop:"2px" }}>
                    Confidence: {predicted.confidence}
                  </div>
                )}
              </div>
            )}

            <button
              style={{
                ...s.btn("linear-gradient(135deg,#0f766e,#14b8a6)"),
                border:"1px solid #14b8a655",
                opacity: rows.length ? 1 : 0.5,
                cursor: rows.length ? "pointer" : "not-allowed",
              }}
              onClick={downloadHistoricalData}
              disabled={!rows.length}
            >
              ⬇️ Download CSV
            </button>

            <button
              style={{
                ...s.btn("linear-gradient(135deg,#7c3aed,#a855f7)"),
                marginLeft:"auto",
                border:"1px solid #a855f755",
                opacity: predicting ? 0.6 : 1,
                cursor:  predicting ? "not-allowed" : "pointer",
              }}
              onClick={runPrediction}
              disabled={predicting}
            >
              {predicting ? "⏳ Predicting…" : "🤖 Predict Next-Day Price"}
            </button>
          </div>

          {/* Stats Grid */}
          <div style={{ display:"grid",
                        gridTemplateColumns:"repeat(auto-fill,minmax(130px,1fr))",
                        gap:"8px", marginBottom:"16px" }}>
            {stats.map((st) => (
              <div key={st.label} style={s.statBox}>
                <div style={{ fontSize:"11px", color:"#8892a4" }}>{st.label}</div>
                <div style={{ fontSize:"15px", fontWeight:700 }}>{st.value}</div>
              </div>
            ))}
          </div>

          {/* Chart Panel */}
          <div style={s.card}>
            {/* Tabs + Overlays */}
            <div style={{ display:"flex", gap:"6px", flexWrap:"wrap",
                          alignItems:"center", marginBottom:"14px" }}>
              {tabs.map((t) => (
                <button key={t.id} style={s.tab(activeTab === t.id)}
                        onClick={() => setActiveTab(t.id)}>
                  {t.label}
                </button>
              ))}

              {activeTab === "price" && (
                <div style={{ marginLeft:"auto", display:"flex",
                              gap:"8px", flexWrap:"wrap" }}>
                  {[
                    ["Bollinger Bands", showBoll,  setShowBoll ],
                    ["SMA 30",          showSMA30, setShowSMA30],
                    ["SMA 90",          showSMA90, setShowSMA90],
                  ].map(([label, val, setter]) => (
                    <button key={label} onClick={() => setter(!val)}
                      style={{ background: val ? "#1e2d45" : "transparent",
                               border:"1px solid #1e2d45", borderRadius:"6px",
                               padding:"4px 10px",
                               color: val ? "#e2e8f0" : "#8892a4",
                               fontSize:"11px", cursor:"pointer" }}>
                      {label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Legend */}
            {activeTab === "price" && (
              <div style={{ display:"flex", gap:"14px",
                            flexWrap:"wrap", marginBottom:"10px" }}>
                <span style={{ fontSize:"11px", color:"#3b82f6" }}>● Closing Price</span>
                {showSMA30 && <span style={{ fontSize:"11px", color:"#f59e0b" }}>● SMA 30</span>}
                {showSMA90 && <span style={{ fontSize:"11px", color:"#10b981" }}>● SMA 90</span>}
                {showBoll  && <span style={{ fontSize:"11px", color:"#6366f1" }}>● Bollinger Bands</span>}
                {predicted && <span style={{ fontSize:"11px", color:"#a855f7" }}>◉ AI Prediction</span>}
              </div>
            )}

            {/* Charts */}
            {activeTab === "price"  && (
              <LineChart data={rows}
                showBollinger={showBoll}
                showSMA30={showSMA30}
                showSMA90={showSMA90}
                predictedPrice={predicted?.predicted_price} />
            )}
            {activeTab === "volume" && <VolumeChart data={rows} />}
            {activeTab === "rsi"    && <RSIChart    data={rows} />}
            {activeTab === "macd"   && <MACDChart   data={rows} />}
          </div>

          {/* Stock Data Table */}
          <div style={{ ...s.card, marginTop:"16px" }}>
            <div style={{ display:"flex", justifyContent:"space-between",
                          alignItems:"center", marginBottom:"14px" }}>
              <h3 style={{ margin:0, fontSize:"15px", fontWeight:700, color:"#e2e8f0" }}>
                📋 Historical Stock Data — Last 1 Year
              </h3>
              <span style={{ fontSize:"11px", color:"#8892a4" }}>
                {rows.length} trading days
              </span>
            </div>
            <div style={{ overflowX:"auto", maxHeight:"340px", overflowY:"auto" }}>
              <table style={{ width:"100%", borderCollapse:"collapse", fontSize:"12px" }}>
                <thead>
                  <tr style={{ position:"sticky", top:0, background:"#0a0e1a", zIndex:1 }}>
                    {["Date","Open","High","Low","Close","Volume","Change"].map(h => (
                      <th key={h} style={{ padding:"10px 12px", textAlign:"right",
                                           color:"#8892a4", fontWeight:600,
                                           borderBottom:"1px solid #1e2d45",
                                           whiteSpace:"nowrap",
                                           textAlign: h==="Date" ? "left" : "right" }}>
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {reversedRows.map((row, i) => {
                    const prev = reversedRows[i + 1];
                    const chg  = prev ? row.close - prev.close : 0;
                    const isUp = chg >= 0;
                    return (
                      <tr key={row.date}
                        style={{ borderBottom:"1px solid #1e2d4530",
                                 background: i % 2 === 0 ? "transparent" : "#ffffff04" }}>
                        <td style={{ padding:"8px 12px", color:"#8892a4", whiteSpace:"nowrap" }}>
                          {row.date}
                        </td>
                        <td style={{ padding:"8px 12px", textAlign:"right", color:"#e2e8f0" }}>
                          ${row.open.toFixed(2)}
                        </td>
                        <td style={{ padding:"8px 12px", textAlign:"right", color:"#10b981" }}>
                          ${row.high.toFixed(2)}
                        </td>
                        <td style={{ padding:"8px 12px", textAlign:"right", color:"#ef4444" }}>
                          ${row.low.toFixed(2)}
                        </td>
                        <td style={{ padding:"8px 12px", textAlign:"right",
                                     fontWeight:600, color:"#e2e8f0" }}>
                          ${row.close.toFixed(2)}
                        </td>
                        <td style={{ padding:"8px 12px", textAlign:"right", color:"#8892a4" }}>
                          {(row.volume / 1e6).toFixed(2)}M
                        </td>
                        <td style={{ padding:"8px 12px", textAlign:"right",
                                     fontWeight:600,
                                     color: isUp ? "#10b981" : "#ef4444" }}>
                          {isUp ? "▲" : "▼"} {Math.abs(chg).toFixed(2)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Prediction Comparison Chart */}
          {predicted && (
            <div style={{ ...s.card, marginTop:"16px" }}>
              <div style={{ display:"flex", justifyContent:"space-between",
                            alignItems:"center", marginBottom:"12px" }}>
                <h3 style={{ margin:0, fontSize:"15px", fontWeight:700, color:"#e2e8f0" }}>
                  📉 Original Price vs Prediction
                </h3>
                <span style={{ fontSize:"11px", color:"#8892a4" }}>
                  Comparison of actual close and generated next-day price
                </span>
              </div>
              <PredictionCompareChart data={rows} predictedPrice={predicted.predicted_price} />
            </div>
          )}

          {/* Footer */}
          <div style={{ background:"#0d1117", border:"1px solid #1e2d45",
                        borderRadius:"10px", padding:"14px", marginTop:"14px",
                        fontSize:"12px", color:"#8892a4", lineHeight:"1.8" }}>
            <strong style={{ color:"#3b82f6" }}>⚙️ Architecture:</strong>&nbsp;
            React (Vercel) &rarr;&nbsp;
            <code style={{ color:"#a855f7" }}>REST API</code> &rarr;&nbsp;
            FastAPI (Render) &rarr;&nbsp;
            <code style={{ color:"#f59e0b" }}>yfinance</code> &nbsp;+&nbsp;
            <code style={{ color:"#10b981" }}>Ensemble Prediction Model</code>
          </div>
        </>
      )}
    </div>
  );
}
