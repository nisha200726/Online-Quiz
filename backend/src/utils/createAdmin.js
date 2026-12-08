const bcrypt = require('bcrypt');
const connectDB = require('../config/db');
const User = require('../models/User');
const { validateEmail, validatePasswordStrength } = require('./validators');

/**
 * CLI utility to create or promote an admin account:
 * Usage: node src/utils/createAdmin.js "<Full Name>" "<email>" "<password>"
 */
async function run() {
  const [, , nameArg, emailArg, passwordArg] = process.argv;

  const name = (nameArg || '').trim();
  const email = (emailArg || '').trim().toLowerCase();
  const password = passwordArg || '';

  if (!email || !validateEmail(email)) {
    console.error('Usage: npm run create-admin -- "<Full Name>" "<email>" "<password>"');
    process.exit(1);
  }

  await connectDB();

  const existing = await User.findOne({ email });
  if (existing) {
    existing.role = 'admin';
    if (name && name.length >= 2) existing.name = name;
    if (password) {
      const check = validatePasswordStrength(password);
      if (!check.valid) {
        console.error(`Password error: ${check.message}`);
        process.exit(1);
      }
      existing.passwordHash = await bcrypt.hash(password, 12);
    }
    await existing.save();
    console.log(`Promoted existing user ${existing.email} to admin.`);
    process.exit(0);
  }

  if (!name || name.length < 2) {
    console.error('Full name (at least 2 characters) is required when creating a new admin.');
    process.exit(1);
  }

  const strength = validatePasswordStrength(password);
  if (!strength.valid) {
    console.error(`Password error: ${strength.message}`);
    process.exit(1);
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const admin = await User.create({
    name,
    email,
    passwordHash,
    role: 'admin',
  });

  console.log(`Created new admin account: ${admin.email} (id: ${admin._id})`);
  process.exit(0);
}

run().catch((err) => {
  console.error('Failed to create admin:', err.message);
  process.exit(1);
});
