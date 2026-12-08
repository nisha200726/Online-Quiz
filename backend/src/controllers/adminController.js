const User = require('../models/User');
const Question = require('../models/Question');
const TestAttempt = require('../models/TestAttempt');
const { validateQuestionPayload } = require('../utils/validators');

const getAdminStats = async (_req, res, next) => {
  try {
    const [
      totalUsers,
      totalQuestions,
      activeQuestions,
      totalAttempts,
      aggregateStats,
      recentAttempts,
    ] = await Promise.all([
      User.countDocuments(),
      Question.countDocuments(),
      Question.countDocuments({ isActive: true }),
      TestAttempt.countDocuments({ status: { $in: ['completed', 'auto_submitted'] } }),
      TestAttempt.aggregate([
        { $match: { status: { $in: ['completed', 'auto_submitted'] } } },
        {
          $group: {
            _id: null,
            averageScore: { $avg: '$score' },
            averagePercentage: { $avg: '$percentage' },
            passedCount: {
              $sum: { $cond: [{ $eq: ['$passed', true] }, 1, 0] },
            },
          },
        },
      ]),
      TestAttempt.find({ status: { $in: ['completed', 'auto_submitted'] } })
        .sort({ submittedAt: -1 })
        .limit(8)
        .populate('userId', 'name email')
        .select('_id userId score totalQuestions percentage passed status submittedAt timeTaken')
        .lean(),
    ]);

    const summary = aggregateStats[0] || {
      averageScore: 0,
      averagePercentage: 0,
      passedCount: 0,
    };

    const passRate =
      totalAttempts > 0 ? Math.round((summary.passedCount / totalAttempts) * 100) : 0;

    return res.status(200).json({
      stats: {
        totalUsers,
        totalQuestions,
        activeQuestions,
        totalAttempts,
        averageScore: Number((summary.averageScore || 0).toFixed(1)),
        averagePercentage: Math.round(summary.averagePercentage || 0),
        passRate,
      },
      recentAttempts,
    });
  } catch (error) {
    return next(error);
  }
};

const getAllQuestions = async (req, res, next) => {
  try {
    const { search = '', status = 'all' } = req.query;
    const filter = {};

    if (status === 'active') {
      filter.isActive = true;
    } else if (status === 'inactive') {
      filter.isActive = false;
    }

    if (typeof search === 'string' && search.trim()) {
      const escaped = search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      filter.questionText = { $regex: escaped, $options: 'i' };
    }

    const questions = await Question.find(filter).sort({ createdAt: -1 }).lean();
    return res.status(200).json({ questions });
  } catch (error) {
    return next(error);
  }
};

const getQuestionById = async (req, res, next) => {
  try {
    const question = await Question.findById(req.params.id).lean();
    if (!question) {
      return res.status(404).json({ message: 'Question not found.' });
    }
    return res.status(200).json({ question });
  } catch (error) {
    return next(error);
  }
};

const createQuestion = async (req, res, next) => {
  try {
    const validation = validateQuestionPayload(req.body || {});
    if (!validation.valid) {
      return res.status(400).json({
        message: validation.errors[0],
        errors: validation.errors,
      });
    }

    const question = await Question.create(validation.sanitized);
    return res.status(201).json({
      message: 'Question created successfully.',
      question,
    });
  } catch (error) {
    return next(error);
  }
};

const updateQuestion = async (req, res, next) => {
  try {
    const validation = validateQuestionPayload(req.body || {});
    if (!validation.valid) {
      return res.status(400).json({
        message: validation.errors[0],
        errors: validation.errors,
      });
    }

    const question = await Question.findByIdAndUpdate(
      req.params.id,
      { $set: validation.sanitized },
      { new: true, runValidators: true }
    );

    if (!question) {
      return res.status(404).json({ message: 'Question not found.' });
    }

    return res.status(200).json({
      message: 'Question updated successfully.',
      question,
    });
  } catch (error) {
    return next(error);
  }
};

const deleteQuestion = async (req, res, next) => {
  try {
    const { id } = req.params;

    const inActiveAttempt = await TestAttempt.exists({
      status: 'in_progress',
      questionIds: id,
    });

    if (inActiveAttempt) {
      return res.status(409).json({
        message:
          'This question is currently part of an active in-progress test. Mark it inactive instead or wait until the attempt finishes.',
      });
    }

    const deleted = await Question.findByIdAndDelete(id);
    if (!deleted) {
      return res.status(404).json({ message: 'Question not found.' });
    }

    return res.status(200).json({ message: 'Question deleted successfully.' });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  getAdminStats,
  getAllQuestions,
  getQuestionById,
  createQuestion,
  updateQuestion,
  deleteQuestion,
};
