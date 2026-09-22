// LineChart.jsx
// Displays: Closing Price Line, SMA 30, SMA 90, Bollinger Bands, AI Predicted Price
// Features: Interactive Crosshair Cursor, Dynamic Date & Price Tooltip, Glow Points

import React, { useState, useRef } from "react";

// ── Indicator Helpers ────────────────────────────────────────────────────────

export function computeSMA(closes, period) {
  return closes.map((_, i) => {
    if (i < period - 1) return null;
    const slice = closes.slice(i - period + 1, i + 1);
    return +(slice.reduce((a, b) => a + b, 0) / period).toFixed(2);
  });
}

export function computeBollinger(closes, period = 20) {
  return closes.map((_, i) => {
    if (i < period - 1) return { upper: null, mid: null, lower: null };
    const slice = closes.slice(i - period + 1, i + 1);
    const avg = slice.reduce((a, b) => a + b, 0) / period;
    const std = Math.sqrt(slice.reduce((a, b) => a + (b - avg) ** 2, 0) / period);
    return {
      upper: +(avg + 2 * std).toFixed(2),
      mid:   +avg.toFixed(2),
      lower: +(avg - 2 * std).toFixed(2),
    };
  });
}

// ── Component ────────────────────────────────────────────────────────────────

const LineChart = ({
  data = [],
  showBollinger = false,
  showSMA30 = true,
  showSMA90 = true,
  predictedPrice = null,
  width = 800,
  height = 280,
}) => {
  const containerRef = useRef(null);
  const svgRef = useRef(null);
  const [hoverIndex, setHoverIndex] = useState(null);

  if (!data.length) return null;

  const pad = { top: 25, right: 40, bottom: 45, left: 65 };
  const W = width - pad.left - pad.right;
  const H = height - pad.top - pad.bottom;

  const closes = data.map((d) => d.close);
  const boll   = showBollinger ? computeBollinger(closes) : null;
  const sma30  = showSMA30    ? computeSMA(closes, 30)   : null;
  const sma90  = showSMA90    ? computeSMA(closes, 90)   : null;

  // Value range
  const allVals = [...closes];
  if (boll) boll.forEach((b) => b.upper && allVals.push(b.upper, b.lower));
  if (predictedPrice) allVals.push(+predictedPrice);
  const minV = Math.min(...allVals) * 0.985;
  const maxV = Math.max(...allVals) * 1.015;

  const xScale = (i) => pad.left + (i / Math.max(data.length - 1, 1)) * W;
  const yScale = (v) => pad.top + H - ((v - minV) / (maxV - minV)) * H;

  const buildPath = (vals) => {
    let d = "";
    vals.forEach((v, i) => {
      if (v === null || v === undefined) return;
      d += (d === "" ? "M" : "L") + `${xScale(i).toFixed(1)},${yScale(v).toFixed(1)} `;
    });
    return d.trim();
  };

  const xTicks = [
    0,
    Math.floor(data.length / 4),
    Math.floor(data.length / 2),
    Math.floor((3 * data.length) / 4),
    data.length - 1,
  ];
  const yTickCount = 5;

  // Mouse / Touch interaction handler
  const handlePointerMove = (e) => {
    if (!svgRef.current || !data.length) return;
    const rect = svgRef.current.getBoundingClientRect();
    const clientX = e.clientX || (e.touches && e.touches[0]?.clientX);
    if (!clientX) return;

    const mouseX = clientX - rect.left;
    const svgX = (mouseX / rect.width) * width;

    // Check bounds
    if (svgX < pad.left - 15 || svgX > pad.left + W + 15) {
      setHoverIndex(null);
      return;
    }

    const clampedX = Math.max(pad.left, Math.min(pad.left + W, svgX));
    const ratio = (clampedX - pad.left) / W;
    const index = Math.round(ratio * (data.length - 1));
    const clampedIndex = Math.max(0, Math.min(data.length - 1, index));
    setHoverIndex(clampedIndex);
  };

  const handlePointerLeave = () => {
    setHoverIndex(null);
  };

  // Hover data calculations
  const hoveredPoint = hoverIndex !== null ? data[hoverIndex] : null;
  const prevPoint    = hoverIndex !== null && hoverIndex > 0 ? data[hoverIndex - 1] : null;
  const hoverDayChg  = hoveredPoint && prevPoint ? (hoveredPoint.close - prevPoint.close).toFixed(2) : null;
  const hoverDayPct  = hoveredPoint && prevPoint ? (((hoveredPoint.close - prevPoint.close) / prevPoint.close) * 100).toFixed(2) : null;
  const isHoverUp    = hoverDayChg !== null ? +hoverDayChg >= 0 : true;

  const hoverX = hoverIndex !== null ? xScale(hoverIndex) : 0;
  const hoverY = hoveredPoint ? yScale(hoveredPoint.close) : 0;

  // Tooltip horizontal alignment (flip if cursor on right half)
  const isRightHalf = hoverIndex !== null && hoverIndex > data.length / 2;

  return (
    <div
      ref={containerRef}
      style={{ position: "relative", width: "100%", userSelect: "none" }}
      onMouseLeave={handlePointerLeave}
    >
      <svg
        ref={svgRef}
        width="100%"
        viewBox={`0 0 ${width} ${height}`}
        style={{ overflow: "visible", display: "block", cursor: "crosshair" }}
        onMouseMove={handlePointerMove}
        onTouchMove={handlePointerMove}
        onTouchStart={handlePointerMove}
        onTouchEnd={handlePointerLeave}
      >
        <defs>
          <linearGradient id="priceGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%"   stopColor="#3b82f6" stopOpacity="0.38" />
            <stop offset="100%" stopColor="#3b82f6" stopOpacity="0.0"  />
          </linearGradient>

          {/* Glow filter for active cursor dots */}
          <filter id="blueGlow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="3" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Y-axis grid lines & labels */}
        {Array.from({ length: yTickCount }, (_, i) => {
          const v = minV + ((maxV - minV) * i) / (yTickCount - 1);
          const y = yScale(v);
          return (
            <g key={i}>
              <line
                x1={pad.left}
                x2={pad.left + W}
                y1={y}
                y2={y}
                stroke="#ffffff0a"
                strokeWidth="1"
              />
              <text
                x={pad.left - 8}
                y={y + 4}
                fill="#8892a4"
                fontSize="10"
                fontFamily="Inter, sans-serif"
                textAnchor="end"
              >
                ${v.toFixed(0)}
              </text>
            </g>
          );
        })}

        {/* X-axis labels */}
        {xTicks.map((i) => (
          <g key={i}>
            <line
              x1={xScale(i)}
              x2={xScale(i)}
              y1={pad.top}
              y2={pad.top + H}
              stroke="#ffffff0a"
              strokeWidth="1"
            />
            <text
              x={xScale(i)}
              y={pad.top + H + 18}
              fill="#8892a4"
              fontSize="10"
              fontFamily="Inter, sans-serif"
              textAnchor="middle"
            >
              {data[i]?.date?.slice(5)}
            </text>
          </g>
        ))}

        {/* Bollinger Bands */}
        {boll && (() => {
          const areaPath =
            boll.reduce((d, b, i) =>
              b.upper ? d + `${!d || !boll[i - 1]?.upper ? "M" : "L"}${xScale(i).toFixed(1)},${yScale(b.upper).toFixed(1)} ` : d, "")
            + boll.reduceRight((d, b, i) =>
              b.lower ? d + `L${xScale(i).toFixed(1)},${yScale(b.lower).toFixed(1)} ` : d, "")
            + "Z";
          return (
            <>
              <path d={areaPath} fill="#6366f115" />
              <path d={buildPath(boll.map((b) => b.upper))} fill="none"
                    stroke="#818cf870" strokeWidth="1" strokeDasharray="4,3" />
              <path d={buildPath(boll.map((b) => b.lower))} fill="none"
                    stroke="#818cf870" strokeWidth="1" strokeDasharray="4,3" />
              <path d={buildPath(boll.map((b) => b.mid))} fill="none"
                    stroke="#818cf895" strokeWidth="1" />
            </>
          );
        })()}

        {/* SMA Lines */}
        {sma30 && (
          <path d={buildPath(sma30)} fill="none" stroke="#f59e0b" strokeWidth="1.6" />
        )}
        {sma90 && (
          <path d={buildPath(sma90)} fill="none" stroke="#10b981" strokeWidth="1.6" />
        )}

        {/* Price Area Fill */}
        <path
          d={buildPath(closes)
            + ` L${xScale(data.length - 1)},${yScale(minV)} L${pad.left},${yScale(minV)} Z`}
          fill="url(#priceGrad)"
        />

        {/* Main Price Line */}
        <path d={buildPath(closes)} fill="none" stroke="#3b82f6" strokeWidth="2.2" strokeLinejoin="round" />

        {/* AI Predicted Price Comparison Line */}
        {predictedPrice && (() => {
          const lastX = xScale(data.length - 1);
          const lastY = yScale(closes[closes.length - 1]);
          const predX = Math.min(width - pad.right - 10, lastX + 28);
          const predY = yScale(+predictedPrice);
          const predictionPath = `M${lastX.toFixed(1)},${lastY.toFixed(1)} L${predX.toFixed(1)},${predY.toFixed(1)}`;
          return (
            <g>
              <path d={predictionPath} fill="none" stroke="#a855f7" strokeWidth="2.2" strokeDasharray="6,4" />
              <circle cx={predX} cy={predY} r="5.5" fill="#a855f7" stroke="#fff" strokeWidth="1.5" />
              <text x={predX + 8} y={predY + 4} fill="#c084fc" fontSize="11" fontWeight="700">
                Predict ${predictedPrice}
              </text>
            </g>
          );
        })()}

        {/* ── Active Cursor Hover Elements ─────────────────────────────── */}
        {hoverIndex !== null && hoveredPoint && (
          <g style={{ pointerEvents: "none" }}>
            {/* Vertical Crosshair Line */}
            <line
              x1={hoverX}
              x2={hoverX}
              y1={pad.top}
              y2={pad.top + H}
              stroke="#60a5fa"
              strokeWidth="1.2"
              strokeDasharray="4 3"
              opacity="0.85"
            />

            {/* Horizontal Crosshair Line */}
            <line
              x1={pad.left}
              x2={pad.left + W}
              y1={hoverY}
              y2={hoverY}
              stroke="#60a5fa"
              strokeWidth="1"
              strokeDasharray="3 3"
              opacity="0.45"
            />

            {/* Bollinger Hover Points */}
            {boll && boll[hoverIndex]?.upper && (
              <>
                <circle cx={hoverX} cy={yScale(boll[hoverIndex].upper)} r="3" fill="#818cf8" stroke="#fff" strokeWidth="1" />
                <circle cx={hoverX} cy={yScale(boll[hoverIndex].lower)} r="3" fill="#818cf8" stroke="#fff" strokeWidth="1" />
              </>
            )}

            {/* SMA 30 Hover Point */}
            {sma30 && sma30[hoverIndex] && (
              <circle
                cx={hoverX}
                cy={yScale(sma30[hoverIndex])}
                r="4"
                fill="#f59e0b"
                stroke="#ffffff"
                strokeWidth="1.5"
              />
            )}

            {/* SMA 90 Hover Point */}
            {sma90 && sma90[hoverIndex] && (
              <circle
                cx={hoverX}
                cy={yScale(sma90[hoverIndex])}
                r="4"
                fill="#10b981"
                stroke="#ffffff"
                strokeWidth="1.5"
              />
            )}

            {/* Close Price Focus Dot with Pulse Halo */}
            <circle
              cx={hoverX}
              cy={hoverY}
              r="10"
              fill="#3b82f6"
              opacity="0.25"
            />
            <circle
              cx={hoverX}
              cy={hoverY}
              r="5"
              fill="#3b82f6"
              stroke="#ffffff"
              strokeWidth="2"
              filter="url(#blueGlow)"
            />

            {/* X-axis Date Badge */}
            <rect
              x={hoverX - 36}
              y={pad.top + H + 4}
              width="72"
              height="20"
              rx="4"
              fill="#1e293b"
              stroke="#3b82f6"
              strokeWidth="1"
            />
            <text
              x={hoverX}
              y={pad.top + H + 18}
              fill="#ffffff"
              fontSize="10"
              fontWeight="700"
              textAnchor="middle"
            >
              {hoveredPoint.date}
            </text>

            {/* Y-axis Price Badge */}
            <rect
              x={pad.left - 62}
              y={hoverY - 10}
              width="58"
              height="20"
              rx="4"
              fill="#1e293b"
              stroke="#3b82f6"
              strokeWidth="1"
            />
            <text
              x={pad.left - 33}
              y={hoverY + 4}
              fill="#ffffff"
              fontSize="10"
              fontWeight="700"
              textAnchor="middle"
            >
              ${hoveredPoint.close.toFixed(2)}
            </text>
          </g>
        )}

        {/* Chart Title */}
        <text
          x={pad.left + W / 2}
          y={height - 6}
          fill="#8892a4"
          fontSize="11"
          fontWeight="500"
          textAnchor="middle"
        >
          Closing Price (USD) — Last {data.length} Trading Days • Hover over chart to inspect dates &amp; prices
        </text>
      </svg>

      {/* ── Rich Glassmorphism Floating Tooltip Card ───────────────── */}
      {hoverIndex !== null && hoveredPoint && (
        <div
          style={{
            position: "absolute",
            top: "12px",
            ...(isRightHalf
              ? { right: `${100 - (hoverX / width) * 100 + 3}%` }
              : { left: `${(hoverX / width) * 100 + 3}%` }),
            pointerEvents: "none",
            zIndex: 10,
            background: "rgba(15, 23, 42, 0.94)",
            backdropFilter: "blur(12px)",
            border: "1px solid rgba(59, 130, 246, 0.35)",
            boxShadow: "0 10px 25px -5px rgba(0, 0, 0, 0.6), 0 0 15px rgba(59, 130, 246, 0.2)",
            borderRadius: "10px",
            padding: "10px 14px",
            minWidth: "190px",
            fontSize: "12px",
            color: "#e2e8f0",
            animation: "fadeIn 0.15s ease-out",
          }}
        >
          {/* Tooltip Header: Date + Day Change */}
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              borderBottom: "1px solid rgba(255, 255, 255, 0.1)",
              paddingBottom: "6px",
              marginBottom: "8px",
            }}
          >
            <span style={{ fontWeight: 700, color: "#93c5fd", fontSize: "11px" }}>
              📅 {hoveredPoint.date}
            </span>
            {hoverDayChg !== null && (
              <span
                style={{
                  fontSize: "11px",
                  fontWeight: 700,
                  color: isHoverUp ? "#10b981" : "#ef4444",
                }}
              >
                {isHoverUp ? "▲ +" : "▼ "}{hoverDayChg} ({hoverDayPct}%)
              </span>
            )}
          </div>

          {/* Close Price */}
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: "6px",
            }}
          >
            <span style={{ color: "#8892a4" }}>Close Price:</span>
            <span style={{ fontWeight: 800, fontSize: "14px", color: "#3b82f6" }}>
              ${hoveredPoint.close.toFixed(2)}
            </span>
          </div>

          {/* OHLC Mini Grid */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: "4px 10px",
              fontSize: "11px",
              paddingTop: "4px",
              borderTop: "1px solid rgba(255, 255, 255, 0.06)",
              marginBottom: "6px",
            }}
          >
            <div>
              <span style={{ color: "#64748b" }}>Open: </span>
              <span style={{ fontWeight: 600 }}>${hoveredPoint.open?.toFixed(2)}</span>
            </div>
            <div>
              <span style={{ color: "#64748b" }}>High: </span>
              <span style={{ fontWeight: 600, color: "#10b981" }}>${hoveredPoint.high?.toFixed(2)}</span>
            </div>
            <div>
              <span style={{ color: "#64748b" }}>Low: </span>
              <span style={{ fontWeight: 600, color: "#ef4444" }}>${hoveredPoint.low?.toFixed(2)}</span>
            </div>
            <div>
              <span style={{ color: "#64748b" }}>Vol: </span>
              <span style={{ fontWeight: 600 }}>
                {hoveredPoint.volume ? `${(hoveredPoint.volume / 1e6).toFixed(2)}M` : "-"}
              </span>
            </div>
          </div>

          {/* Indicators Info */}
          {(showSMA30 || showSMA90 || showBollinger) && (
            <div
              style={{
                fontSize: "11px",
                borderTop: "1px solid rgba(255, 255, 255, 0.06)",
                paddingTop: "6px",
                display: "flex",
                flexDirection: "column",
                gap: "2px",
              }}
            >
              {showSMA30 && sma30 && sma30[hoverIndex] && (
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span style={{ color: "#f59e0b" }}>SMA 30:</span>
                  <span style={{ fontWeight: 600 }}>${sma30[hoverIndex]}</span>
                </div>
              )}
              {showSMA90 && sma90 && sma90[hoverIndex] && (
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span style={{ color: "#10b981" }}>SMA 90:</span>
                  <span style={{ fontWeight: 600 }}>${sma90[hoverIndex]}</span>
                </div>
              )}
              {showBollinger && boll && boll[hoverIndex]?.upper && (
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span style={{ color: "#818cf8" }}>Bollinger:</span>
                  <span style={{ fontWeight: 600 }}>
                    ${boll[hoverIndex].lower} - ${boll[hoverIndex].upper}
                  </span>
                </div>
              )}
            </div>
          )}

          {/* If at the latest point and prediction exists */}
          {hoverIndex === data.length - 1 && predictedPrice && (
            <div
              style={{
                marginTop: "6px",
                padding: "4px 6px",
                background: "rgba(168, 85, 247, 0.15)",
                border: "1px solid rgba(168, 85, 247, 0.4)",
                borderRadius: "5px",
                fontSize: "10.5px",
                color: "#d8b4fe",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <span>AI Next-Day Pred:</span>
              <strong style={{ color: "#f3e8ff", fontSize: "11px" }}>${predictedPrice}</strong>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default LineChart;