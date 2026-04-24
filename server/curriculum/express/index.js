'use strict';
/**
 * Express Course Index
 * --------------------
 * Assembles the full Express.js Mastery course from:
 *  - Existing chapters 1–10 (passed in from curriculum.js)
 *  - New chapters 11–14 (defined in their own files)
 *
 * Usage (in curriculum.js):
 *   const buildExpressCourse = require('./curriculum/express');
 *   const expressCourse = buildExpressCourse(existingChapters);
 *
 * Existing chapters (1–10) stay in curriculum.js until they are each
 * extracted into their own ch1.js…ch10.js files.
 */

const ch11 = require('./ch11-testing');
const ch12 = require('./ch12-data-patterns');
const ch13 = require('./ch13-event-driven');
const ch14 = require('./ch14-advanced-middleware');
const ch15 = require('./ch15-security-patterns');
const ch16 = require('./ch16-error-handling-patterns');

const NEW_CHAPTERS = [ch11, ch12, ch13, ch14, ch15, ch16];

/**
 * Build the complete Express course by merging existing chapters with new ones.
 * @param {Array} existingChapters - chapters 1–10 already defined in curriculum.js
 * @returns {Object} complete expressCourse object
 */
function buildExpressCourse(existingChapters) {
  return {
    id: 'expressjs',
    title: 'Express.js Mastery',
    description: 'Build production-grade Node.js servers. Master routing, middleware, REST APIs, authentication, security, error handling, and real-world patterns used at top companies.',
    icon: '🚂',
    color: 'from-green-500 to-emerald-600',
    chapters: [...existingChapters, ...NEW_CHAPTERS]
  };
}

module.exports = buildExpressCourse;
module.exports.NEW_CHAPTERS = NEW_CHAPTERS;
