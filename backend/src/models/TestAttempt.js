const mongoose = require('mongoose');

const evaluationItemSchema = new mongoose.Schema(
  {
    questionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Question',
      required: true,
    },
    questionText: { type: String, required: true },
    options: {
      A: { type: String, required: true },
      B: { type: String, required: true },
      C: { type: String, required: true },
      D: { type: String, required: true },
    },
    selectedAnswer: {
      type: String,
      enum: ['A', 'B', 'C', 'D', null],
      default: null,
    },
    correctAnswer: {
      type: String,
      enum: ['A', 'B', 'C', 'D'],
      required: true,
    },
    explanation: { type: String, default: '' },
    isCorrect: { type: Boolean, required: true },
    isUnanswered: { type: Boolean, required: true },
  },
  { _id: false }
);

const testAttemptSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    questionIds: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Question',
        required: true,
      },
    ],
    answers: {
      type: Map,
      of: {
        type: String,
        enum: ['A', 'B', 'C', 'D'],
      },
      default: {},
    },
    startedAt: {
      type: Date,
      required: true,
    },
    expiresAt: {
      type: Date,
      required: true,
    },
    submittedAt: {
      type: Date,
      default: null,
    },
    status: {
      type: String,
      enum: ['in_progress', 'submitting', 'completed', 'auto_submitted'],
      default: 'in_progress',
      index: true,
    },
    totalQuestions: {
      type: Number,
      default: 10,
    },
    score: {
      type: Number,
      default: 0,
    },
    correctCount: {
      type: Number,
      default: 0,
    },
    wrongCount: {
      type: Number,
      default: 0,
    },
    unansweredCount: {
      type: Number,
      default: 10,
    },
    percentage: {
      type: Number,
      default: 0,
    },
    passingPercentage: {
      type: Number,
      default: 60,
    },
    passed: {
      type: Boolean,
      default: false,
    },
    timeTaken: {
      type: Number,
      default: 0,
    },
    evaluationDetails: {
      type: [evaluationItemSchema],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

// Query optimization for user history and expiry sweeper
testAttemptSchema.index({ userId: 1, startedAt: -1 });
testAttemptSchema.index({ status: 1, expiresAt: 1 });

// Enforce at DB level that a user can have at most ONE active in_progress attempt
testAttemptSchema.index(
  { userId: 1 },
  {
    name: 'uniq_active_attempt_per_user',
    unique: true,
    partialFilterExpression: { status: 'in_progress' },
  }
);

module.exports = mongoose.model('TestAttempt', testAttemptSchema);
