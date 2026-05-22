// MACDChart.jsx
// MACD = EMA(12) - EMA(26)
// Signal Line = EMA(9) of MACD
// Histogram = MACD - Signal  →  green bars: bullish momentum | red bars: bearish momentum

import React from "react";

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

const MACDChart = ({ data = [], width = 700, height = 140 }) => {
  if (!data.length) return null;

  const closes = data.map((d) => d.close);
  const { macd, signal, hist } = computeMACD(closes);

  const pad = { top: 14, right: 30, bottom: 36, left: 64 };
  const W = width - pad.left - pad.right;
  const H = height - pad.top - pad.bottom;

  const allVals = [...macd, ...signal].filter(Boolean);
  const rawMin  = Math.min(...allVals);
  const rawMax  = Math.max(...allVals);
  const margin  = (rawMax - rawMin) * 0.15;
  const minV    = rawMin - margin;
  const maxV    = rawMax + margin;

  const xScale  = (i) => pad.left + (i / (macd.length - 1)) * W;
  const yScale  = (v) => pad.top + H - ((v - minV) / (maxV - minV)) * H;
  const zeroY   = yScale(0);
  const barW    = Math.max(1, W / hist.length - 0.8);

  const buildPath = (vals) => {
    let d = "";
    vals.forEach((v, i) => {
      if (v === null) return;
      d += (d === "" ? "M" : "L") +
           `${xScale(i).toFixed(1)},${yScale(v).toFixed(1)} `;
    });
    return d.trim();
  };

  const xTicks = [0, Math.floor(macd.length / 4), Math.floor(macd.length / 2),
                  Math.floor((3 * macd.length) / 4), macd.length - 1];

  return (
    <svg width="100%" viewBox={`0 0 ${width} ${height}`}>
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

      {/* Y-axis labels */}
      {[minV, 0, maxV].map((v) => (
        <text key={v} x={pad.left - 6} y={yScale(v) + 4}
              fill="#8892a4" fontSize="10" textAnchor="end">
          {v.toFixed(2)}
        </text>
      ))}

      {/* X-axis labels */}
      {xTicks.map((i) => (
        <text key={i} x={xScale(i)} y={pad.top + H + 16}
              fill="#8892a4" fontSize="10" textAnchor="middle">
          {data[i]?.date?.slice(5)}
        </text>
      ))}

      {/* Legend */}
      <circle cx={pad.left + W - 120} cy={pad.top + 10} r="4" fill="#3b82f6" />
      <text x={pad.left + W - 113} y={pad.top + 14} fill="#3b82f6" fontSize="9">MACD Line</text>
      <line x1={pad.left + W - 60} y1={pad.top + 10} x2={pad.left + W - 45} y2={pad.top + 10}
            stroke="#f59e0b" strokeWidth="1.5" strokeDasharray="4,2" />
      <text x={pad.left + W - 42} y={pad.top + 14} fill="#f59e0b" fontSize="9">Signal</text>

      {/* Chart Title */}
      <text x={pad.left + W / 2} y={height - 2} fill="#8892a4"
            fontSize="11" textAnchor="middle">
        MACD Chart — Blue: MACD Line | Orange Dashed: Signal Line | Bars: Momentum Histogram
      </text>
    </svg>
  );
};

export default MACDChart;