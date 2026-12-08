process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_suite_jwt_secret_key_for_assessiq';

const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');

const app = require('../src/app');
const connectDB = require('../src/config/db');
const User = require('../src/models/User');
const Question = require('../src/models/Question');
const TestAttempt = require('../src/models/TestAttempt');
const { INITIAL_QUESTIONS } = require('../src/utils/seedQuestions');

const TEST_DB_URI = 'mongodb://127.0.0.1:27017/assessiq_exam_test';

describe('AssessIQ Backend API & Security Suite', () => {
  let userToken = '';
  let otherUserToken = '';
  let adminToken = '';
  let activeAttemptId = '';
  let activeQuestions = [];

  before(async () => {
    await connectDB(TEST_DB_URI);
    await mongoose.connection.dropDatabase();
    await Promise.all([
      User.syncIndexes(),
      Question.syncIndexes(),
      TestAttempt.syncIndexes(),
    ]);
    await Question.insertMany(INITIAL_QUESTIONS);

    const adminHash = await bcrypt.hash('AdminPass@123', 10);
    await User.create({
      name: 'System Admin',
      email: 'admin@assessiq.test',
      passwordHash: adminHash,
      role: 'admin',
    });
  });

  after(async () => {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });

  it('TEST CASE 1: registers a user securely, rejects weak/duplicate passwords, and logs in', async () => {
    const weakRes = await request(app).post('/api/auth/register').send({
      name: 'Alice Tester',
      email: 'alice@assessiq.test',
      password: 'weak',
      confirmPassword: 'weak',
    });
    assert.equal(weakRes.status, 400);

    const regRes = await request(app).post('/api/auth/register').send({
      name: 'Alice Tester',
      email: 'alice@assessiq.test',
      password: 'StrongPassword@123',
      confirmPassword: 'StrongPassword@123',
      role: 'admin', // Attempt privilege escalation — must be ignored
    });
    assert.equal(regRes.status, 201);
    assert.ok(regRes.body.token);
    assert.equal(regRes.body.user.role, 'user');
    assert.equal(regRes.body.user.passwordHash, undefined);

    const dupRes = await request(app).post('/api/auth/register').send({
      name: 'Alice Duplicate',
      email: 'alice@assessiq.test',
      password: 'StrongPassword@123',
      confirmPassword: 'StrongPassword@123',
    });
    assert.equal(dupRes.status, 409);

    const loginRes = await request(app).post('/api/auth/login').send({
      email: 'alice@assessiq.test',
      password: 'StrongPassword@123',
    });
    assert.equal(loginRes.status, 200);
    userToken = loginRes.body.token;

    // Register second user for ownership isolation checks
    const otherRes = await request(app).post('/api/auth/register').send({
      name: 'Bob Student',
      email: 'bob@assessiq.test',
      password: 'BobPassword@123',
      confirmPassword: 'BobPassword@123',
    });
    assert.equal(otherRes.status, 201);
    otherUserToken = otherRes.body.token;

    const adminLoginRes = await request(app).post('/api/auth/login').send({
      email: 'admin@assessiq.test',
      password: 'AdminPass@123',
    });
    assert.equal(adminLoginRes.status, 200);
    adminToken = adminLoginRes.body.token;
  });

  it('TEST CASE 2 & 3: starts test with 10 DB questions and strictly hides correct answers', async () => {
    const startRes = await request(app)
      .post('/api/tests/start')
      .set('Authorization', `Bearer ${userToken}`);

    assert.equal(startRes.status, 201);
    assert.equal(startRes.body.questions.length, 10);
    assert.ok(startRes.body.attempt._id);
    assert.ok(startRes.body.attempt.remainingSeconds > 590);
    assert.ok(startRes.body.attempt.remainingSeconds <= 600);

    activeAttemptId = startRes.body.attempt._id;
    activeQuestions = startRes.body.questions;

    for (const q of activeQuestions) {
      assert.equal(q.correctAnswer, undefined, 'correctAnswer must NEVER be exposed before submission');
      assert.equal(q.explanation, undefined, 'explanation must NEVER be exposed before submission');
      assert.ok(q.options.A && q.options.B && q.options.C && q.options.D);
    }

    // Cannot start a second attempt while one is active
    const secondStart = await request(app)
      .post('/api/tests/start')
      .set('Authorization', `Bearer ${userToken}`);
    assert.equal(secondStart.status, 409);

    // Cannot view results before submission
    const prematureResult = await request(app)
      .get(`/api/tests/${activeAttemptId}/result`)
      .set('Authorization', `Bearer ${userToken}`);
    assert.equal(prematureResult.status, 403);
  });

  it('TEST CASE 4, 5, 6: saves answers, preserves them across /active reload, and enforces server timer', async () => {
    // Save answers for first 5 questions
    for (let i = 0; i < 5; i += 1) {
      const saveRes = await request(app)
        .put(`/api/tests/${activeAttemptId}/answer`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          questionId: activeQuestions[i]._id,
          selectedOption: 'B',
        });
      assert.equal(saveRes.status, 200);
      assert.equal(saveRes.body.answeredCount, i + 1);
    }

    // Simulate page refresh / browser reopen via GET /api/tests/active
    const activeRes = await request(app)
      .get('/api/tests/active')
      .set('Authorization', `Bearer ${userToken}`);

    assert.equal(activeRes.status, 200);
    assert.equal(activeRes.body.activeAttempt._id, activeAttemptId);
    assert.equal(Object.keys(activeRes.body.activeAttempt.answers).length, 5);
    assert.equal(activeRes.body.questions.length, 10);
    for (const q of activeRes.body.questions) {
      assert.equal(q.correctAnswer, undefined);
    }

    // Cross-user access must be denied
    const hijackRes = await request(app)
      .put(`/api/tests/${activeAttemptId}/answer`)
      .set('Authorization', `Bearer ${otherUserToken}`)
      .send({ questionId: activeQuestions[0]._id, selectedOption: 'A' });
    assert.equal(hijackRes.status, 403);
  });

  it('TEST CASE 8 & 9: handles concurrent double submissions atomically and returns evaluated result', async () => {
    const [res1, res2] = await Promise.all([
      request(app)
        .post(`/api/tests/${activeAttemptId}/submit`)
        .set('Authorization', `Bearer ${userToken}`),
      request(app)
        .post(`/api/tests/${activeAttemptId}/submit`)
        .set('Authorization', `Bearer ${userToken}`),
    ]);

    const statuses = [res1.status, res2.status].sort();
    assert.deepEqual(statuses, [200, 409], 'Exactly one concurrent submission must succeed');

    // Cannot modify answers after submission
    const postSubmitEdit = await request(app)
      .put(`/api/tests/${activeAttemptId}/answer`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ questionId: activeQuestions[6]._id, selectedOption: 'A' });
    assert.equal(postSubmitEdit.status, 409);

    // Result now includes evaluationDetails and correct answers
    const resultRes = await request(app)
      .get(`/api/tests/${activeAttemptId}/result`)
      .set('Authorization', `Bearer ${userToken}`);
    assert.equal(resultRes.status, 200);
    assert.equal(resultRes.body.result.totalQuestions, 10);
    assert.equal(resultRes.body.result.unansweredCount, 5);
    assert.equal(
      resultRes.body.result.correctCount +
        resultRes.body.result.wrongCount +
        resultRes.body.result.unansweredCount,
      10
    );
    assert.equal(resultRes.body.result.evaluationDetails.length, 10);
    assert.ok(['A', 'B', 'C', 'D'].includes(resultRes.body.result.evaluationDetails[0].correctAnswer));

    // Other user cannot view Alice's result
    const otherResultRes = await request(app)
      .get(`/api/tests/${activeAttemptId}/result`)
      .set('Authorization', `Bearer ${otherUserToken}`);
    assert.equal(otherResultRes.status, 403);
  });

  it('TEST CASE 7 & 10: auto-submits expired tests, rejects late manual submit, and isolates history', async () => {
    const start2 = await request(app)
      .post('/api/tests/start')
      .set('Authorization', `Bearer ${userToken}`);
    assert.equal(start2.status, 201);
    const expiredAttemptId = start2.body.attempt._id;

    // Backdate expiresAt in MongoDB to simulate timer reaching 00:00
    await TestAttempt.findByIdAndUpdate(expiredAttemptId, {
      $set: { expiresAt: new Date(Date.now() - 5000) },
    });

    // Late manual /submit is rejected (400) while DB auto-finalizes saved answers
    const lateSubmit = await request(app)
      .post(`/api/tests/${expiredAttemptId}/submit`)
      .set('Authorization', `Bearer ${userToken}`);
    assert.equal(lateSubmit.status, 400);
    assert.equal(lateSubmit.body.code, 'ATTEMPT_EXPIRED');

    const finalizedCheck = await TestAttempt.findById(expiredAttemptId);
    assert.equal(finalizedCheck.status, 'auto_submitted');

    // History check for Alice (2 attempts) and Bob (0 attempts)
    const aliceHist = await request(app)
      .get('/api/tests/history')
      .set('Authorization', `Bearer ${userToken}`);
    assert.equal(aliceHist.status, 200);
    assert.equal(aliceHist.body.history.length, 2);

    // Direct /auto-submit test: rejects before expiry, succeeds once at expiry, rejects duplicate
    const start3 = await request(app)
      .post('/api/tests/start')
      .set('Authorization', `Bearer ${otherUserToken}`);
    assert.equal(start3.status, 201);
    const bobAttemptId = start3.body.attempt._id;

    const earlyAuto = await request(app)
      .post(`/api/tests/${bobAttemptId}/auto-submit`)
      .set('Authorization', `Bearer ${otherUserToken}`);
    assert.equal(earlyAuto.status, 400);

    await TestAttempt.findByIdAndUpdate(bobAttemptId, {
      $set: { expiresAt: new Date(Date.now() - 100) },
    });

    const validAuto = await request(app)
      .post(`/api/tests/${bobAttemptId}/auto-submit`)
      .set('Authorization', `Bearer ${otherUserToken}`);
    assert.equal(validAuto.status, 200);
    assert.equal(validAuto.body.status, 'auto_submitted');

    const dupAuto = await request(app)
      .post(`/api/tests/${bobAttemptId}/auto-submit`)
      .set('Authorization', `Bearer ${otherUserToken}`);
    assert.equal(dupAuto.status, 409);

    const bobHist = await request(app)
      .get('/api/tests/history')
      .set('Authorization', `Bearer ${otherUserToken}`);
    assert.equal(bobHist.status, 200);
    assert.equal(bobHist.body.history.length, 1);

    const bobDash = await request(app)
      .get('/api/tests/dashboard')
      .set('Authorization', `Bearer ${otherUserToken}`);
    assert.equal(bobDash.status, 200);
    assert.equal(bobDash.body.stats.totalTestsAttempted, 1);
  });

  it('TEST CASE 11: blocks normal users from admin APIs and allows admin CRUD', async () => {
    const userAdminStats = await request(app)
      .get('/api/admin/stats')
      .set('Authorization', `Bearer ${userToken}`);
    assert.equal(userAdminStats.status, 403);

    const userCreateQ = await request(app)
      .post('/api/admin/questions')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        questionText: 'Unauthorized question?',
        options: { A: '1', B: '2', C: '3', D: '4' },
        correctAnswer: 'A',
      });
    assert.equal(userCreateQ.status, 403);

    const statsRes = await request(app)
      .get('/api/admin/stats')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(statsRes.status, 200);
    assert.equal(statsRes.body.stats.totalQuestions, INITIAL_QUESTIONS.length);
    assert.equal(statsRes.body.stats.totalAttempts, 3);

    const createQ = await request(app)
      .post('/api/admin/questions')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        questionText: 'What port does MongoDB listen on by default?',
        options: { A: '3306', B: '5432', C: '27017', D: '6379' },
        correctAnswer: 'C',
        explanation: 'MongoDB defaults to TCP port 27017.',
      });
    assert.equal(createQ.status, 201);
    const createdId = createQ.body.question._id;

    const updateQ = await request(app)
      .put(`/api/admin/questions/${createdId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        questionText: 'Which default TCP port is used by MongoDB?',
        options: { A: '3306', B: '5432', C: '27017', D: '6379' },
        correctAnswer: 'C',
        explanation: 'Default port is 27017.',
        isActive: true,
      });
    assert.equal(updateQ.status, 200);

    const delQ = await request(app)
      .delete(`/api/admin/questions/${createdId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(delQ.status, 200);
  });
});
