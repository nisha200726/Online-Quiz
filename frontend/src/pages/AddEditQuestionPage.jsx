import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Save } from 'lucide-react';
import { adminService } from '../services/adminService';
import { extractErrorMessage } from '../services/api';
import { useToast } from '../hooks/useToast';
import { LoadingSpinner, PageLoader } from '../components/LoadingSpinner';

const OPTION_KEYS = ['A', 'B', 'C', 'D'];

export function AddEditQuestionPage() {
  const { id } = useParams();
  const isEditing = Boolean(id);
  const navigate = useNavigate();
  const toast = useToast();

  const [loading, setLoading] = useState(isEditing);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const [questionText, setQuestionText] = useState('');
  const [options, setOptions] = useState({ A: '', B: '', C: '', D: '' });
  const [correctAnswer, setCorrectAnswer] = useState('A');
  const [explanation, setExplanation] = useState('');
  const [isActive, setIsActive] = useState(true);

  useEffect(() => {
    if (!isEditing) return;
    let mounted = true;
    (async () => {
      try {
        const data = await adminService.getQuestionById(id);
        if (!mounted) return;
        const q = data.question;
        setQuestionText(q.questionText || '');
        setOptions({
          A: q.options?.A || '',
          B: q.options?.B || '',
          C: q.options?.C || '',
          D: q.options?.D || '',
        });
        setCorrectAnswer(q.correctAnswer || 'A');
        setExplanation(q.explanation || '');
        setIsActive(Boolean(q.isActive));
      } catch (err) {
        toast.error(extractErrorMessage(err, 'Failed to load question.'));
        navigate('/admin/questions', { replace: true });
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [id, isEditing, navigate, toast]);

  const handleOptionChange = (key, value) => {
    setOptions((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (questionText.trim().length < 5) {
      setError('Question text must be at least 5 characters.');
      return;
    }

    for (const key of OPTION_KEYS) {
      if (!options[key].trim()) {
        setError(`Option ${key} is required.`);
        return;
      }
    }

    if (!OPTION_KEYS.includes(correctAnswer)) {
      setError('Please select a valid correct answer (A, B, C, or D).');
      return;
    }

    const payload = {
      questionText: questionText.trim(),
      options: {
        A: options.A.trim(),
        B: options.B.trim(),
        C: options.C.trim(),
        D: options.D.trim(),
      },
      correctAnswer,
      explanation: explanation.trim(),
      isActive,
    };

    setSubmitting(true);
    try {
      if (isEditing) {
        await adminService.updateQuestion(id, payload);
        toast.success('Question updated successfully.');
      } else {
        await adminService.createQuestion(payload);
        toast.success('Question created successfully.');
      }
      navigate('/admin/questions');
    } catch (err) {
      const msg = extractErrorMessage(err, 'Failed to save question.');
      setError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <PageLoader message="Loading question details..." />;
  }

  return (
    <div className="animate-fade-in mx-auto max-w-3xl space-y-6">
      <Link
        to="/admin/questions"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-indigo-600"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Manage Questions
      </Link>

      <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm sm:p-8">
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
          {isEditing ? 'Edit Question' : 'Add New Question'}
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          {isEditing
            ? 'Update the question prompt, choices, or official answer key.'
            : 'Create a new multiple-choice question for the examination pool.'}
        </p>

        {error && (
          <div className="mt-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          <div>
            <label htmlFor="q-text" className="mb-1.5 block text-sm font-semibold text-slate-700">
              Question Text
            </label>
            <textarea
              id="q-text"
              rows={3}
              value={questionText}
              onChange={(e) => setQuestionText(e.target.value)}
              placeholder="Enter the question prompt..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50/50 p-3.5 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-3 focus:ring-indigo-500/15"
              required
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {OPTION_KEYS.map((key) => (
              <div key={key}>
                <label
                  htmlFor={`opt-${key}`}
                  className="mb-1.5 block text-sm font-semibold text-slate-700"
                >
                  Option {key}
                </label>
                <input
                  id={`opt-${key}`}
                  type="text"
                  value={options[key]}
                  onChange={(e) => handleOptionChange(key, e.target.value)}
                  placeholder={`Enter option ${key}`}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-3 focus:ring-indigo-500/15"
                  required
                />
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="correct-ans"
                className="mb-1.5 block text-sm font-semibold text-slate-700"
              >
                Correct Answer
              </label>
              <select
                id="correct-ans"
                value={correctAnswer}
                onChange={(e) => setCorrectAnswer(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm font-semibold text-slate-900 outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-3 focus:ring-indigo-500/15"
              >
                {OPTION_KEYS.map((key) => (
                  <option key={key} value={key}>
                    Option {key}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-end">
              <label className="flex w-full cursor-pointer items-center justify-between rounded-xl border border-slate-200 bg-slate-50/50 px-4 py-2.5">
                <span className="text-sm font-semibold text-slate-700">Active in Test Pool</span>
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                />
              </label>
            </div>
          </div>

          <div>
            <label
              htmlFor="q-explanation"
              className="mb-1.5 block text-sm font-semibold text-slate-700"
            >
              Explanation <span className="font-normal text-slate-400">(Optional)</span>
            </label>
            <textarea
              id="q-explanation"
              rows={2}
              value={explanation}
              onChange={(e) => setExplanation(e.target.value)}
              placeholder="Briefly explain why the correct option is right (shown only after submission)..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50/50 p-3.5 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-3 focus:ring-indigo-500/15"
            />
          </div>

          <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end">
            <Link
              to="/admin/questions"
              className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 px-6 py-2.5 text-sm font-bold text-white shadow-md shadow-indigo-600/20 transition hover:from-indigo-700 hover:to-purple-700 disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <LoadingSpinner size="sm" className="text-white" />
                  Saving...
                </>
              ) : (
                <>
                  <Save className="h-4 w-4" />
                  {isEditing ? 'Update Question' : 'Create Question'}
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
