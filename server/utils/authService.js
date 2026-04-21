// server/utils/authService.js

const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

const SALT_ROUNDS = 10;
const JWT_SECRET = process.env.JWT_SECRET || 'super_secret_default_key'; // Should be env var in production

/**
 * Hashes a plain text password.
 * @param {string} password
 * @returns {Promise<string>} Hashed password
 */
async function hashPassword(password) {
    return bcrypt.hash(password, SALT_ROUNDS);
}

/**
 * Compares a plain text password with a hashed password.
 * @param {string} password
 * @param {string} hash
 * @returns {Promise<boolean>} True if passwords match
 */
async function comparePassword(password, hash) {
    return bcrypt.compare(password, hash);
}

/**
 * Creates a JWT for the given user ID.
 * @param {string} userId
 * @returns {string} The JWT token
 */
function generateToken(userId) {
    return jwt.sign({ id: userId }, JWT_SECRET, { expiresIn: '1h' });
}

module.exports = {
    hashPassword,
    comparePassword,
    generateToken,
};