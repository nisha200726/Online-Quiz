import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  FileQuestion,
  ClipboardList,
  TrendingUp,
  Plus,
  Settings,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import { adminService } from '../services/adminService';
import { extractErrorMessage } from '../services/api';
import { useToast } from '../hooks/useToast';
import { StatCard } from '../components/StatCard';
import { PageLoader } from '../components/LoadingSpinner';
import { formatDate, formatDuration } from '../utils/formatters';

export function AdminDashboardPage() {
  const toast = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const res = await adminService.getStats();
        if (mounted) setData(res);
      } catch (err) {
        toast.error(extractErrorMessage(err, 'Failed to load admin statistics.'));
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [toast]);

  if (loading) {
    return <PageLoader message="Loading admin analytics..." />;
  }

  const stats = data?.stats || {};
  const recentAttempts = data?.recentAttempts || [];

  return (
    <div className="animate-fade-in space-y-8">
      <div className="flex flex-col gap-4 rounded-3xl bg-gradient-to-br from-indigo-700 via-purple-700 to-violet-800 p-6 text-white shadow-xl shadow-indigo-950/10 sm:flex-row sm:items-center sm:justify-between sm:p-8">
        <div>
          <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-semibold tracking-wide text-indigo-100">
            Administrator Console
          </span>
          <h1 className="mt-2.5 text-2xl font-extrabold tracking-tight sm:text-3xl">
            Platform Overview & Question Bank
          </h1>
          <p className="mt-1 text-sm text-indigo-100">
            Monitor exam activity, manage questions, and track overall candidate scores.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link
            to="/admin/questions/new"
            className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-indigo-700 shadow-md transition hover:bg-indigo-50"
          >
            <Plus className="h-4 w-4" />
            Add Question
          </Link>
          <Link
            to="/admin/questions"
            className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-white/20"
          >
            <Settings className="h-4 w-4" />
            Manage Questions
          </Link>
        </div>
      </div>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total Registered Users"
          value={stats.totalUsers ?? 0}
          subtitle="Registered platform accounts"
          icon={Users}
          accent="indigo"
        />
        <StatCard
          title="Total Questions"
          value={stats.totalQuestions ?? 0}
          subtitle={`${stats.activeQuestions ?? 0} active in exam pool`}
          icon={FileQuestion}
          accent="purple"
        />
        <StatCard
          title="Total Test Attempts"
          value={stats.totalAttempts ?? 0}
          subtitle={`${stats.passRate ?? 0}% overall pass rate`}
          icon={ClipboardList}
          accent="amber"
        />
        <StatCard
          title="Average Test Score"
          value={`${stats.averagePercentage ?? 0}%`}
          subtitle={`Avg ${stats.averageScore ?? 0} / 10 correct`}
          icon={TrendingUp}
          accent="emerald"
        />
      </section>

      <section className="rounded-2xl border border-slate-200/80 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Recent Candidate Submissions</h2>
            <p className="text-xs text-slate-500">Latest completed and auto-submitted tests</p>
          </div>
        </div>

        {recentAttempts.length === 0 ? (
          <div className="px-6 py-12 text-center text-sm text-slate-500">
            No completed test attempts recorded yet.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {recentAttempts.map((item) => (
              <div
                key={item._id}
                className="flex flex-col gap-2 px-6 py-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                      item.passed ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'
                    }`}
                  >
                    {item.passed ? (
                      <CheckCircle2 className="h-4 w-4" />
                    ) : (
                      <XCircle className="h-4 w-4" />
                    )}
                  </div>
                  <div>
                    <p className="text-sm font-bold text-slate-900">
                      {item.userId?.name || 'Unknown User'}{' '}
                      <span className="font-normal text-slate-500">
                        ({item.userId?.email || '—'})
                      </span>
                    </p>
                    <p className="text-xs text-slate-500">
                      {formatDate(item.submittedAt)} • {formatDuration(item.timeTaken)} •{' '}
                      {item.status === 'auto_submitted' ? 'Auto-submitted' : 'Completed'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <span className="text-sm font-bold text-slate-900">
                    {item.score}/{item.totalQuestions}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                      item.passed
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-rose-100 text-rose-700'
                    }`}
                  >
                    {item.percentage}%
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
