// VolumeChart.jsx
// Displays daily trading volume as bar chart.
// Green bar  → Bullish day (close >= open)
// Red bar    → Bearish day (close <  open)

import React from "react";

const VolumeChart = ({ data = [], width = 700, height = 120 }) => {
  if (!data.length) return null;

  const pad = { top: 14, right: 30, bottom: 36, left: 64 };
  const W = width - pad.left - pad.right;
  const H = height - pad.top - pad.bottom;

  const maxVol = Math.max(...data.map((d) => d.volume));
  const barW   = Math.max(1, W / data.length - 0.8);

  const yLabel = (v) => {
    if (v >= 1e9) return `${(v / 1e9).toFixed(1)}B`;
    if (v >= 1e6) return `${(v / 1e6).toFixed(0)}M`;
    return `${(v / 1e3).toFixed(0)}K`;
  };

  const xTicks = [0, Math.floor(data.length / 4), Math.floor(data.length / 2),
                  Math.floor((3 * data.length) / 4), data.length - 1];

  return (
    <svg width="100%" viewBox={`0 0 ${width} ${height}`}>
      {/* Baseline */}
      <line x1={pad.left} x2={pad.left + W}
            y1={pad.top + H} y2={pad.top + H}
            stroke="#ffffff20" strokeWidth="1" />

      {/* Volume Bars */}
      {data.map((d, i) => {
        const bh   = Math.max(1, (d.volume / maxVol) * H);
        const x    = pad.left + (i / data.length) * W;
        const isUp = d.close >= d.open;
        return (
          <rect
            key={i}
            x={x}
            y={pad.top + H - bh}
            width={barW}
            height={bh}
            fill={isUp ? "#10b98166" : "#ef444466"}
          />
        );
      })}

      {/* Y-axis labels */}
      {[0, 0.5, 1].map((t) => {
        const v = maxVol * t;
        const y = pad.top + H - t * H;
        return (
          <text key={t} x={pad.left - 6} y={y + 4}
                fill="#8892a4" fontSize="10" textAnchor="end">
            {yLabel(v)}
          </text>
        );
      })}

      {/* X-axis date labels */}
      {xTicks.map((i) => (
        <text key={i} x={pad.left + (i / data.length) * W + barW / 2}
              y={pad.top + H + 16} fill="#8892a4" fontSize="10" textAnchor="middle">
          {data[i]?.date?.slice(5)}
        </text>
      ))}

      {/* Chart Title */}
      <text x={pad.left + W / 2} y={height - 2} fill="#8892a4"
            fontSize="11" textAnchor="middle">
        Trading Volume — Green: Bullish Day (Close ≥ Open) | Red: Bearish Day (Close &lt; Open)
      </text>
    </svg>
  );
};

export default VolumeChart;