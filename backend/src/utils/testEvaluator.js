const Question = require('../models/Question');
const TestAttempt = require('../models/TestAttempt');
const env = require('../config/env');

/**
 * Atomically transitions an in-progress attempt to completed or auto_submitted.
 * Uses MongoDB single-document atomic findOneAndUpdate lock (`in_progress` -> `submitting`)
 * so duplicate/concurrent submissions can NEVER both succeed.
 */
async function finalizeTestAttempt({ attemptId, userId = null, targetStatus = 'completed' }) {
  const filter = {
    _id: attemptId,
    status: 'in_progress',
  };
  if (userId) {
    filter.userId = userId;
  }

  // Step 1: Atomically claim ownership of the finalization transition
  const lockedAttempt = await TestAttempt.findOneAndUpdate(
    filter,
    { $set: { status: 'submitting' } },
    { new: true }
  );

  if (!lockedAttempt) {
    return null;
  }

  try {
    const now = new Date();
    const isTimeout = targetStatus === 'auto_submitted';
    const effectiveSubmittedAt = isTimeout
      ? new Date(Math.min(now.getTime(), lockedAttempt.expiresAt.getTime()))
      : now;

    const rawTimeTaken = Math.round(
      (effectiveSubmittedAt.getTime() - lockedAttempt.startedAt.getTime()) / 1000
    );
    const maxSeconds = Math.round(
      (lockedAttempt.expiresAt.getTime() - lockedAttempt.startedAt.getTime()) / 1000
    );
    const timeTaken = Math.max(0, Math.min(maxSeconds, rawTimeTaken));

    // Fetch full question documents WITH correctAnswer (server-side only)
    const questions = await Question.find({
      _id: { $in: lockedAttempt.questionIds },
    }).lean();

    const questionMap = new Map(questions.map((q) => [q._id.toString(), q]));

    let correctCount = 0;
    let wrongCount = 0;
    let unansweredCount = 0;

    const answersMap =
      lockedAttempt.answers instanceof Map
        ? lockedAttempt.answers
        : new Map(Object.entries(lockedAttempt.answers || {}));

    const evaluationDetails = [];

    for (const qId of lockedAttempt.questionIds) {
      const qKey = qId.toString();
      const question = questionMap.get(qKey);
      if (!question) continue;

      const selectedAnswer = answersMap.get(qKey) || null;
      const isUnanswered = !selectedAnswer;
      const isCorrect = !isUnanswered && selectedAnswer === question.correctAnswer;

      if (isUnanswered) {
        unansweredCount += 1;
      } else if (isCorrect) {
        correctCount += 1;
      } else {
        wrongCount += 1;
      }

      evaluationDetails.push({
        questionId: question._id,
        questionText: question.questionText,
        options: question.options,
        selectedAnswer,
        correctAnswer: question.correctAnswer,
        explanation: question.explanation || '',
        isCorrect,
        isUnanswered,
      });
    }

    const totalQuestions = evaluationDetails.length || lockedAttempt.questionIds.length || 10;
    const score = correctCount;
    const percentage = totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;
    const passingPercentage = lockedAttempt.passingPercentage || env.passingPercentage;
    const passed = percentage >= passingPercentage;

    const finalized = await TestAttempt.findByIdAndUpdate(
      lockedAttempt._id,
      {
        $set: {
          status: targetStatus,
          submittedAt: effectiveSubmittedAt,
          totalQuestions,
          score,
          correctCount,
          wrongCount,
          unansweredCount,
          percentage,
          passingPercentage,
          passed,
          timeTaken,
          evaluationDetails,
        },
      },
      { new: true }
    );

    return finalized;
  } catch (err) {
    // Roll back lock if an unexpected DB error occurred before completion
    await TestAttempt.findOneAndUpdate(
      { _id: lockedAttempt._id, status: 'submitting' },
      { $set: { status: 'in_progress' } }
    ).catch(() => {});
    throw err;
  }
}

/**
 * Checks if an in-progress attempt has expired and finalizes it automatically.
 */
async function finalizeExpiredAttemptIfNeeded(attempt) {
  if (!attempt || attempt.status !== 'in_progress') {
    return { expired: false, finalizedAttempt: null };
  }
  const now = new Date();
  if (now.getTime() < attempt.expiresAt.getTime()) {
    return { expired: false, finalizedAttempt: null };
  }

  const finalized = await finalizeTestAttempt({
    attemptId: attempt._id,
    userId: attempt.userId,
    targetStatus: 'auto_submitted',
  });

  if (finalized) {
    return { expired: true, finalizedAttempt: finalized };
  }

  // Another concurrent request may have finalized it right before us
  const latest = await TestAttempt.findById(attempt._id);
  return { expired: true, finalizedAttempt: latest };
}

/**
 * Background sweeper: automatically finalizes any expired in-progress attempts.
 */
async function sweepExpiredAttempts() {
  const now = new Date();
  const expiredAttempts = await TestAttempt.find({
    status: 'in_progress',
    expiresAt: { $lte: now },
  })
    .select('_id userId')
    .limit(50)
    .lean();

  for (const item of expiredAttempts) {
    await finalizeTestAttempt({
      attemptId: item._id,
      userId: item.userId,
      targetStatus: 'auto_submitted',
    }).catch((err) => {
      console.error(`[Sweeper] Failed to finalize expired attempt ${item._id}:`, err.message);
    });
  }
}

module.exports = {
  finalizeTestAttempt,
  finalizeExpiredAttemptIfNeeded,
  sweepExpiredAttempts,
};
