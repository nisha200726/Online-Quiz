import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  PlayCircle,
  History,
  Award,
  TrendingUp,
  ClipboardCheck,
  Clock,
  ArrowRight,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { testService } from '../services/testService';
import { extractErrorMessage } from '../services/api';
import { StatCard } from '../components/StatCard';
import { PageLoader } from '../components/LoadingSpinner';
import { formatCountdown, formatDate, formatDuration, shortAttemptId } from '../utils/formatters';

export function UserDashboardPage() {
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const res = await testService.getDashboard();
        if (mounted) setData(res);
      } catch (err) {
        toast.error(extractErrorMessage(err, 'Failed to load dashboard.'));
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [toast]);

  if (loading) {
    return <PageLoader message="Loading your dashboard..." />;
  }

  const stats = data?.stats || {};
  const recentHistory = data?.recentHistory || [];
  const activeAttempt = data?.activeAttempt || null;

  return (
    <div className="animate-fade-in space-y-8">
      {/* Welcome Hero */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-600 via-purple-600 to-violet-700 p-6 text-white shadow-xl shadow-indigo-950/10 sm:p-8">
        <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-white/10 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-16 left-1/3 h-48 w-48 rounded-full bg-purple-400/20 blur-2xl" />

        <div className="relative z-10 flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold tracking-wide text-indigo-100 backdrop-blur-xs">
              Online Examination Portal
            </span>
            <h1 className="mt-3 text-2xl font-extrabold tracking-tight sm:text-3xl">
              Welcome back, {user?.name}!
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-indigo-100 sm:text-base">
              {activeAttempt
                ? 'You currently have an active assessment in progress. Resume before the server timer expires.'
                : 'Ready to test your knowledge? Each exam contains 10 curated questions with a strict 10-minute server timer.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {activeAttempt ? (
              <button
                type="button"
                onClick={() => navigate(`/test/active/${activeAttempt._id}`)}
                className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-indigo-700 shadow-lg transition hover:bg-indigo-50"
              >
                <Clock className="h-4 w-4 text-rose-600" />
                Resume Active Test ({formatCountdown(activeAttempt.remainingSeconds)})
              </button>
            ) : (
              <Link
                to="/test/instructions"
                className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-indigo-700 shadow-lg transition hover:bg-indigo-50"
              >
                <PlayCircle className="h-4 w-4" />
                Start New Test
              </Link>
            )}

            <Link
              to="/history"
              className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-5 py-3 text-sm font-semibold text-white backdrop-blur-xs transition hover:bg-white/20"
            >
              <History className="h-4 w-4" />
              View Test History
            </Link>
          </div>
        </div>
      </section>

      {/* Metrics */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          title="Total Tests Attempted"
          value={stats.totalTestsAttempted ?? 0}
          subtitle="Completed & auto-submitted"
          icon={ClipboardCheck}
          accent="indigo"
        />
        <StatCard
          title="Latest Test Score"
          value={
            stats.latestScore !== null && stats.latestScore !== undefined
              ? `${stats.latestScore}/${stats.latestTotalQuestions || 10}`
              : '—'
          }
          subtitle={
            stats.latestPercentage !== null && stats.latestPercentage !== undefined
              ? `${stats.latestPercentage}% on most recent test`
              : 'No tests taken yet'
          }
          icon={Award}
          accent="purple"
        />
        <StatCard
          title="Average Score"
          value={stats.totalTestsAttempted > 0 ? `${stats.averagePercentage}%` : '—'}
          subtitle={
            stats.totalTestsAttempted > 0
              ? `Avg ${stats.averageScore} / 10 correct`
              : 'Attempt a test to calculate'
          }
          icon={TrendingUp}
          accent="emerald"
        />
      </section>

      {/* Recent Test History */}
      <section className="rounded-2xl border border-slate-200/80 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Recent Test History</h2>
            <p className="text-xs text-slate-500">Your latest evaluated assessments</p>
          </div>
          <Link
            to="/history"
            className="inline-flex items-center gap-1 text-sm font-semibold text-indigo-600 hover:text-indigo-700"
          >
            View all
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {recentHistory.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
              <ClipboardCheck className="h-6 w-6" />
            </div>
            <h3 className="mt-3 text-base font-semibold text-slate-900">No tests completed yet</h3>
            <p className="mt-1 max-w-sm text-sm text-slate-500">
              Start your first 10-question assessment to see your score breakdown and detailed answer review.
            </p>
            <Link
              to="/test/instructions"
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:from-indigo-700 hover:to-purple-700"
            >
              <PlayCircle className="h-4 w-4" />
              Start Your First Test
            </Link>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {recentHistory.map((item) => (
              <div
                key={item._id}
                className="flex flex-col gap-3 px-6 py-4 transition hover:bg-slate-50/70 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-start gap-3.5">
                  <div
                    className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                      item.passed ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'
                    }`}
                  >
                    {item.passed ? <CheckCircle2 className="h-5 w-5" /> : <XCircle className="h-5 w-5" />}
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-sm font-bold text-slate-900">
                        {shortAttemptId(item._id)}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          item.status === 'auto_submitted'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-indigo-100 text-indigo-700'
                        }`}
                      >
                        {item.status === 'auto_submitted' ? 'Auto-submitted' : 'Completed'}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          item.passed
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-rose-100 text-rose-700'
                        }`}
                      >
                        {item.passed ? 'Passed' : 'Failed'}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      {formatDate(item.startedAt)} • Duration {formatDuration(item.timeTaken)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-4 sm:justify-end">
                  <div className="text-left sm:text-right">
                    <p className="text-sm font-bold text-slate-900">
                      {item.score}/{item.totalQuestions} ({item.percentage}%)
                    </p>
                    <p className="text-xs text-slate-500">
                      {item.correctCount} right • {item.wrongCount} wrong
                    </p>
                  </div>

                  <Link
                    to={`/test/result/${item._id}`}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700"
                  >
                    View Result
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
