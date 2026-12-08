const Question = require('../models/Question');
const TestAttempt = require('../models/TestAttempt');
const env = require('../config/env');
const { VALID_OPTIONS, isValidObjectId } = require('../utils/validators');
const {
  finalizeTestAttempt,
  finalizeExpiredAttemptIfNeeded,
} = require('../utils/testEvaluator');

const serializeAnswers = (answers) => {
  if (!answers) return {};
  if (answers instanceof Map) {
    return Object.fromEntries(answers.entries());
  }
  return { ...answers };
};

/**
 * Fetches questions in exact attempt order and strips ALL answer-related fields.
 */
const getOrderedSanitizedQuestions = async (questionIds) => {
  const docs = await Question.find({ _id: { $in: questionIds } })
    .select('_id questionText options')
    .lean();

  const byId = new Map(docs.map((q) => [q._id.toString(), q]));

  return questionIds
    .map((id) => byId.get(id.toString()))
    .filter(Boolean)
    .map((q) => ({
      _id: q._id,
      questionText: q.questionText,
      options: {
        A: q.options.A,
        B: q.options.B,
        C: q.options.C,
        D: q.options.D,
      },
    }));
};

const computeRemainingSeconds = (expiresAt, now = new Date()) =>
  Math.max(0, Math.floor((new Date(expiresAt).getTime() - now.getTime()) / 1000));

const getDashboardSummary = async (req, res, next) => {
  try {
    // Auto-finalize expired active attempt if present
    let activeAttempt = await TestAttempt.findOne({
      userId: req.user._id,
      status: 'in_progress',
    });

    if (activeAttempt) {
      const check = await finalizeExpiredAttemptIfNeeded(activeAttempt);
      if (check.expired) {
        activeAttempt = null;
      }
    }

    const finalizedAttempts = await TestAttempt.find({
      userId: req.user._id,
      status: { $in: ['completed', 'auto_submitted'] },
    })
      .sort({ submittedAt: -1, startedAt: -1 })
      .select(
        '_id startedAt submittedAt status totalQuestions score correctCount wrongCount unansweredCount percentage passed timeTaken'
      )
      .lean();

    const totalTestsAttempted = finalizedAttempts.length;
    const latestAttempt = finalizedAttempts[0] || null;
    const averagePercentage =
      totalTestsAttempted > 0
        ? Math.round(
            finalizedAttempts.reduce((acc, item) => acc + item.percentage, 0) /
              totalTestsAttempted
          )
        : 0;
    const averageScore =
      totalTestsAttempted > 0
        ? Number(
            (
              finalizedAttempts.reduce((acc, item) => acc + item.score, 0) /
              totalTestsAttempted
            ).toFixed(1)
          )
        : 0;

    const now = new Date();
    const activeSummary = activeAttempt
      ? {
          _id: activeAttempt._id,
          startedAt: activeAttempt.startedAt,
          expiresAt: activeAttempt.expiresAt,
          serverTime: now,
          remainingSeconds: computeRemainingSeconds(activeAttempt.expiresAt, now),
          answeredCount: Object.keys(serializeAnswers(activeAttempt.answers)).length,
          totalQuestions: activeAttempt.totalQuestions,
        }
      : null;

    return res.status(200).json({
      stats: {
        totalTestsAttempted,
        latestScore: latestAttempt ? latestAttempt.score : null,
        latestPercentage: latestAttempt ? latestAttempt.percentage : null,
        latestTotalQuestions: latestAttempt ? latestAttempt.totalQuestions : env.questionsPerTest,
        averageScore,
        averagePercentage,
      },
      recentHistory: finalizedAttempts.slice(0, 5),
      activeAttempt: activeSummary,
      examConfig: {
        totalQuestions: env.questionsPerTest,
        durationSeconds: env.testDurationSeconds,
        passingPercentage: env.passingPercentage,
      },
    });
  } catch (error) {
    return next(error);
  }
};

