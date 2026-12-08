import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Clock,
  FileQuestion,
  ShieldAlert,
  CheckCircle2,
  PlayCircle,
  ArrowLeft,
  AlertTriangle,
} from 'lucide-react';
import { testService } from '../services/testService';
import { extractErrorMessage } from '../services/api';
import { useToast } from '../hooks/useToast';
import { LoadingSpinner, PageLoader } from '../components/LoadingSpinner';
import { formatCountdown } from '../utils/formatters';

export function TestInstructionsPage() {
  const navigate = useNavigate();
  const toast = useToast();

  const [checking, setChecking] = useState(true);
  const [starting, setStarting] = useState(false);
  const [activeAttempt, setActiveAttempt] = useState(null);
  const [examConfig, setExamConfig] = useState({
    totalQuestions: 10,
    durationSeconds: 600,
    passingPercentage: 60,
  });

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const [activeRes, dashRes] = await Promise.all([
          testService.getActiveAttempt(),
          testService.getDashboard(),
        ]);
        if (!mounted) return;
        if (activeRes.autoSubmittedAttemptId) {
          toast.info('Your previous expired test was automatically submitted.');
        }
        setActiveAttempt(activeRes.activeAttempt || null);
        if (dashRes.examConfig) {
          setExamConfig(dashRes.examConfig);
        }
      } catch (err) {
        toast.error(extractErrorMessage(err, 'Unable to verify test status.'));
      } finally {
        if (mounted) setChecking(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [toast]);

  const handleStartTest = async () => {
    setStarting(true);
    try {
      const data = await testService.startTest();
      toast.success('Test started! Good luck.');
      navigate(`/test/active/${data.attempt._id}`, {
        state: { initialAttempt: data.attempt, initialQuestions: data.questions },
      });
    } catch (err) {
      const existingId = err?.response?.data?.activeAttemptId;
      if (existingId) {
        toast.warning('Resuming your active test attempt.');
        navigate(`/test/active/${existingId}`);
        return;
      }
      toast.error(extractErrorMessage(err, 'Could not start test.'));
    } finally {
      setStarting(false);
    }
  };

  if (checking) {
    return <PageLoader message="Preparing exam instructions..." />;
  }

  const rules = [
    {
      icon: FileQuestion,
      title: `${examConfig.totalQuestions} Multiple-Choice Questions`,
      desc: 'Questions are dynamically loaded from the server, displayed one at a time with four options (A–D).',
    },
    {
      icon: Clock,
      title: `${Math.round(examConfig.durationSeconds / 60)}-Minute Server-Authoritative Timer`,
      desc: 'The timer is tracked on the backend. Refreshing or closing the browser will not pause or reset the countdown.',
    },
    {
      icon: CheckCircle2,
      title: 'Instant Answer Saving & Navigation',
      desc: 'Move freely with Next, Previous, or the question navigator. Every selected option is saved immediately.',
    },
    {
      icon: ShieldAlert,
      title: 'Automatic Timeout & Single Submission',
      desc: 'Your attempt automatically submits when time reaches 00:00. Once submitted, answers are locked and evaluated.',
    },
  ];

  return (
    <div className="animate-fade-in mx-auto max-w-3xl space-y-6">
      <Link
        to="/dashboard"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-indigo-600"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Dashboard
      </Link>

      <div className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-sm">
        <div className="bg-gradient-to-r from-indigo-600 via-purple-600 to-violet-700 px-6 py-7 text-white sm:px-8">
          <p className="text-xs font-semibold uppercase tracking-wider text-indigo-100">
            Assessment Guidelines
          </p>
          <h1 className="mt-1.5 text-2xl font-extrabold sm:text-3xl">
            Read Instructions Before Starting
          </h1>
          <p className="mt-1.5 text-sm text-indigo-100">
            Passing threshold: <span className="font-bold text-white">{examConfig.passingPercentage}%</span> • Total Marks:{' '}
            <span className="font-bold text-white">{examConfig.totalQuestions}</span>
          </p>
        </div>

        <div className="space-y-6 p-6 sm:p-8">
          {activeAttempt && (
            <div className="flex flex-col gap-4 rounded-2xl border border-amber-200 bg-amber-50 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
                <div>
                  <h3 className="text-sm font-bold text-amber-900">Active Test Already In Progress</h3>
                  <p className="mt-0.5 text-xs text-amber-800">
                    Remaining time: {formatCountdown(activeAttempt.remainingSeconds)}. You must complete
                    or submit your active attempt before starting a new one.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => navigate(`/test/active/${activeAttempt._id}`)}
                className="shrink-0 rounded-xl bg-amber-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-amber-700"
              >
                Resume Active Test
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {rules.map(({ icon: Icon, title, desc }) => (
              <div
                key={title}
                className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-100 text-indigo-600">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-3 text-sm font-bold text-slate-900">{title}</h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">{desc}</p>
              </div>
            ))}
          </div>

          <div className="flex flex-col-reverse items-center justify-between gap-3 border-t border-slate-100 pt-5 sm:flex-row">
            <p className="text-xs text-slate-500">
              By clicking Start Test, your 10-minute server countdown begins immediately.
            </p>
            {!activeAttempt && (
              <button
                type="button"
                onClick={handleStartTest}
                disabled={starting}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 px-6 py-3 text-sm font-bold text-white shadow-md shadow-indigo-600/20 transition hover:from-indigo-700 hover:to-purple-700 disabled:opacity-60 sm:w-auto"
              >
                {starting ? (
                  <>
                    <LoadingSpinner size="sm" className="text-white" />
                    Starting Exam...
                  </>
                ) : (
                  <>
                    <PlayCircle className="h-4 w-4" />
                    Start Test Now
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
