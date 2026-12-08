import { Clock, AlertCircle } from 'lucide-react';
import { formatCountdown } from '../utils/formatters';

export function TimerBadge({ remainingSeconds, isUrgent }) {
  return (
    <div
      className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 font-mono text-sm font-bold tracking-wider transition sm:text-base ${
        isUrgent
          ? 'animate-pulse border-rose-300 bg-rose-50 text-rose-700 shadow-sm shadow-rose-500/10'
          : 'border-indigo-200 bg-indigo-50 text-indigo-700'
      }`}
      aria-label="Remaining exam time"
    >
      {isUrgent ? <AlertCircle className="h-4 w-4 shrink-0" /> : <Clock className="h-4 w-4 shrink-0" />}
      <span>{formatCountdown(remainingSeconds)}</span>
    </div>
  );
}
