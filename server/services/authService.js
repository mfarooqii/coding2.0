const User = require('../models/User');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'SUPER_SECRET_KEY';
const BCRYPT_SALT_ROUNDS = 10;

/**
 * Registers a new user by hashing the password and saving the user record.
 * @param {string} username
 * @param {string} email
 * @param {string} password
 * @returns {Promise<User>} The newly created user instance.
 */
exports.registerUser = async (username, email, password) => {
  if (await User.findOne({ email: email })) {
    throw new Error('Email already in use.');
  }
  if (await User.findOne({ username: username })) {
    throw new Error('Username already taken.');
  }

  const salt = await bcrypt.genSalt(BCRYPT_SALT_ROUNDS);
  const hashedPassword = await bcrypt.hash(password, salt);

  const user = await User.create({
    username,
    email,
    password: hashedPassword,
  });

  return user;
};

/**
 * Authenticates a user by comparing the provided password with the stored hash.
 * @param {string} email
 * @param {string} password
 * @returns {Promise<Object|null>} A JWT token payload if successful, otherwise null.
 */
exports.loginUser = async (email, password) => {
  const user = await User.findOne({ email: email });
  if (!user) {
    throw new Error('Invalid credentials.');
  }

  const isMatch = await bcrypt.compare(password, user.password);
  if (!isMatch) {
    throw new Error('Invalid credentials.');
  }

  // Generate JWT token
  const token = jwt.sign(
    { id: user._id, username: user.username, email: user.email, hasRole: 'student' },
    process.env.JWT_SECRET || 'SUPER_SECRET_KEY',
    { expiresIn: '7d' }
  );

  return { token, userId: user._id, username: user.username };
};
