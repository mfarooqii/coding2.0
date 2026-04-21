const express = require('express');
const router = express.Router();
const executionController = require('../controllers/executionController');

// @route   POST
// @desc    Endpoint to execute user code
// @access  Public
router.post('/', executionController);

module.exports = router;