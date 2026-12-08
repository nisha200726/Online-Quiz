import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  History,
  PlayCircle,
  Eye,
  CheckCircle2,
  XCircle,
  Clock,
} from 'lucide-react';
import { testService } from '../services/testService';
import { extractErrorMessage } from '../services/api';
import { useToast } from '../hooks/useToast';
import { PageLoader } from '../components/LoadingSpinner';
import { formatDate, formatDuration, formatTime, shortAttemptId } from '../utils/formatters';

export function TestHistoryPage() {
  const toast = useToast();
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const data = await testService.getTestHistory();
        if (mounted) setHistory(data.history || []);
      } catch (err) {
        toast.error(extractErrorMessage(err, 'Unable to load test history.'));
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [toast]);

  if (loading) {
    return <PageLoader message="Loading your test history..." />;
  }

  return (
    <div className="animate-fade-in space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">Test History</h1>
          <p className="mt-1 text-sm text-slate-500">
            Review all of your previous examination attempts and detailed scorecards.
          </p>
        </div>

        <Link
          to="/test/instructions"
          className="inline-flex w-fit items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:from-indigo-700 hover:to-purple-700"
        >
          <PlayCircle className="h-4 w-4" />
          Start New Test
        </Link>
      </div>

      {history.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-3xl border border-slate-200/80 bg-white px-6 py-16 text-center shadow-sm">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
            <History className="h-7 w-7" />
          </div>
          <h2 className="mt-4 text-lg font-bold text-slate-900">No test attempts found</h2>
          <p className="mt-1 max-w-md text-sm text-slate-500">
            Once you complete or auto-submit an assessment, your detailed record will appear here.
          </p>
          <Link
            to="/test/instructions"
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm"
          >
            <PlayCircle className="h-4 w-4" />
            Take Your First Test
          </Link>
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm lg:block">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-5 py-3.5">Attempt ID</th>
                    <th className="px-5 py-3.5">Date</th>
                    <th className="px-5 py-3.5">Start Time</th>
                    <th className="px-5 py-3.5">Completion</th>
                    <th className="px-5 py-3.5">Score</th>
                    <th className="px-5 py-3.5">Correct / Wrong</th>
                    <th className="px-5 py-3.5">Percentage</th>
                    <th className="px-5 py-3.5">Status</th>
                    <th className="px-5 py-3.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {history.map((item) => (
                    <tr key={item._id} className="transition hover:bg-slate-50/70">
                      <td className="px-5 py-4 font-mono font-bold text-slate-900">
                        {shortAttemptId(item._id)}
                      </td>
                      <td className="px-5 py-4 text-slate-700">{formatDate(item.startedAt)}</td>
                      <td className="px-5 py-4 text-slate-600">{formatTime(item.startedAt)}</td>
                      <td className="px-5 py-4 text-slate-600">
                        <div>{formatTime(item.submittedAt)}</div>
                        <div className="text-xs text-slate-400">
                          ({formatDuration(item.timeTaken)})
                        </div>
                      </td>
                      <td className="px-5 py-4 font-bold text-slate-900">
                        {item.score}/{item.totalQuestions}
                      </td>
                      <td className="px-5 py-4 text-xs font-semibold">
                        <span className="text-emerald-600">{item.correctCount} correct</span>
                        <span className="mx-1 text-slate-300">•</span>
                        <span className="text-rose-600">{item.wrongCount} wrong</span>
                      </td>
                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold ${
                            item.passed
                              ? 'bg-emerald-100 text-emerald-700'
                              : 'bg-rose-100 text-rose-700'
                          }`}
                        >
                          {item.passed ? (
                            <CheckCircle2 className="h-3.5 w-3.5" />
                          ) : (
                            <XCircle className="h-3.5 w-3.5" />
                          )}
                          {item.percentage}%
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${
                            item.status === 'auto_submitted'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-indigo-100 text-indigo-700'
                          }`}
                        >
                          <Clock className="h-3 w-3" />
                          {item.status === 'auto_submitted' ? 'Auto-submitted' : 'Completed'}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-right">
                        <Link
                          to={`/test/result/${item._id}`}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-1.5 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          View Result
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile & Tablet Cards */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:hidden">
            {history.map((item) => (
              <div
                key={item._id}
                className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="font-mono text-sm font-bold text-slate-900">
                      {shortAttemptId(item._id)}
                    </span>
                    <p className="mt-0.5 text-xs text-slate-500">{formatDate(item.startedAt)}</p>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                      item.status === 'auto_submitted'
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-indigo-100 text-indigo-700'
                    }`}
                  >
                    {item.status === 'auto_submitted' ? 'Auto-submitted' : 'Completed'}
                  </span>
                </div>

                <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-3 text-center">
                  <div>
                    <p className="text-base font-extrabold text-slate-900">
                      {item.score}/{item.totalQuestions}
                    </p>
                    <p className="text-[11px] text-slate-500">Score</p>
                  </div>
                  <div>
                    <p className="text-base font-extrabold text-emerald-600">
                      {item.correctCount}
                    </p>
                    <p className="text-[11px] text-slate-500">Correct</p>
                  </div>
                  <div>
                    <p className="text-base font-extrabold text-rose-600">{item.wrongCount}</p>
                    <p className="text-[11px] text-slate-500">Wrong</p>
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                  <span>Start: {formatTime(item.startedAt)}</span>
                  <span>End: {formatTime(item.submittedAt)}</span>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3.5">
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold ${
                      item.passed
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-rose-100 text-rose-700'
                    }`}
                  >
                    {item.percentage}% • {item.passed ? 'Passed' : 'Failed'}
                  </span>

                  <Link
                    to={`/test/result/${item._id}`}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    View Result
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
