const mongoose = require('mongoose');

const optionRequired = [true, 'All four options (A, B, C, D) are required'];

const questionSchema = new mongoose.Schema(
  {
    questionText: {
      type: String,
      required: [true, 'Question text is required'],
      trim: true,
      minlength: [5, 'Question text must be at least 5 characters'],
      maxlength: [1000, 'Question text cannot exceed 1000 characters'],
    },
    options: {
      A: { type: String, required: optionRequired, trim: true, maxlength: 400 },
      B: { type: String, required: optionRequired, trim: true, maxlength: 400 },
      C: { type: String, required: optionRequired, trim: true, maxlength: 400 },
      D: { type: String, required: optionRequired, trim: true, maxlength: 400 },
    },
    correctAnswer: {
      type: String,
      enum: {
        values: ['A', 'B', 'C', 'D'],
        message: 'Correct answer must be A, B, C, or D',
      },
      required: [true, 'Correct answer is required'],
    },
    explanation: {
      type: String,
      trim: true,
      default: '',
      maxlength: [1000, 'Explanation cannot exceed 1000 characters'],
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

/**
 * Return a strictly sanitized representation for active test takers
 * without ever exposing correctAnswer or explanation.
 */
questionSchema.methods.toExamDTO = function toExamDTO() {
  return {
    _id: this._id,
    questionText: this.questionText,
    options: {
      A: this.options.A,
      B: this.options.B,
      C: this.options.C,
      D: this.options.D,
    },
  };
};

module.exports = mongoose.model('Question', questionSchema);