const startTest = async (req, res, next) => {
  try {
    // Check if user already has an in-progress attempt
    const existingActive = await TestAttempt.findOne({
      userId: req.user._id,
      status: 'in_progress',
    });

    if (existingActive) {
      const check = await finalizeExpiredAttemptIfNeeded(existingActive);
      if (!check.expired) {
        return res.status(409).json({
          message: 'You already have an active test in progress. Please resume or finish it first.',
          activeAttemptId: existingActive._id,
        });
      }
    }

    const totalQuestions = env.questionsPerTest;
    const sampledQuestions = await Question.aggregate([
      { $match: { isActive: true } },
      { $sample: { size: totalQuestions } },
      {
        $project: {
          _id: 1,
          questionText: 1,
          'options.A': 1,
          'options.B': 1,
          'options.C': 1,
          'options.D': 1,
        },
      },
    ]);

    if (sampledQuestions.length < totalQuestions) {
      return res.status(400).json({
        message: `Insufficient active questions in the database (${sampledQuestions.length}/${totalQuestions} required). Please contact an administrator.`,
      });
    }

    const startedAt = new Date();
    const expiresAt = new Date(startedAt.getTime() + env.testDurationSeconds * 1000);
    const questionIds = sampledQuestions.map((q) => q._id);

    let attempt;
    try {
      attempt = await TestAttempt.create({
        userId: req.user._id,
        questionIds,
        answers: {},
        startedAt,
        expiresAt,
        status: 'in_progress',
        totalQuestions,
        unansweredCount: totalQuestions,
        passingPercentage: env.passingPercentage,
      });
    } catch (createError) {
      if (createError.code === 11000) {
        const current = await TestAttempt.findOne({
          userId: req.user._id,
          status: 'in_progress',
        }).select('_id');
        return res.status(409).json({
          message: 'An active test attempt already exists.',
          activeAttemptId: current ? current._id : undefined,
        });
      }
      throw createError;
    }

    const now = new Date();
    const sanitizedQuestions = sampledQuestions.map((q) => ({
      _id: q._id,
      questionText: q.questionText,
      options: {
        A: q.options.A,
        B: q.options.B,
        C: q.options.C,
        D: q.options.D,
      },
    }));

    return res.status(201).json({
      message: 'Test started successfully.',
      attempt: {
        _id: attempt._id,
        startedAt: attempt.startedAt,
        expiresAt: attempt.expiresAt,
        serverTime: now,
        remainingSeconds: computeRemainingSeconds(attempt.expiresAt, now),
        status: attempt.status,
        totalQuestions: attempt.totalQuestions,
        answers: {},
      },
      questions: sanitizedQuestions,
    });
  } catch (error) {
    return next(error);
  }
};

const getActiveAttempt = async (req, res, next) => {
  try {
    const attempt = await TestAttempt.findOne({
      userId: req.user._id,
      status: 'in_progress',
    });

    if (!attempt) {
      return res.status(200).json({ activeAttempt: null, questions: [] });
    }

    const check = await finalizeExpiredAttemptIfNeeded(attempt);
    if (check.expired) {
      return res.status(200).json({
        activeAttempt: null,
        questions: [],
        autoSubmittedAttemptId: check.finalizedAttempt ? check.finalizedAttempt._id : attempt._id,
        message: 'Your active test timer expired and was automatically submitted.',
      });
    }

    const questions = await getOrderedSanitizedQuestions(attempt.questionIds);
    const now = new Date();

    return res.status(200).json({
      activeAttempt: {
        _id: attempt._id,
        startedAt: attempt.startedAt,
        expiresAt: attempt.expiresAt,
        serverTime: now,
        remainingSeconds: computeRemainingSeconds(attempt.expiresAt, now),
        status: attempt.status,
        totalQuestions: attempt.totalQuestions,
        answers: serializeAnswers(attempt.answers),
      },
      questions,
    });
  } catch (error) {
    return next(error);
  }
};

const getAttemptQuestions = async (req, res, next) => {
  try {
    const { attemptId } = req.params;
    const attempt = await TestAttempt.findById(attemptId);

    if (!attempt) {
      return res.status(404).json({ message: 'Test attempt not found.' });
    }
    if (!attempt.userId.equals(req.user._id)) {
      return res.status(403).json({ message: 'You do not have permission to access this test attempt.' });
    }

    if (attempt.status !== 'in_progress') {
      return res.status(409).json({
        message: 'This test attempt has already been submitted.',
        alreadySubmitted: true,
        attemptId: attempt._id,
      });
    }

    const check = await finalizeExpiredAttemptIfNeeded(attempt);
    if (check.expired) {
      return res.status(410).json({
        expired: true,
        attemptId: attempt._id,
        message: 'Test time has expired and your attempt was automatically submitted.',
      });
    }

    const questions = await getOrderedSanitizedQuestions(attempt.questionIds);
    const now = new Date();

    return res.status(200).json({
      attempt: {
        _id: attempt._id,
        startedAt: attempt.startedAt,
        expiresAt: attempt.expiresAt,
        serverTime: now,
        remainingSeconds: computeRemainingSeconds(attempt.expiresAt, now),
        status: attempt.status,
        totalQuestions: attempt.totalQuestions,
        answers: serializeAnswers(attempt.answers),
      },
      questions,
    });
  } catch (error) {
    return next(error);
  }
};

