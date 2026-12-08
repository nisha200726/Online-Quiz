import { GraduationCap, ShieldCheck, Timer, Award } from 'lucide-react';
import { Outlet } from 'react-router-dom';

export function AuthLayout() {
  return (
    <div className="min-h-screen bg-slate-50 lg:grid lg:grid-cols-12">
      <div className="relative hidden overflow-hidden bg-gradient-to-br from-indigo-700 via-purple-700 to-violet-800 p-12 text-white lg:col-span-5 lg:flex lg:flex-col lg:justify-between">
        <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-white/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-purple-400/20 blur-3xl" />

        <div className="relative z-10 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/15 backdrop-blur-sm">
            <GraduationCap className="h-6 w-6 text-white" />
          </div>
          <span className="text-2xl font-extrabold tracking-tight">AssessIQ</span>
        </div>

        <div className="relative z-10 space-y-6">
          <h1 className="text-4xl font-extrabold leading-tight tracking-tight">
            Precision online testing built for integrity and clarity.
          </h1>
          <p className="text-base leading-relaxed text-indigo-100">
            Timed assessments, server-enforced security, instant score analytics, and detailed
            question-by-question reviews.
          </p>

          <div className="space-y-3.5 pt-2">
            <div className="flex items-center gap-3 rounded-xl bg-white/10 px-4 py-3 backdrop-blur-xs">
              <Timer className="h-5 w-5 shrink-0 text-indigo-200" />
              <span className="text-sm font-medium">Server-authoritative 10-minute exam timer</span>
            </div>
            <div className="flex items-center gap-3 rounded-xl bg-white/10 px-4 py-3 backdrop-blur-xs">
              <ShieldCheck className="h-5 w-5 shrink-0 text-indigo-200" />
              <span className="text-sm font-medium">Zero client-side answer exposure & atomic submit</span>
            </div>
            <div className="flex items-center gap-3 rounded-xl bg-white/10 px-4 py-3 backdrop-blur-xs">
              <Award className="h-5 w-5 shrink-0 text-indigo-200" />
              <span className="text-sm font-medium">Detailed performance breakdown & history</span>
            </div>
          </div>
        </div>

        <p className="relative z-10 text-xs text-indigo-200">
          AssessIQ Examination Platform
        </p>
      </div>

      <main className="flex min-h-screen flex-col items-center justify-center px-4 py-10 sm:px-6 lg:col-span-7 lg:px-12">
        <div className="mb-8 flex items-center gap-2.5 lg:hidden">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-purple-600 text-white shadow-sm">
            <GraduationCap className="h-5 w-5" />
          </div>
          <span className="text-xl font-extrabold text-slate-900">
            Assess<span className="text-indigo-600">IQ</span>
          </span>
        </div>
        <div className="w-full max-w-md">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
