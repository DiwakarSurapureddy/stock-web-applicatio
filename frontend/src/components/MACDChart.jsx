// MACDChart.jsx
// MACD = EMA(12) - EMA(26)
// Signal Line = EMA(9) of MACD
// Histogram = MACD - Signal  →  green bars: bullish momentum | red bars: bearish momentum
// Features: Interactive Cursor Hover, Crosshairs, Details Tooltip

import React, { useState, useRef } from "react";

function calcEMA(values, period) {
  const k = 2 / (period + 1);
  const ema = [values[0]];
  for (let i = 1; i < values.length; i++) {
    ema.push(values[i] * k + ema[i - 1] * (1 - k));
  }
  return ema;
}

export function computeMACD(closes) {
  const ema12   = calcEMA(closes, 12);
  const ema26   = calcEMA(closes, 26);
  const macd    = ema12.map((v, i) => +(v - ema26[i]).toFixed(4));
  const signal  = calcEMA(macd, 9).map((v) => +v.toFixed(4));
  const hist    = macd.map((v, i) => +(v - signal[i]).toFixed(4));
  return { macd, signal, hist };
}

const MACDChart = ({ data = [], width = 800, height = 160 }) => {
  const containerRef = useRef(null);
  const svgRef = useRef(null);
  const [hoverIndex, setHoverIndex] = useState(null);

  if (!data.length) return null;

  const closes = data.map((d) => d.close);
  const { macd, signal, hist } = computeMACD(closes);

  const pad = { top: 18, right: 40, bottom: 38, left: 65 };
  const W = width - pad.left - pad.right;
  const H = height - pad.top - pad.bottom;

  const allVals = [...macd, ...signal].filter(Boolean);
  const rawMin  = Math.min(...allVals);
  const rawMax  = Math.max(...allVals);
  const margin  = (rawMax - rawMin) * 0.15 || 1;
  const minV    = rawMin - margin;
  const maxV    = rawMax + margin;

  const xScale  = (i) => pad.left + (i / (macd.length - 1)) * W;
  const yScale  = (v) => pad.top + H - ((v - minV) / (maxV - minV)) * H;
  const zeroY   = yScale(0);
  const barW    = Math.max(1.5, W / hist.length - 0.8);

  const buildPath = (vals) => {
    let d = "";
    vals.forEach((v, i) => {
      if (v === null || v === undefined) return;
      d += (d === "" ? "M" : "L") +
           `${xScale(i).toFixed(1)},${yScale(v).toFixed(1)} `;
    });
    return d.trim();
  };

  const xTicks = [0, Math.floor(macd.length / 4), Math.floor(macd.length / 2),
                  Math.floor((3 * macd.length) / 4), macd.length - 1];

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
    const index = Math.round(ratio * (macd.length - 1));
    const clampedIndex = Math.max(0, Math.min(macd.length - 1, index));
    setHoverIndex(clampedIndex);
  };

  const handlePointerLeave = () => {
    setHoverIndex(null);
  };

  const hoveredPoint = hoverIndex !== null ? data[hoverIndex] : null;
  const hoverX = hoverIndex !== null ? xScale(hoverIndex) : 0;
  const hoveredMacd = hoverIndex !== null ? macd[hoverIndex] : null;
  const hoveredSig  = hoverIndex !== null ? signal[hoverIndex] : null;
  const hoveredHist = hoverIndex !== null ? hist[hoverIndex] : null;
  const isRightHalf = hoverIndex !== null && hoverIndex > macd.length / 2;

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
        {/* Zero baseline */}
        <line x1={pad.left} x2={pad.left + W} y1={zeroY} y2={zeroY}
              stroke="#ffffff25" strokeWidth="1" />

        {/* Histogram bars */}
        {hist.map((v, i) => {
          const barH = Math.abs(yScale(v) - zeroY);
          const y    = v >= 0 ? yScale(v) : zeroY;
          return (
            <rect key={i}
              x={pad.left + (i / hist.length) * W}
              y={y}
              width={barW}
              height={Math.max(1, barH)}
              fill={v >= 0 ? "#10b98155" : "#ef444455"}
            />
          );
        })}

        {/* MACD Line (blue) */}
        <path d={buildPath(macd)} fill="none" stroke="#3b82f6" strokeWidth="1.8" />

        {/* Signal Line (orange, dashed) */}
        <path d={buildPath(signal)} fill="none"
              stroke="#f59e0b" strokeWidth="1.6" strokeDasharray="5,3" />

        {/* Hover Crosshairs & Points */}
        {hoverIndex !== null && (
          <g style={{ pointerEvents: "none" }}>
            <line
              x1={hoverX}
              x2={hoverX}
              y1={pad.top}
              y2={pad.top + H}
              stroke="#60a5fa"
              strokeWidth="1.2"
              strokeDasharray="3 3"
              opacity="0.8"
            />
            {hoveredMacd !== null && (
              <circle cx={hoverX} cy={yScale(hoveredMacd)} r="4" fill="#3b82f6" stroke="#fff" strokeWidth="1.5" />
            )}
            {hoveredSig !== null && (
              <circle cx={hoverX} cy={yScale(hoveredSig)} r="4" fill="#f59e0b" stroke="#fff" strokeWidth="1.5" />
            )}
          </g>
        )}

        {/* Y-axis labels */}
        {[minV, 0, maxV].map((v) => (
          <text key={v} x={pad.left - 6} y={yScale(v) + 4}
                fill="#8892a4" fontSize="10" textAnchor="end">
            {v.toFixed(2)}
          </text>
        ))}

        {/* X-axis labels */}
        {xTicks.map((i) => (
          <text key={i} x={xScale(i)} y={pad.top + H + 18}
                fill="#8892a4" fontSize="10" textAnchor="middle">
            {data[i]?.date?.slice(5)}
          </text>
        ))}

        {/* Legend */}
        <circle cx={pad.left + W - 120} cy={pad.top + 8} r="4" fill="#3b82f6" />
        <text x={pad.left + W - 112} y={pad.top + 12} fill="#3b82f6" fontSize="9">MACD Line</text>
        <line x1={pad.left + W - 60} y1={pad.top + 8} x2={pad.left + W - 45} y2={pad.top + 8}
              stroke="#f59e0b" strokeWidth="1.5" strokeDasharray="4,2" />
        <text x={pad.left + W - 42} y={pad.top + 12} fill="#f59e0b" fontSize="9">Signal</text>

        {/* Chart Title */}
        <text x={pad.left + W / 2} y={height - 4} fill="#8892a4"
              fontSize="11" textAnchor="middle">
          MACD Chart — Blue: MACD | Orange: Signal | Bars: Momentum • Hover to inspect values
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
            border: "1px solid rgba(59, 130, 246, 0.35)",
            boxShadow: "0 10px 25px -5px rgba(0, 0, 0, 0.6)",
            borderRadius: "8px",
            padding: "8px 12px",
            minWidth: "170px",
            fontSize: "12px",
            color: "#e2e8f0",
          }}
        >
          <div style={{ fontWeight: 700, color: "#93c5fd", marginBottom: "4px" }}>
            📅 {hoveredPoint.date}
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "2px" }}>
            <span style={{ color: "#3b82f6" }}>MACD:</span>
            <strong>{hoveredMacd !== null ? hoveredMacd : "N/A"}</strong>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "2px" }}>
            <span style={{ color: "#f59e0b" }}>Signal:</span>
            <strong>{hoveredSig !== null ? hoveredSig : "N/A"}</strong>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: "11px" }}>
            <span style={{ color: "#8892a4" }}>Histogram:</span>
            <strong style={{ color: hoveredHist >= 0 ? "#10b981" : "#ef4444" }}>
              {hoveredHist !== null ? `${hoveredHist >= 0 ? "+" : ""}${hoveredHist}` : "N/A"}
            </strong>
          </div>
        </div>
      )}
    </div>
  );
};

export default MACDChart;