const saveAnswer = async (req, res, next) => {
  try {
    const { attemptId } = req.params;
    const { questionId, selectedOption } = req.body || {};

    if (!isValidObjectId(questionId)) {
      return res.status(400).json({ message: 'Invalid questionId.' });
    }
    if (!VALID_OPTIONS.includes(selectedOption)) {
      return res.status(400).json({ message: 'Selected option must be A, B, C, or D.' });
    }

    const attempt = await TestAttempt.findById(attemptId);
    if (!attempt) {
      return res.status(404).json({ message: 'Test attempt not found.' });
    }
    if (!attempt.userId.equals(req.user._id)) {
      return res.status(403).json({ message: 'You do not have permission to modify this attempt.' });
    }

    const belongsToAttempt = attempt.questionIds.some((id) => id.toString() === questionId);
    if (!belongsToAttempt) {
      return res.status(400).json({ message: 'Question does not belong to this test attempt.' });
    }

    if (attempt.status !== 'in_progress') {
      return res.status(409).json({
        message: 'Cannot modify answers after the test has been submitted.',
        alreadySubmitted: true,
        attemptId: attempt._id,
      });
    }

    const check = await finalizeExpiredAttemptIfNeeded(attempt);
    if (check.expired) {
      return res.status(409).json({
        expired: true,
        attemptId: attempt._id,
        message: 'Test time has expired. Your attempt has been automatically submitted.',
      });
    }

    const now = new Date();
    const updated = await TestAttempt.findOneAndUpdate(
      {
        _id: attemptId,
        userId: req.user._id,
        status: 'in_progress',
        expiresAt: { $gt: now },
      },
      {
        $set: { [`answers.${questionId}`]: selectedOption },
      },
      { new: true }
    );

    if (!updated) {
      // Attempt expired or submitted concurrently
      const latest = await TestAttempt.findById(attemptId);
      if (latest && latest.status === 'in_progress') {
        await finalizeExpiredAttemptIfNeeded(latest);
      }
      return res.status(409).json({
        expired: true,
        attemptId,
        message: 'Attempt is no longer active and cannot be updated.',
      });
    }

    const serialized = serializeAnswers(updated.answers);
    return res.status(200).json({
      message: 'Answer saved.',
      questionId,
      selectedOption,
      answeredCount: Object.keys(serialized).length,
      serverTime: now,
      remainingSeconds: computeRemainingSeconds(updated.expiresAt, now),
    });
  } catch (error) {
    return next(error);
  }
};

const submitTest = async (req, res, next) => {
  try {
    const { attemptId } = req.params;
    const attempt = await TestAttempt.findById(attemptId);

    if (!attempt) {
      return res.status(404).json({ message: 'Test attempt not found.' });
    }
    if (!attempt.userId.equals(req.user._id)) {
      return res.status(403).json({ message: 'You do not have permission to submit this test.' });
    }

    if (attempt.status !== 'in_progress') {
      return res.status(409).json({
        message: 'This test attempt has already been submitted.',
        alreadySubmitted: true,
        attemptId: attempt._id,
      });
    }

    const now = new Date();
    if (now.getTime() > attempt.expiresAt.getTime()) {
      // Reject late manual submission while safely auto-finalizing DB-saved answers
      await finalizeTestAttempt({
        attemptId: attempt._id,
        userId: req.user._id,
        targetStatus: 'auto_submitted',
      });
      return res.status(400).json({
        code: 'ATTEMPT_EXPIRED',
        expired: true,
        attemptId: attempt._id,
        message:
          'Submission rejected: test time has expired. Previously saved answers were automatically finalized.',
      });
    }

    const finalized = await finalizeTestAttempt({
      attemptId: attempt._id,
      userId: req.user._id,
      targetStatus: 'completed',
    });

    if (!finalized) {
      return res.status(409).json({
        message: 'This test attempt has already been submitted.',
        alreadySubmitted: true,
        attemptId: attempt._id,
      });
    }

    return res.status(200).json({
      message: 'Test submitted and evaluated successfully.',
      attemptId: finalized._id,
      status: finalized.status,
      score: finalized.score,
      percentage: finalized.percentage,
    });
  } catch (error) {
    return next(error);
  }
};

