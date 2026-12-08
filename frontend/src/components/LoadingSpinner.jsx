import { Loader2 } from 'lucide-react';

export function LoadingSpinner({ size = 'md', className = '' }) {
  const sizes = {
    sm: 'h-4 w-4',
    md: 'h-6 w-6',
    lg: 'h-10 w-10',
  };
  return <Loader2 className={`animate-spin text-indigo-600 ${sizes[size] || sizes.md} ${className}`} />;
}

export function PageLoader({ message = 'Loading...' }) {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 px-4">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 shadow-sm">
        <LoadingSpinner size="lg" />
      </div>
      <p className="text-sm font-medium text-slate-600">{message}</p>
    </div>
  );
}
