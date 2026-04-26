'use strict';
/**
 * Express Course Index
 * --------------------
 * Assembles the complete Express.js Mastery course from all 16 chapters,
 * each defined in its own file following a consistent pattern:
 *
 *   - require('../sandbox-setup') for the mock Express environment
 *   - module.exports = { id, order, title, description, exercises: [...] }
 *   - Each exercise: { id, order, title, description, instructions,
 *                      initialCode, hints, solution,
 *                      testMode ('sync'|'async'), tests: [{description, code}],
 *                      sandboxSetup (for Express exercises) }
 */

const ch1  = require('./ch1-express-basics');
const ch2  = require('./ch2-middleware');
const ch3  = require('./ch3-rest-api-design');
const ch4  = require('./ch4-real-world-patterns');
const ch5  = require('./ch5-auth-security');
const ch6  = require('./ch6-api-design');
const ch7  = require('./ch7-production-patterns');
const ch8  = require('./ch8-nodejs-internals');
const ch9  = require('./ch9-architecture-patterns');
const ch10 = require('./ch10-oidc-fundamentals');
const ch11 = require('./ch11-testing');
const ch12 = require('./ch12-data-patterns');
const ch13 = require('./ch13-event-driven');
const ch14 = require('./ch14-advanced-middleware');
const ch15 = require('./ch15-security-patterns');
const ch16 = require('./ch16-error-handling-patterns');

const ALL_CHAPTERS = [
  ch1, ch2, ch3, ch4, ch5, ch6, ch7, ch8, ch9, ch10,
  ch11, ch12, ch13, ch14, ch15, ch16
];

const expressCourse = {
  id: 'expressjs',
  title: 'Express.js Mastery',
  description: 'Build production-grade Node.js servers. Master routing, middleware, REST APIs, authentication, security, error handling, and real-world patterns used at top companies.',
  icon: '🚂',
  color: 'from-green-500 to-emerald-600',
  chapters: ALL_CHAPTERS
};

module.exports = expressCourse;
module.exports.ALL_CHAPTERS = ALL_CHAPTERS;
// Legacy: kept for any code that still calls buildExpressCourse(existingChapters)
module.exports.buildExpressCourse = () => expressCourse;
