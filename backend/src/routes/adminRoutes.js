const express = require('express');
const { protect } = require('../middleware/authMiddleware');
const { requireAdmin } = require('../middleware/adminMiddleware');
const { validateObjectIdParam } = require('../middleware/validateMiddleware');
const {
  getAdminStats,
  getAllQuestions,
  getQuestionById,
  createQuestion,
  updateQuestion,
  deleteQuestion,
} = require('../controllers/adminController');

const router = express.Router();

router.use(protect, requireAdmin);

router.get('/stats', getAdminStats);
router.get('/questions', getAllQuestions);
router.post('/questions', createQuestion);
router.get('/questions/:id', validateObjectIdParam('id'), getQuestionById);
router.put('/questions/:id', validateObjectIdParam('id'), updateQuestion);
router.delete('/questions/:id', validateObjectIdParam('id'), deleteQuestion);

module.exports = router;
