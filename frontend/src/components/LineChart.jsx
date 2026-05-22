// LineChart.jsx
// Displays: Closing Price Line, SMA 20, SMA 50, Bollinger Bands, AI Predicted Price

import React from "react";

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
  showSMA20 = true,
  showSMA50 = true,
  predictedPrice = null,
  width = 700,
  height = 240,
}) => {
  if (!data.length) return null;

  const pad = { top: 20, right: 30, bottom: 44, left: 64 };
  const W = width - pad.left - pad.right;
  const H = height - pad.top - pad.bottom;

  const closes = data.map((d) => d.close);
  const boll   = showBollinger ? computeBollinger(closes) : null;
  const sma20  = showSMA20    ? computeSMA(closes, 20)   : null;
  const sma50  = showSMA50    ? computeSMA(closes, 50)   : null;

  // Value range
  const allVals = [...closes];
  if (boll) boll.forEach((b) => b.upper && allVals.push(b.upper, b.lower));
  const minV = Math.min(...allVals) * 0.98;
  const maxV = Math.max(...allVals) * 1.02;

  const xScale = (i) => pad.left + (i / (data.length - 1)) * W;
  const yScale = (v) => pad.top + H - ((v - minV) / (maxV - minV)) * H;

  const buildPath = (vals) => {
    let d = "";
    vals.forEach((v, i) => {
      if (v === null) return;
      d += (d === "" ? "M" : "L") + `${xScale(i).toFixed(1)},${yScale(v).toFixed(1)} `;
    });
    return d.trim();
  };

  const xTicks = [0, Math.floor(data.length / 4), Math.floor(data.length / 2),
                  Math.floor((3 * data.length) / 4), data.length - 1];
  const yTickCount = 5;

  return (
    <svg width="100%" viewBox={`0 0 ${width} ${height}`} style={{ overflow: "visible" }}>
      <defs>
        <linearGradient id="priceGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%"   stopColor="#3b82f6" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#3b82f6" stopOpacity="0"    />
        </linearGradient>
      </defs>

      {/* Y-axis grid lines & labels */}
      {Array.from({ length: yTickCount }, (_, i) => {
        const v = minV + ((maxV - minV) * i) / (yTickCount - 1);
        const y = yScale(v);
        return (
          <g key={i}>
            <line x1={pad.left} x2={pad.left + W} y1={y} y2={y}
                  stroke="#ffffff08" strokeWidth="1" />
            <text x={pad.left - 8} y={y + 4} fill="#8892a4"
                  fontSize="10" textAnchor="end">${v.toFixed(0)}</text>
          </g>
        );
      })}

      {/* X-axis labels */}
      {xTicks.map((i) => (
        <g key={i}>
          <line x1={xScale(i)} x2={xScale(i)} y1={pad.top} y2={pad.top + H}
                stroke="#ffffff08" strokeWidth="1" />
          <text x={xScale(i)} y={pad.top + H + 16} fill="#8892a4"
                fontSize="10" textAnchor="middle">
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
            <path d={areaPath} fill="#6366f118" />
            <path d={buildPath(boll.map((b) => b.upper))} fill="none"
                  stroke="#6366f170" strokeWidth="1" strokeDasharray="5,3" />
            <path d={buildPath(boll.map((b) => b.lower))} fill="none"
                  stroke="#6366f170" strokeWidth="1" strokeDasharray="5,3" />
            <path d={buildPath(boll.map((b) => b.mid))} fill="none"
                  stroke="#6366f190" strokeWidth="1" />
          </>
        );
      })()}

      {/* SMA Lines */}
      {sma20 && (
        <path d={buildPath(sma20)} fill="none" stroke="#f59e0b" strokeWidth="1.5" />
      )}
      {sma50 && (
        <path d={buildPath(sma50)} fill="none" stroke="#10b981" strokeWidth="1.5" />
      )}

      {/* Price Area Fill */}
      <path
        d={buildPath(closes)
          + ` L${xScale(data.length - 1)},${yScale(minV)} L${pad.left},${yScale(minV)} Z`}
        fill="url(#priceGrad)"
      />

      {/* Main Price Line */}
      <path d={buildPath(closes)} fill="none" stroke="#3b82f6" strokeWidth="2" />

      {/* AI Prediction Point */}
      {predictedPrice && (() => {
        const px = xScale(data.length - 1) + 34;
        const py = yScale(+predictedPrice);
        const cy = yScale(closes[closes.length - 1]);
        return (
          <>
            <line x1={xScale(data.length - 1)} y1={cy} x2={px} y2={py}
                  stroke="#a855f7" strokeWidth="2" strokeDasharray="5,3" />
            <circle cx={px} cy={py} r="5" fill="#a855f7" />
            <text x={px + 8} y={py + 4} fill="#a855f7" fontSize="11" fontWeight="bold">
              ${predictedPrice}
            </text>
          </>
        );
      })()}

      {/* Chart Title */}
      <text x={pad.left + W / 2} y={height - 4} fill="#8892a4"
            fontSize="11" textAnchor="middle">
        Closing Price (USD) — Last 180 Trading Days
      </text>
    </svg>
  );
};

export default LineChart;