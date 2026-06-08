import React from "react";

const PredictionCompareChart = ({ data = [], predictedPrice = null, width = 760, height = 260 }) => {
  if (!data.length) return null;

  const closes = data.map((d) => d.close);
  const values = [...closes];
  if (predictedPrice !== null && predictedPrice !== undefined) values.push(+predictedPrice);

  const pad = { top: 24, right: 30, bottom: 42, left: 60 };
  const W = width - pad.left - pad.right;
  const H = height - pad.top - pad.bottom;

  const minV = Math.min(...values) * 0.98;
  const maxV = Math.max(...values) * 1.02;
  const hasPrediction = predictedPrice !== null && predictedPrice !== undefined;
  const totalPoints = data.length + (hasPrediction ? 1 : 0);

  const xScale = (i) => pad.left + (i / Math.max(totalPoints - 1, 1)) * W;
  const yScale = (v) => pad.top + H - ((v - minV) / (maxV - minV)) * H;

  const actualPath = closes
    .map((value, i) => `${i === 0 ? "M" : "L"}${xScale(i).toFixed(1)},${yScale(value).toFixed(1)}`)
    .join(" ");

  const predictedSeries = hasPrediction
    ? (() => {
        const firstVal = closes[0];
        const lastVal = closes[closes.length - 1];
        const factor = lastVal === firstVal
          ? 1
          : (predictedPrice - firstVal) / (lastVal - firstVal);
        const pts = closes.map((value, i) => {
          const predictedValue = firstVal + (value - firstVal) * factor;
          return { x: xScale(i), y: yScale(predictedValue), v: predictedValue };
        });
        pts.push({ x: xScale(data.length), y: yScale(predictedPrice), v: predictedPrice });
        return pts;
      })()
    : null;

  const xTicks = [0, Math.floor(data.length / 4), Math.floor(data.length / 2), Math.floor((3 * data.length) / 4), data.length - 1];

  return (
    <div style={{ overflowX: "auto" }}>
      <svg width="100%" viewBox={`0 0 ${width} ${height}`} style={{ minWidth: width }}>
        {/* Grid lines */}
        {Array.from({ length: 5 }, (_, idx) => {
          const value = minV + ((maxV - minV) * idx) / 4;
          const y = yScale(value);
          return (
            <g key={idx}>
              <line x1={pad.left} x2={pad.left + W} y1={y} y2={y} stroke="#ffffff14" strokeWidth="1" />
              <text x={pad.left - 8} y={y + 4} fill="#8892a4" fontSize="10" textAnchor="end">
                ${value.toFixed(2)}
              </text>
            </g>
          );
        })}

        {/* X-axis labels */}
        {xTicks.map((index) => (
          <g key={index}>
            <line
              x1={xScale(index)}
              x2={xScale(index)}
              y1={pad.top}
              y2={pad.top + H}
              stroke="#ffffff0d"
              strokeWidth="1"
            />
            <text x={xScale(index)} y={pad.top + H + 18} fill="#8892a4" fontSize="10" textAnchor="middle">
              {data[index]?.date?.slice(5)}
            </text>
          </g>
        ))}

        {/* Actual Price Line */}
        <path d={actualPath} fill="none" stroke="#3b82f6" strokeWidth="2" />

        {/* Predicted series curve from the chart start */}
        {predictedSeries && predictedSeries.length > 0 && (() => {
          const predPath = predictedSeries
            .map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`)
            .join(' ');
          const last = predictedSeries[predictedSeries.length - 1];
          return (
            <>
              <path d={predPath} fill="none" stroke="#a855f7" strokeWidth="2.5" opacity="0.92" />
              <circle cx={predictedSeries[0].x} cy={predictedSeries[0].y} r="4" fill="#a855f7" stroke="#fff" strokeWidth="1" />
              <circle cx={last.x} cy={last.y} r="6" fill="#a855f7" stroke="#fff" strokeWidth="1" />
              <text x={Math.min(last.x + 8, pad.left + W - 40)} y={last.y + 4}
                    fill="#a855f7" fontSize="11" fontWeight="700">
                Pred ${predictedPrice}
              </text>
            </>
          );
        })()}

        {/* Legend */}
        <rect x={pad.left} y={pad.top - 16} width="12" height="3" rx="1.5" fill="#3b82f6" />
        <text x={pad.left + 18} y={pad.top - 13} fill="#8892a4" fontSize="10">
          Actual closing price
        </text>
        <rect x={pad.left + 180} y={pad.top - 16} width="12" height="3" rx="1.5" fill="#a855f7" />
        <text x={pad.left + 198} y={pad.top - 13} fill="#8892a4" fontSize="10">
          Predicted price
        </text>

        {/* Chart Title */}
        <text x={pad.left + W / 2} y={height - 6} fill="#8892a4" fontSize="11" textAnchor="middle">
          Original closing price vs predicted next-day price
        </text>
      </svg>
    </div>
  );
};

export default PredictionCompareChart;
