export function QuestionNavPanel({
  questions,
  answers,
  currentIndex,
  onSelectQuestion,
}) {
  const answeredCount = questions.filter((q) => Boolean(answers[q._id])).length;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-slate-900">Question Navigator</h3>
        <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700">
          {answeredCount}/{questions.length} Answered
        </span>
      </div>

      <div className="grid grid-cols-5 gap-2.5">
        {questions.map((q, idx) => {
          const isAnswered = Boolean(answers[q._id]);
          const isCurrent = idx === currentIndex;

          let styleClasses = 'bg-slate-200 text-slate-700 hover:bg-slate-300';
          if (isAnswered) {
            styleClasses = 'bg-emerald-500 text-white hover:bg-emerald-600 shadow-sm shadow-emerald-600/20';
          }

          return (
            <button
              key={q._id}
              type="button"
              onClick={() => onSelectQuestion(idx)}
              aria-label={`Go to question ${idx + 1}${isAnswered ? ', answered' : ', unanswered'}`}
              aria-current={isCurrent ? 'step' : undefined}
              className={`flex h-11 w-full items-center justify-center rounded-xl text-sm font-bold transition ${styleClasses} ${
                isCurrent
                  ? 'ring-3 ring-indigo-600 ring-offset-2 ring-offset-white scale-105'
                  : ''
              }`}
            >
              {idx + 1}
            </button>
          );
        })}
      </div>

      <div className="space-y-2 border-t border-slate-100 pt-3 text-xs text-slate-600">
        <div className="flex items-center gap-2">
          <span className="h-3.5 w-3.5 rounded bg-emerald-500" />
          <span>Answered</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="h-3.5 w-3.5 rounded bg-slate-200" />
          <span>Unanswered</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="h-3.5 w-3.5 rounded border-2 border-indigo-600 bg-white" />
          <span>Current Question</span>
        </div>
      </div>
    </div>
  );
}
