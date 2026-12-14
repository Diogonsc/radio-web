export default function AreaChart({
  points,
  height = 220,
  labels = [],
}: {
  points: number[];
  height?: number;
  labels?: string[];
}) {
  const max = Math.max(...points, 1);
  const w = 720;
  const step = points.length > 1 ? w / (points.length - 1) : w;
  const coords = points.map((v, i) => `${i * step},${height - (v / max) * (height - 24) - 8}`);
  const d = `M${coords.join(' L')}`;
  const fill = `M0,${height} L${coords.join(' L')} L${w},${height} Z`;

  return (
    <svg viewBox={`0 0 ${w} ${height}`} className="w-full h-full" preserveAspectRatio="none">
      <defs>
        <linearGradient id="area" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#5360F1" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#5360F1" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={fill} fill="url(#area)" />
      <path d={d} fill="none" stroke="#C4C8FF" strokeWidth="2.5" />
      {labels.length > 0 && labels.map((label, i) => (
        <text
          key={label}
          x={i * (w / Math.max(labels.length - 1, 1))}
          y={height - 2}
          fill="#64748B"
          fontSize="10"
        >
          {label}
        </text>
      ))}
    </svg>
  );
}
