import React from 'react';

interface LineSparkProps {
  data: number[];
  stroke?: string;
  fill?: boolean;
  height?: number;
}

export const LineSpark: React.FC<LineSparkProps> = ({
  data,
  stroke = '#A3E635',
  fill = false,
  height = 54,
}) => {
  const width = 220;
  const max = Math.max(...data, 1);
  const min = Math.min(...data, 0);
  const range = Math.max(max - min, 1);

  const pts = data.map((v, i) => {
    const x = (i / Math.max(data.length - 1, 1)) * width;
    const y = height - 6 - ((v - min) / range) * (height - 12);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });

  const polylinePoints = pts.join(' ');
  const areaPoints = `0,${height} ${polylinePoints} ${width},${height}`;
  const gradId = React.useId();

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="w-full overflow-visible" style={{ height }}>
      {fill && (
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={stroke} stopOpacity="0.22" />
            <stop offset="100%" stopColor={stroke} stopOpacity="0.0" />
          </linearGradient>
        </defs>
      )}
      {fill && <polygon points={areaPoints} fill={`url(#${gradId})`} />}
      <polyline
        fill="none"
        stroke={stroke}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={polylinePoints}
      />
    </svg>
  );
};

export const UserBarStrip: React.FC<{ bars: number[] }> = ({ bars }) => {
  const max = Math.max(...bars, 1);
  return (
    <div className="flex items-end gap-1.5 h-16">
      {bars.map((val, idx) => {
        const pct = Math.max(12, Math.round((val / max) * 100));
        const isHigh = idx >= bars.length - 4;
        return (
          <div
            key={idx}
            className="w-2 rounded-sm transition-all duration-300"
            style={{
              height: `${pct}%`,
              backgroundColor: isHigh
                ? idx === bars.length - 1
                  ? '#A3E635'
                  : '#65A30D'
                : '#1F2937',
            }}
          />
        );
      })}
    </div>
  );
};

export const CpuSegmentMeter: React.FC<{ total?: number; active: number; overloaded?: boolean }> = ({
  total = 28,
  active,
  overloaded = false,
}) => {
  return (
    <div className="flex items-center gap-1">
      {Array.from({ length: total }).map((_, idx) => {
        const isOn = idx < active;
        let bg = '#1F2937';
        if (isOn) {
          if (overloaded && idx > total - 8) {
            bg = '#F43F5E';
          } else if (idx > total - 12) {
            bg = '#EAB308';
          } else {
            bg = '#A3E635';
          }
        }
        return (
          <div
            key={idx}
            className="h-5 flex-1 rounded-[2px] transition-colors duration-300"
            style={{ backgroundColor: bg }}
          />
        );
      })}
    </div>
  );
};

export const HealthBarStrip: React.FC<{ bars: Array<'ok' | 'warn' | 'err'> }> = ({ bars }) => {
  return (
    <div className="flex items-center gap-[3px]">
      {bars.map((state, idx) => {
        const color =
          state === 'err' ? '#F43F5E' : state === 'warn' ? '#F59E0B' : '#10B981';
        return (
          <div
            key={idx}
            className="h-5 flex-1 rounded-[2px] opacity-85"
            style={{ backgroundColor: color }}
          />
        );
      })}
    </div>
  );
};
