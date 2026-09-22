// RSIChart.jsx
// RSI (Relative Strength Index) — 14-period momentum oscillator with interactive hover tooltip.
// > 70  →  Overbought zone (potential sell signal)
// < 30  →  Oversold zone  (potential buy signal)
// = 50  →  Neutral midline

import React, { useState, useRef } from "react";

export function computeRSI(closes, period = 14) {
  const rsi = new Array(period).fill(null);
  for (let i = period; i < closes.length; i++) {
    let gains = 0, losses = 0;
    for (let j = i - period + 1; j <= i; j++) {
      const diff = closes[j] - closes[j - 1];
      if (diff > 0) gains += diff;
      else losses -= diff;
    }
    const rs = losses === 0 ? Infinity : gains / losses;
    rsi.push(+(100 - 100 / (1 + rs)).toFixed(2));
  }
  return rsi;
}

const RSIChart = ({ data = [], width = 800, height = 150 }) => {
  const containerRef = useRef(null);
  const svgRef = useRef(null);
  const [hoverIndex, setHoverIndex] = useState(null);

  if (!data.length) return null;

  const closes = data.map((d) => d.close);
  const rsi    = computeRSI(closes);

  const pad = { top: 16, right: 40, bottom: 38, left: 65 };
  const W = width - pad.left - pad.right;
  const H = height - pad.top - pad.bottom;

  const xScale = (i) => pad.left + (i / (rsi.length - 1)) * W;
  const yScale = (v) => pad.top + H - (v / 100) * H;

  let pathD = "";
  rsi.forEach((v, i) => {
    if (v === null) return;
    pathD += (pathD === "" ? "M" : "L") +
             `${xScale(i).toFixed(1)},${yScale(v).toFixed(1)} `;
  });

  const y70 = yScale(70);
  const y50 = yScale(50);
  const y30 = yScale(30);

  const xTicks = [0, Math.floor(rsi.length / 4), Math.floor(rsi.length / 2),
                  Math.floor((3 * rsi.length) / 4), rsi.length - 1];

  const lastRSI = rsi.filter(Boolean).pop();
  const rsiColor = lastRSI > 70 ? "#ef4444" : lastRSI < 30 ? "#10b981" : "#f59e0b";

  const handlePointerMove = (e) => {
    if (!svgRef.current || !data.length) return;
    const rect = svgRef.current.getBoundingClientRect();
    const clientX = e.clientX || (e.touches && e.touches[0]?.clientX);
    if (!clientX) return;

    const mouseX = clientX - rect.left;
    const svgX = (mouseX / rect.width) * width;

    if (svgX < pad.left - 10 || svgX > pad.left + W + 10) {
      setHoverIndex(null);
      return;
    }

    const clampedX = Math.max(pad.left, Math.min(pad.left + W, svgX));
    const ratio = (clampedX - pad.left) / W;
    const index = Math.round(ratio * (rsi.length - 1));
    const clampedIndex = Math.max(0, Math.min(rsi.length - 1, index));
    setHoverIndex(clampedIndex);
  };

  const handlePointerLeave = () => {
    setHoverIndex(null);
  };

  const hoveredVal = hoverIndex !== null ? rsi[hoverIndex] : null;
  const hoveredPoint = hoverIndex !== null ? data[hoverIndex] : null;
  const hoverX = hoverIndex !== null ? xScale(hoverIndex) : 0;
  const hoverY = hoveredVal !== null ? yScale(hoveredVal) : 0;
  const isRightHalf = hoverIndex !== null && hoverIndex > rsi.length / 2;

  const getRSIStatus = (val) => {
    if (val === null) return "Calculating...";
    if (val >= 70) return "Overbought (Potential Reversal)";
    if (val <= 30) return "Oversold (Potential Buy)";
    return "Neutral Zone";
  };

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
        {/* Overbought / Oversold shaded zones */}
        <rect x={pad.left} y={pad.top} width={W} height={y70 - pad.top} fill="#ef444408" />
        <rect x={pad.left} y={y30} width={W} height={pad.top + H - y30} fill="#10b98108" />

        {/* Reference lines */}
        <line x1={pad.left} x2={pad.left + W} y1={y70} y2={y70}
              stroke="#ef444450" strokeWidth="1" strokeDasharray="4,3" />
        <line x1={pad.left} x2={pad.left + W} y1={y50} y2={y50}
              stroke="#ffffff18" strokeWidth="1" />
        <line x1={pad.left} x2={pad.left + W} y1={y30} y2={y30}
              stroke="#10b98150" strokeWidth="1" strokeDasharray="4,3" />

        {/* Y-axis labels */}
        {[100, 70, 50, 30, 0].map((v) => (
          <text key={v} x={pad.left - 6} y={yScale(v) + 4}
                fill={v === 70 ? "#ef4444" : v === 30 ? "#10b981" : "#8892a4"}
                fontSize="10" textAnchor="end">{v}</text>
        ))}

        {/* Zone labels */}
        <text x={pad.left + 6} y={y70 - 4} fill="#ef444488" fontSize="9">Overbought (70)</text>
        <text x={pad.left + 6} y={y30 + 12} fill="#10b98188" fontSize="9">Oversold (30)</text>

        {/* RSI Line */}
        <path d={pathD} fill="none" stroke={rsiColor} strokeWidth="1.8" />

        {/* X-axis labels */}
        {xTicks.map((i) => (
          <text key={i} x={xScale(i)} y={pad.top + H + 18}
                fill="#8892a4" fontSize="10" textAnchor="middle">
            {data[i]?.date?.slice(5)}
          </text>
        ))}

        {/* Hover Crosshair & Dot */}
        {hoverIndex !== null && (
          <g style={{ pointerEvents: "none" }}>
            <line
              x1={hoverX}
              x2={hoverX}
              y1={pad.top}
              y2={pad.top + H}
              stroke="#f59e0b"
              strokeWidth="1.2"
              strokeDasharray="3 3"
              opacity="0.8"
            />
            {hoveredVal !== null && (
              <>
                <circle cx={hoverX} cy={hoverY} r="9" fill="#f59e0b" opacity="0.25" />
                <circle cx={hoverX} cy={hoverY} r="4.5" fill="#f59e0b" stroke="#ffffff" strokeWidth="2" />
              </>
            )}
          </g>
        )}

        {/* Current RSI value badge */}
        {lastRSI && (
          <>
            <rect x={pad.left + W - 56} y={pad.top} width={56} height={20}
                  rx="4" fill={rsiColor + "22"} stroke={rsiColor + "55"} strokeWidth="1" />
            <text x={pad.left + W - 28} y={pad.top + 14}
                  fill={rsiColor} fontSize="11" fontWeight="700" textAnchor="middle">
              RSI {lastRSI}
            </text>
          </>
        )}

        {/* Chart Title */}
        <text x={pad.left + W / 2} y={height - 4} fill="#8892a4"
              fontSize="11" textAnchor="middle">
          RSI (14-Period) — Above 70: Overbought | Below 30: Oversold • Hover to inspect RSI momentum
        </text>
      </svg>

      {/* Floating Tooltip */}
      {hoverIndex !== null && hoveredPoint && (
        <div
          style={{
            position: "absolute",
            top: "8px",
            ...(isRightHalf
              ? { right: `${100 - (hoverX / width) * 100 + 3}%` }
              : { left: `${(hoverX / width) * 100 + 3}%` }),
            pointerEvents: "none",
            zIndex: 10,
            background: "rgba(15, 23, 42, 0.94)",
            backdropFilter: "blur(12px)",
            border: "1px solid rgba(245, 158, 11, 0.35)",
            boxShadow: "0 10px 25px -5px rgba(0, 0, 0, 0.6)",
            borderRadius: "8px",
            padding: "8px 12px",
            minWidth: "160px",
            fontSize: "12px",
            color: "#e2e8f0",
          }}
        >
          <div style={{ fontWeight: 700, color: "#fcd34d", marginBottom: "4px" }}>
            📅 {hoveredPoint.date}
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "3px" }}>
            <span style={{ color: "#8892a4" }}>RSI Value:</span>
            <strong style={{ color: "#fbbf24", fontSize: "13px" }}>
              {hoveredVal !== null ? hoveredVal : "N/A"}
            </strong>
          </div>
          <div style={{ fontSize: "11px", color: hoveredVal >= 70 ? "#ef4444" : hoveredVal <= 30 ? "#10b981" : "#94a3b8" }}>
            {getRSIStatus(hoveredVal)}
          </div>
        </div>
      )}
    </div>
  );
};

export default RSIChart;