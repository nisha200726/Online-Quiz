const mongoose = require('mongoose');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const VALID_OPTIONS = ['A', 'B', 'C', 'D'];

const isValidObjectId = (id) => mongoose.Types.ObjectId.isValid(id);

const validateEmail = (email) => {
  if (typeof email !== 'string') return false;
  return EMAIL_REGEX.test(email.trim().toLowerCase());
};

/**
 * Password strength: at least 8 chars, 1 uppercase, 1 lowercase, 1 number, 1 special char.
 */
const validatePasswordStrength = (password) => {
  if (typeof password !== 'string') {
    return { valid: false, message: 'Password is required' };
  }
  if (password.length < 8) {
    return { valid: false, message: 'Password must be at least 8 characters long' };
  }
  if (!/[A-Z]/.test(password)) {
    return { valid: false, message: 'Password must contain at least one uppercase letter' };
  }
  if (!/[a-z]/.test(password)) {
    return { valid: false, message: 'Password must contain at least one lowercase letter' };
  }
  if (!/[0-9]/.test(password)) {
    return { valid: false, message: 'Password must contain at least one number' };
  }
  if (!/[^A-Za-z0-9]/.test(password)) {
    return { valid: false, message: 'Password must contain at least one special character' };
  }
  return { valid: true };
};

const validateQuestionPayload = (body) => {
  const errors = [];
  const questionText = typeof body.questionText === 'string' ? body.questionText.trim() : '';
  if (questionText.length < 5) {
    errors.push('Question text must be at least 5 characters');
  }

  const options = body.options || {};
  for (const key of VALID_OPTIONS) {
    if (typeof options[key] !== 'string' || !options[key].trim()) {
      errors.push(`Option ${key} is required`);
    }
  }

  if (!VALID_OPTIONS.includes(body.correctAnswer)) {
    errors.push('Correct answer must be A, B, C, or D');
  }

  return {
    valid: errors.length === 0,
    errors,
    sanitized: {
      questionText,
      options: {
        A: typeof options.A === 'string' ? options.A.trim() : '',
        B: typeof options.B === 'string' ? options.B.trim() : '',
        C: typeof options.C === 'string' ? options.C.trim() : '',
        D: typeof options.D === 'string' ? options.D.trim() : '',
      },
      correctAnswer: body.correctAnswer,
      explanation: typeof body.explanation === 'string' ? body.explanation.trim() : '',
      isActive: body.isActive === undefined ? true : Boolean(body.isActive),
    },
  };
};

module.exports = {
  VALID_OPTIONS,
  isValidObjectId,
  validateEmail,
  validatePasswordStrength,
  validateQuestionPayload,
};
