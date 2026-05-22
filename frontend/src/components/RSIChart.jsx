// RSIChart.jsx
// RSI (Relative Strength Index) — 14-period momentum oscillator.
// > 70  →  Overbought zone (potential sell signal)
// < 30  →  Oversold zone  (potential buy signal)
// = 50  →  Neutral midline

import React from "react";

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

const RSIChart = ({ data = [], width = 700, height = 130 }) => {
  if (!data.length) return null;

  const closes = data.map((d) => d.close);
  const rsi    = computeRSI(closes);

  const pad = { top: 14, right: 30, bottom: 36, left: 64 };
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

  return (
    <svg width="100%" viewBox={`0 0 ${width} ${height}`}>
      {/* Overbought / Oversold shaded zones */}
      <rect x={pad.left} y={pad.top}        width={W} height={y70 - pad.top} fill="#ef444408" />
      <rect x={pad.left} y={y30}            width={W} height={pad.top + H - y30} fill="#10b98108" />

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
      <text x={pad.left + 6} y={y70 - 4} fill="#ef444488" fontSize="9">Overbought</text>
      <text x={pad.left + 6} y={y30 + 12} fill="#10b98188" fontSize="9">Oversold</text>

      {/* RSI Line */}
      <path d={pathD} fill="none" stroke={rsiColor} strokeWidth="1.8" />

      {/* X-axis labels */}
      {xTicks.map((i) => (
        <text key={i} x={xScale(i)} y={pad.top + H + 16}
              fill="#8892a4" fontSize="10" textAnchor="middle">
          {data[i]?.date?.slice(5)}
        </text>
      ))}

      {/* Current RSI value badge */}
      {lastRSI && (
        <>
          <rect x={pad.left + W - 52} y={pad.top} width={52} height={18}
                rx="4" fill={rsiColor + "22"} />
          <text x={pad.left + W - 26} y={pad.top + 13}
                fill={rsiColor} fontSize="11" fontWeight="700" textAnchor="middle">
            RSI {lastRSI}
          </text>
        </>
      )}

      {/* Chart Title */}
      <text x={pad.left + W / 2} y={height - 2} fill="#8892a4"
            fontSize="11" textAnchor="middle">
        RSI (14-Period) — Above 70: Overbought | Below 30: Oversold | 50: Neutral
      </text>
    </svg>
  );
};

export default RSIChart;