const Question = require('../models/Question');
const connectDB = require('../config/db');

const INITIAL_QUESTIONS = [
  {
    questionText: 'Which HTTP status code indicates that a request succeeded and a new resource was created?',
    options: { A: '200 OK', B: '201 Created', C: '204 No Content', D: '301 Moved Permanently' },
    correctAnswer: 'B',
    explanation: '201 Created indicates that the request has been fulfilled and resulted in one or more new resources being created.',
  },
  {
    questionText: 'In React, which hook is specifically designed to perform side effects such as data fetching or subscriptions?',
    options: { A: 'useMemo', B: 'useCallback', C: 'useEffect', D: 'useReducer' },
    correctAnswer: 'C',
    explanation: 'useEffect runs after render to synchronize a component with external systems such as APIs, timers, or subscriptions.',
  },
  {
    questionText: 'Which MongoDB method atomically finds a single document matching a filter, updates it, and returns the updated document?',
    options: { A: 'findOneAndUpdate', B: 'insertOne', C: 'aggregate', D: 'distinct' },
    correctAnswer: 'A',
    explanation: 'findOneAndUpdate performs an atomic read-modify-write on a single document when paired with { new: true }.',
  },
  {
    questionText: 'Why should passwords be hashed with bcrypt instead of a fast hash like SHA-256 without salting?',
    options: {
      A: 'bcrypt encrypts passwords so admins can decrypt them later',
      B: 'bcrypt uses adaptive work factors and per-password salts to resist brute-force attacks',
      C: 'SHA-256 only works on numeric strings',
      D: 'bcrypt compresses database storage by 90%',
    },
    correctAnswer: 'B',
    explanation: 'bcrypt incorporates a unique random salt per password and a configurable cost factor to make offline brute-force attacks expensive.',
  },
  {
    questionText: 'In Express.js, what is the purpose of calling next(err) inside a route handler or middleware?',
    options: {
      A: 'It restarts the Node.js server',
      B: 'It skips all remaining middleware and sends a 200 response',
      C: 'It forwards the error directly to the centralized error-handling middleware',
      D: 'It clears all request cookies',
    },
    correctAnswer: 'C',
    explanation: 'Passing an argument to next(err) bypasses regular middleware and invokes Express error-handling middleware (err, req, res, next).',
  },
  {
    questionText: 'What does the "Authorization: Bearer <token>" HTTP header carry in a JWT-authenticated API?',
    options: {
      A: 'The user’s raw password',
      B: 'A signed JSON Web Token used to verify user identity and claims',
      C: 'The database connection string',
      D: 'A browser CSS stylesheet',
    },
    correctAnswer: 'B',
    explanation: 'Bearer authentication transmits a signed JWT token issued by the server so stateless requests can be verified.',
  },
  {
    questionText: 'Which JavaScript array method creates a new array containing only elements that pass a predicate test?',
    options: { A: 'forEach', B: 'reduce', C: 'filter', D: 'sort' },
    correctAnswer: 'C',
    explanation: 'Array.prototype.filter returns a shallow copy of the elements for which the callback returns truthy.',
  },
  {
    questionText: 'In an online examination platform, why must test timing be authoritative on the server rather than the browser?',
    options: {
      A: 'Browser clocks and JavaScript timers can be paused, manipulated, or reset via refresh',
      B: 'Browsers cannot count seconds accurately beyond 60 seconds',
      C: 'React state automatically deletes itself every minute',
      D: 'MongoDB cannot store dates',
    },
    correctAnswer: 'A',
    explanation: 'Client-side timers and localStorage can be altered in DevTools or reset on refresh; storing startedAt and expiresAt on the server prevents tampering.',
  },
  {
    questionText: 'Which Mongoose schema option prevents a sensitive field (such as passwordHash) from being returned in standard queries by default?',
    options: { A: 'unique: true', B: 'select: false', C: 'sparse: true', D: 'immutable: true' },
    correctAnswer: 'B',
    explanation: 'Setting select: false excludes the field from query projections unless explicitly requested with .select("+fieldName").',
  },
  {
    questionText: 'In Tailwind CSS, which utility prefix applies styles only at medium screen widths (>= 768px) and above?',
    options: { A: 'sm:', B: 'md:', C: 'xs:', D: 'hover:' },
    correctAnswer: 'B',
    explanation: 'Tailwind uses mobile-first breakpoints where md: targets viewports 768px and wider.',
  },
  {
    questionText: 'What is the time complexity of looking up a key in a JavaScript Map or plain object on average?',
    options: { A: 'O(1)', B: 'O(log n)', C: 'O(n)', D: 'O(n log n)' },
    correctAnswer: 'A',
    explanation: 'Hash-table-backed Map lookups run in O(1) expected constant time.',
  },
  {
    questionText: 'Which HTTP method is idempotent and typically used to update or replace an existing resource?',
    options: { A: 'POST', B: 'PUT', C: 'CONNECT', D: 'TRACE' },
    correctAnswer: 'B',
    explanation: 'PUT is idempotent: repeating the exact same PUT request produces the same server state.',
  },
  {
    questionText: 'What happens if a React component updates state directly by mutating an existing array instead of creating a new reference?',
    options: {
      A: 'React may skip re-rendering because Object.is compares the same reference',
      B: 'Node.js crashes immediately',
      C: 'Axios cancels all pending requests',
      D: 'MongoDB drops the collection',
    },
    correctAnswer: 'A',
    explanation: 'React uses Object.is reference equality to detect state changes; mutating in place preserves the old reference.',
  },
  {
    questionText: 'Which status code should a backend API return when an authenticated user lacks the required role (e.g., non-admin accessing an admin route)?',
    options: { A: '401 Unauthorized', B: '403 Forbidden', C: '404 Not Found', D: '429 Too Many Requests' },
    correctAnswer: 'B',
    explanation: '401 indicates missing or invalid authentication, while 403 Forbidden indicates the caller is authenticated but lacks permission.',
  },
  {
    questionText: 'In MongoDB, what is a partial unique index useful for?',
    options: {
      A: 'Encrypting documents at rest',
      B: 'Enforcing uniqueness only on documents matching a specific filter condition',
      C: 'Compressing string fields automatically',
      D: 'Running SQL JOIN queries',
    },
    correctAnswer: 'B',
    explanation: 'A partial unique index enforces uniqueness selectively—for example, allowing at most one in_progress attempt per user while permitting multiple completed attempts.',
  },
  {
    questionText: 'Which Axios feature lets you automatically attach a JWT Authorization header to every outgoing API request?',
    options: {
      A: 'Request interceptors',
      B: 'HTML forms',
      C: 'CSS modules',
      D: 'WebSockets',
    },
    correctAnswer: 'A',
    explanation: 'Axios request interceptors run before each request is sent, making them ideal for injecting auth headers.',
  },
  {
    questionText: 'What does CORS (Cross-Origin Resource Sharing) control in web applications?',
    options: {
      A: 'How much RAM MongoDB allocates',
      B: 'Which origins a browser allows to read responses from a different origin server',
      C: 'The speed of bcrypt hashing',
      D: 'Whether React uses Vite or Webpack',
    },
    correctAnswer: 'B',
    explanation: 'CORS headers tell the browser which external origins are permitted to access server resources.',
  },
  {
    questionText: 'In Node.js, what is the role of the event loop?',
    options: {
      A: 'To compile JavaScript into C++',
      B: 'To handle non-blocking asynchronous I/O callbacks on a single main thread',
      C: 'To format Tailwind CSS classes',
      D: 'To store JWT secrets in memory',
    },
    correctAnswer: 'B',
    explanation: 'The Node.js event loop schedules asynchronous operations and executes their callbacks without blocking the main thread.',
  },
  {
    questionText: 'Which practice prevents exposing correct quiz answers before exam submission?',
    options: {
      A: 'Hiding answers with CSS display: none',
      B: 'Storing answers in localStorage with base64 encoding',
      C: 'Omitting correctAnswer from API projections and evaluating answers strictly on the server',
      D: 'Disabling right-click in the browser',
    },
    correctAnswer: 'C',
    explanation: 'Client-side hiding or encoding can always be inspected in DevTools; only omitting answer keys from server responses protects them.',
  },
  {
    questionText: 'Which SQL/NoSQL concept ensures that a critical state transition happens completely or not at all without race conditions?',
    options: {
      A: 'Atomicity',
      B: 'Pagination',
      C: 'Debouncing',
      D: 'Minification',
    },
    correctAnswer: 'A',
    explanation: 'Atomic updates ensure concurrent requests cannot both claim the same state transition (such as double-submitting an exam).',
  },
];

async function seedQuestionsIfEmpty() {
  const count = await Question.countDocuments();
  if (count === 0) {
    await Question.insertMany(INITIAL_QUESTIONS);
    return { seeded: true, count: INITIAL_QUESTIONS.length };
  }
  return { seeded: false, count };
}

if (require.main === module) {
  (async () => {
    try {
      await connectDB();
      const result = await seedQuestionsIfEmpty();
      if (result.seeded) {
        console.log(`Seeded ${result.count} questions into MongoDB.`);
      } else {
        console.log(`Questions collection already has ${result.count} documents. Skipping seed.`);
      }
      process.exit(0);
    } catch (error) {
      console.error('Seed failed:', error);
      process.exit(1);
    }
  })();
}

module.exports = { INITIAL_QUESTIONS, seedQuestionsIfEmpty };
