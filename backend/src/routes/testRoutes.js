const express = require('express');
const { protect } = require('../middleware/authMiddleware');
const { validateObjectIdParam } = require('../middleware/validateMiddleware');
const {
  getDashboardSummary,
  startTest,
  getActiveAttempt,
  getAttemptQuestions,
  saveAnswer,
  submitTest,
  autoSubmitTest,
  getTestResult,
  getTestHistory,
} = require('../controllers/testController');

const router = express.Router();

router.use(protect);

router.get('/dashboard', getDashboardSummary);
router.post('/start', startTest);
router.get('/active', getActiveAttempt);
router.get('/history', getTestHistory);

router.get('/:attemptId/questions', validateObjectIdParam('attemptId'), getAttemptQuestions);
router.put('/:attemptId/answer', validateObjectIdParam('attemptId'), saveAnswer);
router.post('/:attemptId/submit', validateObjectIdParam('attemptId'), submitTest);
router.post('/:attemptId/auto-submit', validateObjectIdParam('attemptId'), autoSubmitTest);
router.get('/:attemptId/result', validateObjectIdParam('attemptId'), getTestResult);

module.exports = router;
