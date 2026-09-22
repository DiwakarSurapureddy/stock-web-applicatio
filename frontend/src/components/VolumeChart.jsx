// VolumeChart.jsx
// Displays daily trading volume as bar chart with interactive hover cursor and details tooltip.
// Green bar  → Bullish day (close >= open)
// Red bar    → Bearish day (close <  open)

import React, { useState, useRef } from "react";

const VolumeChart = ({ data = [], width = 800, height = 140 }) => {
  const containerRef = useRef(null);
  const svgRef = useRef(null);
  const [hoverIndex, setHoverIndex] = useState(null);

  if (!data.length) return null;

  const pad = { top: 16, right: 40, bottom: 36, left: 65 };
  const W = width - pad.left - pad.right;
  const H = height - pad.top - pad.bottom;

  const maxVol = Math.max(...data.map((d) => d.volume));
  const barW   = Math.max(1.5, W / data.length - 0.8);

  const yLabel = (v) => {
    if (v >= 1e9) return `${(v / 1e9).toFixed(1)}B`;
    if (v >= 1e6) return `${(v / 1e6).toFixed(0)}M`;
    return `${(v / 1e3).toFixed(0)}K`;
  };

  const xTicks = [
    0,
    Math.floor(data.length / 4),
    Math.floor(data.length / 2),
    Math.floor((3 * data.length) / 4),
    data.length - 1,
  ];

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
    const index = Math.round(ratio * (data.length - 1));
    const clampedIndex = Math.max(0, Math.min(data.length - 1, index));
    setHoverIndex(clampedIndex);
  };

  const handlePointerLeave = () => {
    setHoverIndex(null);
  };

  const hoveredPoint = hoverIndex !== null ? data[hoverIndex] : null;
  const hoverX = hoverIndex !== null ? pad.left + (hoverIndex / data.length) * W + barW / 2 : 0;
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
        {/* Baseline */}
        <line
          x1={pad.left}
          x2={pad.left + W}
          y1={pad.top + H}
          y2={pad.top + H}
          stroke="#ffffff18"
          strokeWidth="1"
        />

        {/* Volume Bars */}
        {data.map((d, i) => {
          const bh   = Math.max(1, (d.volume / maxVol) * H);
          const x    = pad.left + (i / data.length) * W;
          const isUp = d.close >= d.open;
          const isSelected = hoverIndex === i;

          return (
            <rect
              key={i}
              x={x}
              y={pad.top + H - bh}
              width={barW}
              height={bh}
              fill={isUp ? (isSelected ? "#34d399" : "#10b98166") : (isSelected ? "#f87171" : "#ef444466")}
            />
          );
        })}

        {/* Hover Crosshair Line */}
        {hoverIndex !== null && (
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
        )}

        {/* Y-axis labels */}
        {[0, 0.5, 1].map((t) => {
          const v = maxVol * t;
          const y = pad.top + H - t * H;
          return (
            <text
              key={t}
              x={pad.left - 8}
              y={y + 4}
              fill="#8892a4"
              fontSize="10"
              fontFamily="Inter, sans-serif"
              textAnchor="end"
            >
              {yLabel(v)}
            </text>
          );
        })}

        {/* X-axis date labels */}
        {xTicks.map((i) => (
          <text
            key={i}
            x={pad.left + (i / data.length) * W + barW / 2}
            y={pad.top + H + 18}
            fill="#8892a4"
            fontSize="10"
            fontFamily="Inter, sans-serif"
            textAnchor="middle"
          >
            {data[i]?.date?.slice(5)}
          </text>
        ))}

        {/* Chart Title */}
        <text
          x={pad.left + W / 2}
          y={height - 4}
          fill="#8892a4"
          fontSize="11"
          textAnchor="middle"
        >
          Trading Volume — Green: Bullish Day | Red: Bearish Day • Hover to inspect volume details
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
            minWidth: "160px",
            fontSize: "12px",
            color: "#e2e8f0",
          }}
        >
          <div style={{ fontWeight: 700, color: "#93c5fd", marginBottom: "4px" }}>
            📅 {hoveredPoint.date}
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "3px" }}>
            <span style={{ color: "#8892a4" }}>Volume:</span>
            <strong style={{ color: "#f8fafc" }}>
              {(hoveredPoint.volume / 1e6).toFixed(2)}M shares
            </strong>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: "11px" }}>
            <span style={{ color: "#8892a4" }}>Day Movement:</span>
            <span
              style={{
                fontWeight: 600,
                color: hoveredPoint.close >= hoveredPoint.open ? "#10b981" : "#ef4444",
              }}
            >
              {hoveredPoint.close >= hoveredPoint.open ? "Bullish (Up)" : "Bearish (Down)"}
            </span>
          </div>
        </div>
      )}
    </div>
  );
};

export default VolumeChart;