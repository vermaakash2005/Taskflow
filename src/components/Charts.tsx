import React, { useState } from 'react';
import type { ChartDayPoint } from '../utils/taskLogic';

interface DailyProgressRingProps {
  percent: number;
  completed: number;
  goal: number;
  size?: number;
  strokeWidth?: number;
}

export const DailyProgressRing: React.FC<DailyProgressRingProps> = ({
  percent,
  completed,
  goal,
  size = 132,
  strokeWidth = 10,
}) => {
  const clamped = Math.max(0, Math.min(100, percent));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          className="text-neutral-200 dark:text-neutral-800"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="var(--accent-primary)"
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          className="transition-[stroke-dashoffset] duration-300 ease-out"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-2xl font-semibold tracking-tight text-neutral-900 dark:text-neutral-50 font-mono tabular-nums">
          {clamped}%
        </span>
        <span className="text-xs text-neutral-500 dark:text-neutral-400 tabular-nums">
          {completed}/{goal} goal
        </span>
      </div>
    </div>
  );
};

interface ProductivityChartProps {
  data: ChartDayPoint[];
  height?: number;
}

export const ProductivityChart: React.FC<ProductivityChartProps> = ({ data, height = 180 }) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const maxVal = Math.max(
    4,
    ...data.map((d) => Math.max(d.completed, d.created))
  );

  const chartWidth = 560;
  const padLeft = 28;
  const padRight = 12;
  const padTop = 14;
  const padBottom = 26;
  const innerW = chartWidth - padLeft - padRight;
  const innerH = height - padTop - padBottom;
  const colW = innerW / Math.max(1, data.length);
  const barW = Math.min(20, Math.max(6, colW * 0.34));

  const yTicks = [0, Math.ceil(maxVal / 2), maxVal];

  return (
    <div className="relative w-full">
      <svg
        viewBox={`0 0 ${chartWidth} ${height}`}
        className="w-full h-auto overflow-visible"
        role="img"
        aria-label="Productivity completion chart"
      >
        {/* Horizontal Gridlines */}
        {yTicks.map((tick) => {
          const y = padTop + innerH - (tick / maxVal) * innerH;
          return (
            <g key={tick}>
              <line
                x1={padLeft}
                x2={chartWidth - padRight}
                y1={y}
                y2={y}
                stroke="currentColor"
                strokeDasharray="3 3"
                className="text-neutral-200 dark:text-neutral-800"
              />
              <text
                x={padLeft - 6}
                y={y + 4}
                textAnchor="end"
                className="fill-neutral-400 dark:fill-neutral-500 text-[10px] font-mono"
              >
                {tick}
              </text>
            </g>
          );
        })}

        {/* Bars */}
        {data.map((point, idx) => {
          const cx = padLeft + idx * colW + colW / 2;
          const compH = (point.completed / maxVal) * innerH;
          const createdH = (point.created / maxVal) * innerH;
          const isHovered = hoveredIdx === idx;
          const showLabel = data.length <= 10 || idx % 5 === 0 || idx === data.length - 1;

          return (
            <g
              key={point.date}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              className="cursor-pointer"
            >
              {/* Hover column backdrop */}
              <rect
                x={padLeft + idx * colW}
                y={padTop}
                width={colW}
                height={innerH}
                rx={4}
                fill="currentColor"
                className={
                  isHovered
                    ? 'text-neutral-100 dark:text-neutral-800/60'
                    : 'text-transparent'
                }
              />

              {/* Created bar (secondary subtle) */}
              <rect
                x={cx - barW - 1}
                y={padTop + innerH - createdH}
                width={barW}
                height={Math.max(2, createdH)}
                rx={3}
                fill="currentColor"
                className="text-neutral-300 dark:text-neutral-700 transition-opacity"
              />

              {/* Completed bar (primary accent) */}
              <rect
                x={cx + 1}
                y={padTop + innerH - compH}
                width={barW}
                height={Math.max(2, compH)}
                rx={3}
                fill="var(--accent-primary)"
                opacity={isHovered ? 1 : 0.88}
              />

              {showLabel && (
                <text
                  x={cx}
                  y={height - 6}
                  textAnchor="middle"
                  className="fill-neutral-500 dark:fill-neutral-400 text-[10px]"
                >
                  {point.label}
                </text>
              )}
            </g>
          );
        })}
      </svg>

      {hoveredIdx !== null && data[hoveredIdx] && (
        <div className="mt-2 flex items-center justify-between text-xs text-neutral-600 dark:text-neutral-300 border-t border-neutral-200 dark:border-neutral-800 pt-2">
          <span className="font-medium">{data[hoveredIdx].date}</span>
          <span className="font-mono tabular-nums">
            {data[hoveredIdx].completed} completed · {data[hoveredIdx].created} added
          </span>
        </div>
      )}
    </div>
  );
};
