import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronRight,
  Send,
  LayoutGrid,
  X,
  CheckCircle2,
  Check,
  Loader2,
} from 'lucide-react';
import { testService } from '../services/testService';
import { extractErrorMessage } from '../services/api';
import { useToast } from '../hooks/useToast';
import { useCountdown } from '../hooks/useCountdown';
import { ExamLayout } from '../layouts/ExamLayout';
import { TimerBadge } from '../components/TimerBadge';
import { QuestionNavPanel } from '../components/QuestionNavPanel';
import { ConfirmModal } from '../components/ConfirmModal';
import { PageLoader } from '../components/LoadingSpinner';

const OPTION_KEYS = ['A', 'B', 'C', 'D'];

export function ActiveTestPage() {
  const { attemptId } = useParams();
  const navigate = useNavigate();
  const toast = useToast();

  const [loading, setLoading] = useState(true);
  const [attempt, setAttempt] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState({});
  const [currentIndex, setCurrentIndex] = useState(0);
  const [saveStatus, setSaveStatus] = useState('idle'); // idle | saving | saved
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const submittingRef = useRef(false);
  const pendingSavePromiseRef = useRef(Promise.resolve());

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const data = await testService.getAttemptQuestions(attemptId);
        if (!mounted) return;
        setAttempt(data.attempt);
        setQuestions(data.questions || []);
        setAnswers(data.attempt?.answers || {});
      } catch (err) {
        if (!mounted) return;
        const status = err?.response?.status;
        const respData = err?.response?.data;
        if (respData?.alreadySubmitted || respData?.expired || status === 410 || status === 409) {
          toast.info(respData?.message || 'This test has already been finalized.');
          navigate(`/test/result/${attemptId}`, { replace: true });
          return;
        }
        toast.error(extractErrorMessage(err, 'Unable to load active test.'));
        navigate('/dashboard', { replace: true });
      } finally {
        if (mounted) setLoading(false);
      }
    })();

    return () => {
      mounted = false;
    };
  }, [attemptId, navigate, toast]);

  const handleAutoExpire = useCallback(async () => {
    if (submittingRef.current) return;
    submittingRef.current = true;
    setSubmitting(true);
    setConfirmOpen(false);

    try {
      await pendingSavePromiseRef.current.catch(() => {});
      await testService.autoSubmitTest(attemptId);
      toast.warning('Time is up! Your test was automatically submitted.');
      navigate(`/test/result/${attemptId}`, { replace: true });
    } catch (err) {
      const respData = err?.response?.data;
      if (respData?.alreadySubmitted || err?.response?.status === 409) {
        toast.info('Time is up! Viewing your finalized test result.');
        navigate(`/test/result/${attemptId}`, { replace: true });
        return;
      }
      submittingRef.current = false;
      setSubmitting(false);
      toast.error(extractErrorMessage(err, 'Failed to finalize expired test.'));
    }
  }, [attemptId, navigate, toast]);

  const { remainingSeconds, isUrgent } = useCountdown({
    expiresAt: attempt?.expiresAt,
    serverTime: attempt?.serverTime,
    enabled: Boolean(attempt) && !loading,
    onExpire: handleAutoExpire,
  });

  const handleSelectOption = (questionId, optionKey) => {
    if (submittingRef.current) return;
    const previousOption = answers[questionId];

    setAnswers((prev) => ({ ...prev, [questionId]: optionKey }));
    setSaveStatus('saving');

    const savePromise = testService
      .saveAnswer(attemptId, questionId, optionKey)
      .then((res) => {
        setSaveStatus('saved');
        if (res.serverTime && attempt?.expiresAt) {
          setAttempt((prev) => (prev ? { ...prev, serverTime: res.serverTime } : prev));
        }
      })
      .catch((err) => {
        const respData = err?.response?.data;
        if (respData?.expired || respData?.alreadySubmitted) {
          toast.warning(respData.message || 'Test has ended.');
          navigate(`/test/result/${attemptId}`, { replace: true });
          return;
        }
        setSaveStatus('idle');
        setAnswers((prev) => {
          const copy = { ...prev };
          if (previousOption) {
            copy[questionId] = previousOption;
          } else {
            delete copy[questionId];
          }
          return copy;
        });
        toast.error(extractErrorMessage(err, 'Could not save answer. Please check your connection.'));
      });

    pendingSavePromiseRef.current = savePromise;
  };

  const handleManualSubmit = async () => {
    if (submittingRef.current) return;
    submittingRef.current = true;
    setSubmitting(true);

    try {
      await pendingSavePromiseRef.current.catch(() => {});
      await testService.submitTest(attemptId);
      toast.success('Test submitted successfully!');
      navigate(`/test/result/${attemptId}`, { replace: true });
    } catch (err) {
      const respData = err?.response?.data;
      if (respData?.alreadySubmitted || respData?.expired || respData?.code === 'ATTEMPT_EXPIRED') {
        toast.info(respData?.message || 'Test has been finalized.');
        navigate(`/test/result/${attemptId}`, { replace: true });
        return;
      }
      submittingRef.current = false;
      setSubmitting(false);
      toast.error(extractErrorMessage(err, 'Failed to submit test.'));
    }
  };

  if (loading || !attempt || questions.length === 0) {
    return <PageLoader message="Loading your exam questions..." />;
  }

  const currentQuestion = questions[currentIndex];
  const answeredCount = questions.filter((q) => Boolean(answers[q._id])).length;
  const unansweredCount = questions.length - answeredCount;
  const progressPercent = Math.round((answeredCount / questions.length) * 100);
  const selectedForCurrent = answers[currentQuestion._id] || null;

  const headerContent = (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
            Active Assessment
          </p>
          <p className="text-sm font-bold text-slate-900 sm:text-base">
            Question {currentIndex + 1} of {questions.length}
          </p>
        </div>

        <span className="hidden items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700 sm:inline-flex">
          {answeredCount}/{questions.length} Answered
        </span>

        {saveStatus === 'saving' && (
          <span className="hidden items-center gap-1 text-xs font-medium text-slate-500 md:inline-flex">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            Saving...
          </span>
        )}
        {saveStatus === 'saved' && (
          <span className="hidden items-center gap-1 text-xs font-medium text-emerald-600 md:inline-flex">
            <Check className="h-3.5 w-3.5" />
            Saved
          </span>
        )}
      </div>

      <div className="flex items-center gap-2 sm:gap-3">
        <TimerBadge remainingSeconds={remainingSeconds} isUrgent={isUrgent} />

        <button
          type="button"
          onClick={() => setMobileNavOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 lg:hidden"
          aria-label="Open question navigator"
        >
          <LayoutGrid className="h-4 w-4 text-indigo-600" />
          <span>
            {answeredCount}/{questions.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setConfirmOpen(true)}
          disabled={submitting}
          className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 px-3.5 py-2 text-xs font-bold text-white shadow-sm transition hover:from-indigo-700 hover:to-purple-700 disabled:opacity-60 sm:px-4 sm:text-sm"
        >
          <Send className="h-3.5 w-3.5" />
          <span>Submit</span>
        </button>
      </div>
    </div>
  );

  return (
    <ExamLayout header={headerContent}>
      {/* Progress bar */}
      <div className="mb-6">
        <div className="mb-1.5 flex items-center justify-between text-xs font-semibold text-slate-600">
          <span>
            Progress: {answeredCount}/{questions.length} answered
          </span>
          <span>{progressPercent}%</span>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
          <div
            className="h-full rounded-full bg-gradient-to-r from-indigo-600 to-purple-600 transition-all duration-300"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Main Question Card */}
        <section className="lg:col-span-8">
          <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-8">
            <div className="mb-5 flex items-center justify-between gap-3">
              <span className="inline-flex items-center rounded-lg bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-700">
                Question {currentIndex + 1}
              </span>
              {selectedForCurrent ? (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600">
                  <CheckCircle2 className="h-4 w-4" />
                  Option {selectedForCurrent} selected
                </span>
              ) : (
                <span className="text-xs font-medium text-slate-400">Not answered yet</span>
              )}
            </div>

            <h2 className="text-lg font-bold leading-relaxed text-slate-900 sm:text-xl">
              {currentQuestion.questionText}
            </h2>

            <div className="mt-6 space-y-3">
              {OPTION_KEYS.map((key) => {
                const isSelected = selectedForCurrent === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => handleSelectOption(currentQuestion._id, key)}
                    disabled={submitting}
                    className={`group flex w-full items-start gap-3.5 rounded-2xl border p-4 text-left transition sm:p-4.5 ${
                      isSelected
                        ? 'border-indigo-600 bg-indigo-50/70 ring-2 ring-indigo-600/20'
                        : 'border-slate-200 bg-white hover:border-indigo-300 hover:bg-slate-50'
                    }`}
                  >
                    <span
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-sm font-bold transition ${
                        isSelected
                          ? 'bg-indigo-600 text-white'
                          : 'bg-slate-100 text-slate-700 group-hover:bg-indigo-100 group-hover:text-indigo-700'
                      }`}
                    >
                      {key}
                    </span>
                    <span className="pt-1 text-sm font-medium leading-relaxed text-slate-800 sm:text-base">
                      {currentQuestion.options[key]}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Prev / Next Navigation */}
            <div className="mt-8 flex items-center justify-between gap-3 border-t border-slate-100 pt-5">
              <button
                type="button"
                onClick={() => setCurrentIndex((idx) => Math.max(0, idx - 1))}
                disabled={currentIndex === 0}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45"
              >
                <ChevronLeft className="h-4 w-4" />
                Previous
              </button>

              {currentIndex < questions.length - 1 ? (
                <button
                  type="button"
                  onClick={() => setCurrentIndex((idx) => Math.min(questions.length - 1, idx + 1))}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
                >
                  Next
                  <ChevronRight className="h-4 w-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmOpen(true)}
                  disabled={submitting}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:from-indigo-700 hover:to-purple-700"
                >
                  <Send className="h-4 w-4" />
                  Submit Test
                </button>
              )}
            </div>
          </div>
        </section>

        {/* Desktop Question Navigator */}
        <aside className="hidden lg:col-span-4 lg:block">
          <div className="sticky top-24 space-y-5 rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm">
            <QuestionNavPanel
              questions={questions}
              answers={answers}
              currentIndex={currentIndex}
              onSelectQuestion={(idx) => setCurrentIndex(idx)}
            />

            <button
              type="button"
              onClick={() => setConfirmOpen(true)}
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 px-4 py-3 text-sm font-bold text-white shadow-md shadow-indigo-600/20 transition hover:from-indigo-700 hover:to-purple-700 disabled:opacity-60"
            >
              <Send className="h-4 w-4" />
              Submit Test
            </button>
          </div>
        </aside>
      </div>

      {/* Mobile Collapsible Question Navigator Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/50 backdrop-blur-xs lg:hidden">
          <div className="flex h-full w-full max-w-xs flex-col justify-between bg-white p-5 shadow-2xl">
            <div className="space-y-5 overflow-y-auto">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h3 className="text-base font-bold text-slate-900">Questions</h3>
                <button
                  type="button"
                  onClick={() => setMobileNavOpen(false)}
                  className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
                  aria-label="Close navigator"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <QuestionNavPanel
                questions={questions}
                answers={answers}
                currentIndex={currentIndex}
                onSelectQuestion={(idx) => {
                  setCurrentIndex(idx);
                  setMobileNavOpen(false);
                }}
              />
            </div>

            <button
              type="button"
              onClick={() => {
                setMobileNavOpen(false);
                setConfirmOpen(true);
              }}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 px-4 py-3 text-sm font-bold text-white"
            >
              <Send className="h-4 w-4" />
              Submit Test
            </button>
          </div>
        </div>
      )}

      {/* Submit Confirmation Modal */}
      <ConfirmModal
        isOpen={confirmOpen}
        title="Submit your test?"
        description="Once submitted, your answers are locked and immediately evaluated by the server."
        confirmLabel="Confirm & Submit"
        cancelLabel="Review Answers"
        loading={submitting}
        onConfirm={handleManualSubmit}
        onCancel={() => setConfirmOpen(false)}
      >
        <div className="grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-3.5 text-center">
          <div>
            <p className="text-xl font-extrabold text-emerald-600">{answeredCount}</p>
            <p className="text-xs font-medium text-slate-600">Answered</p>
          </div>
          <div>
            <p className="text-xl font-extrabold text-amber-600">{unansweredCount}</p>
            <p className="text-xs font-medium text-slate-600">Unanswered</p>
          </div>
        </div>
      </ConfirmModal>
    </ExamLayout>
  );
}
