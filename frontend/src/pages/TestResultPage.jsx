import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  CheckCircle2,
  XCircle,
  MinusCircle,
  Clock,
  Award,
  ArrowLeft,
  History,
  PlayCircle,
  Info,
} from 'lucide-react';
import { testService } from '../services/testService';
import { extractErrorMessage } from '../services/api';
import { useToast } from '../hooks/useToast';
import { PageLoader } from '../components/LoadingSpinner';
import { ScoreDonut } from '../components/ScoreDonut';
import { formatDate, formatDuration, formatTime, shortAttemptId } from '../utils/formatters';

const OPTION_KEYS = ['A', 'B', 'C', 'D'];

export function TestResultPage() {
  const { attemptId } = useParams();
  const navigate = useNavigate();
  const toast = useToast();

  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const data = await testService.getTestResult(attemptId);
        if (mounted) setResult(data.result);
      } catch (err) {
        if (!mounted) return;
        toast.error(extractErrorMessage(err, 'Unable to load test result.'));
        navigate('/dashboard', { replace: true });
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [attemptId, navigate, toast]);

  if (loading || !result) {
    return <PageLoader message="Loading your test evaluation..." />;
  }

  return (
    <div className="animate-fade-in space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/history"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-indigo-600"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Test History
        </Link>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            to="/history"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            <History className="h-4 w-4" />
            All Attempts
          </Link>
          <Link
            to="/test/instructions"
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:from-indigo-700 hover:to-purple-700"
          >
            <PlayCircle className="h-4 w-4" />
            Take Another Test
          </Link>
        </div>
      </div>

      {/* Summary Banner */}
      <section className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-sm">
        <div
          className={`px-6 py-6 text-white sm:px-8 ${
            result.passed
              ? 'bg-gradient-to-r from-indigo-600 via-purple-600 to-emerald-600'
              : 'bg-gradient-to-r from-indigo-700 via-purple-700 to-rose-600'
          }`}
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-white/20 px-3 py-1 font-mono text-xs font-bold backdrop-blur-xs">
                  {shortAttemptId(result._id)}
                </span>
                <span className="rounded-full bg-white/20 px-3 py-1 text-xs font-semibold backdrop-blur-xs">
                  {result.status === 'auto_submitted' ? 'Auto-submitted (Timeout)' : 'Completed'}
                </span>
              </div>
              <h1 className="mt-2.5 text-2xl font-extrabold sm:text-3xl">
                {result.passed ? 'Congratulations! You Passed.' : 'Assessment Completed'}
              </h1>
              <p className="mt-1 text-sm text-white/85">
                Submitted on {formatDate(result.submittedAt)} at {formatTime(result.submittedAt)} • Passing score:{' '}
                {result.passingPercentage}%
              </p>
            </div>

            <span
              className={`inline-flex w-fit items-center gap-2 rounded-2xl px-4 py-2 text-sm font-extrabold shadow-md ${
                result.passed ? 'bg-emerald-500 text-white' : 'bg-rose-500 text-white'
              }`}
            >
              <Award className="h-5 w-5" />
              {result.passed ? 'PASSED' : 'FAILED'}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 items-center gap-6 p-6 sm:p-8 lg:grid-cols-12">
          <div className="flex flex-col items-center justify-center lg:col-span-4">
            <ScoreDonut percentage={result.percentage} passed={result.passed} />
            <p className="mt-3 text-sm font-bold text-slate-800">
              Total Score: {result.score} / {result.totalQuestions}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-4 lg:col-span-8">
            <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
                <Award className="h-4 w-4 text-indigo-600" />
                Total Questions
              </div>
              <p className="mt-2 text-2xl font-extrabold text-slate-900">{result.totalQuestions}</p>
            </div>

            <div className="rounded-2xl border border-emerald-200/70 bg-emerald-50/60 p-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700">
                <CheckCircle2 className="h-4 w-4" />
                Correct
              </div>
              <p className="mt-2 text-2xl font-extrabold text-emerald-700">{result.correctCount}</p>
            </div>

            <div className="rounded-2xl border border-rose-200/70 bg-rose-50/60 p-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-rose-700">
                <XCircle className="h-4 w-4" />
                Wrong
              </div>
              <p className="mt-2 text-2xl font-extrabold text-rose-700">{result.wrongCount}</p>
            </div>

            <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
                <MinusCircle className="h-4 w-4 text-slate-500" />
                Unanswered
              </div>
              <p className="mt-2 text-2xl font-extrabold text-slate-800">{result.unansweredCount}</p>
            </div>

            <div className="col-span-2 flex items-center justify-between rounded-2xl border border-slate-200/80 bg-white px-4 py-3 sm:col-span-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-600">
                <Clock className="h-4 w-4 text-indigo-600" />
                Time Taken
              </div>
              <span className="text-base font-extrabold text-slate-900">
                {formatDuration(result.timeTaken)}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Question-wise Review */}
      <section className="space-y-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Question-by-Question Review</h2>
          <p className="text-sm text-slate-500">
            Review your selected responses alongside the official answer key.
          </p>
        </div>

        <div className="space-y-4">
          {result.evaluationDetails?.map((item, idx) => {
            const statusBadge = item.isUnanswered
              ? { label: 'Unanswered', cls: 'bg-slate-100 text-slate-700', Icon: MinusCircle }
              : item.isCorrect
                ? { label: 'Correct', cls: 'bg-emerald-100 text-emerald-700', Icon: CheckCircle2 }
                : { label: 'Incorrect', cls: 'bg-rose-100 text-rose-700', Icon: XCircle };

            const StatusIcon = statusBadge.Icon;

            return (
              <div
                key={item.questionId || idx}
                className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6"
              >
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <span className="rounded-lg bg-indigo-50 px-2.5 py-1 text-xs font-bold text-indigo-700">
                    Question {idx + 1}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${statusBadge.cls}`}
                  >
                    <StatusIcon className="h-3.5 w-3.5" />
                    {statusBadge.label}
                  </span>
                </div>

                <h3 className="text-base font-bold text-slate-900 sm:text-lg">{item.questionText}</h3>

                <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {OPTION_KEYS.map((key) => {
                    const isCorrectOpt = item.correctAnswer === key;
                    const isUserOpt = item.selectedAnswer === key;

                    let cardCls = 'border-slate-200 bg-slate-50/40 text-slate-700';
                    let badgeCls = 'bg-slate-200 text-slate-700';

                    if (isCorrectOpt) {
                      cardCls = 'border-emerald-300 bg-emerald-50 text-emerald-950';
                      badgeCls = 'bg-emerald-600 text-white';
                    } else if (isUserOpt && !item.isCorrect) {
                      cardCls = 'border-rose-300 bg-rose-50 text-rose-950';
                      badgeCls = 'bg-rose-600 text-white';
                    }

                    return (
                      <div
                        key={key}
                        className={`flex items-start gap-3 rounded-xl border p-3.5 text-sm ${cardCls}`}
                      >
                        <span
                          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${badgeCls}`}
                        >
                          {key}
                        </span>
                        <div className="flex-1">
                          <p className="font-medium leading-snug">{item.options?.[key]}</p>
                          <div className="mt-1 flex flex-wrap gap-2">
                            {isCorrectOpt && (
                              <span className="text-[11px] font-bold text-emerald-700">
                                Correct Answer
                              </span>
                            )}
                            {isUserOpt && (
                              <span
                                className={`text-[11px] font-bold ${
                                  item.isCorrect ? 'text-emerald-700' : 'text-rose-700'
                                }`}
                              >
                                Your Answer
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-4 text-xs font-semibold text-slate-600">
                  <span>
                    Your Selection:{' '}
                    <strong className="text-slate-900">
                      {item.selectedAnswer ? `Option ${item.selectedAnswer}` : 'Not answered'}
                    </strong>
                  </span>
                  <span>
                    Correct Answer:{' '}
                    <strong className="text-emerald-700">Option {item.correctAnswer}</strong>
                  </span>
                </div>

                {item.explanation && (
                  <div className="mt-3 flex items-start gap-2.5 rounded-xl border border-indigo-100 bg-indigo-50/60 p-3.5 text-xs leading-relaxed text-indigo-950">
                    <Info className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" />
                    <p>
                      <span className="font-bold">Explanation:</span> {item.explanation}
                    </p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
