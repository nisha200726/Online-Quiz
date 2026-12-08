export function ScoreDonut({ percentage = 0, passed = false }) {
  const clamped = Math.min(100, Math.max(0, percentage));
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (clamped / 100) * circumference;

  return (
    <div className="relative inline-flex items-center justify-center">
      <svg className="h-36 w-36 -rotate-90 transform" viewBox="0 0 132 132">
        <circle
          cx="66"
          cy="66"
          r={radius}
          fill="none"
          stroke="#e2e8f0"
          strokeWidth="12"
        />
        <circle
          cx="66"
          cy="66"
          r={radius}
          fill="none"
          stroke={passed ? '#10b981' : '#6366f1'}
          strokeWidth="12"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          className="transition-all duration-700 ease-out"
        />
      </svg>
      <div className="absolute flex flex-col items-center justify-center text-center">
        <span className="text-3xl font-extrabold text-slate-900">{clamped}%</span>
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Score</span>
      </div>
    </div>
  );
}