const autoSubmitTest = async (req, res, next) => {
  try {
    const { attemptId } = req.params;
    const attempt = await TestAttempt.findById(attemptId);

    if (!attempt) {
      return res.status(404).json({ message: 'Test attempt not found.' });
    }
    if (!attempt.userId.equals(req.user._id)) {
      return res.status(403).json({ message: 'You do not have permission to access this test.' });
    }

    if (attempt.status !== 'in_progress') {
      return res.status(409).json({
        message: 'This test attempt has already been finalized.',
        alreadySubmitted: true,
        attemptId: attempt._id,
        status: attempt.status,
      });
    }

    const now = new Date();
    // Allow 1.5s tolerance for network/client-clock synchronization at exact 00:00
    if (now.getTime() < attempt.expiresAt.getTime() - 1500) {
      return res.status(400).json({
        message: 'Cannot auto-submit before the server expiry time is reached.',
        remainingSeconds: computeRemainingSeconds(attempt.expiresAt, now),
      });
    }

    const finalized = await finalizeTestAttempt({
      attemptId: attempt._id,
      userId: req.user._id,
      targetStatus: 'auto_submitted',
    });

    if (!finalized) {
      return res.status(409).json({
        message: 'This test attempt has already been finalized.',
        alreadySubmitted: true,
        attemptId: attempt._id,
      });
    }

    return res.status(200).json({
      message: 'Time expired. Test automatically submitted by server.',
      attemptId: finalized._id,
      status: finalized.status,
      score: finalized.score,
      percentage: finalized.percentage,
    });
  } catch (error) {
    return next(error);
  }
};

const getTestResult = async (req, res, next) => {
  try {
    const { attemptId } = req.params;
    let attempt = await TestAttempt.findById(attemptId);

    if (!attempt) {
      return res.status(404).json({ message: 'Test attempt not found.' });
    }
    if (!attempt.userId.equals(req.user._id)) {
      return res.status(403).json({ message: 'You are not authorized to view this test result.' });
    }

    if (attempt.status === 'in_progress') {
      const check = await finalizeExpiredAttemptIfNeeded(attempt);
      if (check.expired && check.finalizedAttempt) {
        attempt = check.finalizedAttempt;
      } else {
        return res.status(403).json({
          message: 'Test results and correct answers are unavailable while the test is still in progress.',
        });
      }
    }

    if (attempt.status === 'submitting') {
      return res.status(409).json({
        message: 'Test evaluation is in progress. Please retry in a moment.',
      });
    }

    return res.status(200).json({
      result: {
        _id: attempt._id,
        status: attempt.status,
        startedAt: attempt.startedAt,
        expiresAt: attempt.expiresAt,
        submittedAt: attempt.submittedAt,
        totalQuestions: attempt.totalQuestions,
        correctCount: attempt.correctCount,
        wrongCount: attempt.wrongCount,
        unansweredCount: attempt.unansweredCount,
        score: attempt.score,
        percentage: attempt.percentage,
        passingPercentage: attempt.passingPercentage,
        passed: attempt.passed,
        timeTaken: attempt.timeTaken,
        evaluationDetails: attempt.evaluationDetails,
      },
    });
  } catch (error) {
    return next(error);
  }
};

const getTestHistory = async (req, res, next) => {
  try {
    // Ensure any expired attempt is finalized before listing history
    const active = await TestAttempt.findOne({
      userId: req.user._id,
      status: 'in_progress',
    });
    if (active) {
      await finalizeExpiredAttemptIfNeeded(active);
    }

    const history = await TestAttempt.find({
      userId: req.user._id,
      status: { $in: ['completed', 'auto_submitted'] },
    })
      .sort({ startedAt: -1 })
      .select(
        '_id startedAt submittedAt status totalQuestions score correctCount wrongCount unansweredCount percentage passingPercentage passed timeTaken'
      )
      .lean();

    return res.status(200).json({ history });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  getDashboardSummary,
  startTest,
  getActiveAttempt,
  getAttemptQuestions,
  saveAnswer,
  submitTest,
  autoSubmitTest,
  getTestResult,
  getTestHistory,
};
