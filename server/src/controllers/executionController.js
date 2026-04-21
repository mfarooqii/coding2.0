// WARNING: THIS USES EVAL() AND IS EXTREMELY UNSAFE FOR PRODUCTION. 
// THIS IS A MOCK FOR DEVELOPMENT ONLY. 
// PRODUCTION MUST USE DOCKER SANDBOXING.

const express = require('express');
const router = express.Router();

// @route   POST
// @desc    Execute Code
// @access  Public
router.post('/', async (req, res) => {
    const { code, expectedReturn } = req.body;

    if (!code) {
        return res.status(400).json({ error: 'No code provided.' });
    }

    let output = '';
    let returnValue = null;
    let error = null;
    let validationPassed = false;

    try {
        // --- MOCK EXECUTION START ---
        
        // 1. Capture console.log output
        const originalConsoleLog = console.log;
        console.log = (...args) => { 
            output += args.map(a => typeof a === 'object' ? JSON.stringify(a) : String(a)).join(' ') + '\n';
        };

        // 2. Create a function wrapper to capture the return value
        const wrappedCode = `(function() {\n${code}\nreturn result;\n})()`;
        
        // Use Function constructor to execute the code in a controlled scope
        const sandbox = new Function('console', 'require', 'global', 'result', wrappedCode);
        
        // Execute the code, passing a placeholder for the return value capture
        const executionResult = sandbox(console, require, global, { value: null });
        
        // Restore original console.log
        console.log = originalConsoleLog;

        // The actual return value of the function execution is what we capture.
        returnValue = executionResult;
        
        // --- VALIDATION LOGIC (SPRINT 2 COMPLETION) ---
        if (expectedReturn) {
            // Attempt to parse expected return (assuming it's a string representation of a value)
            const expectedValue = JSON.parse(expectedReturn);
            
            // Simple comparison: check if the returned value matches the expected value
            if (returnValue === expectedValue) {
                validationPassed = true;
                output += '\n\n✅ SUCCESS: Your code returned the correct value!';
            } else {
                validationPassed = false;
                output += `\n\n❌ FAILURE: Expected return value was ${JSON.stringify(expectedValue)}, but your code returned ${JSON.stringify(returnValue)}.`;
            }
        } else {
            // If no expected return is set, we just report success based on execution.
            validationPassed = true;
            output += '\n\n✅ SUCCESS: Code executed without runtime errors.';
        }

    } catch (err) {
        // Restore console.log before sending error
        console.log = originalConsoleLog; 
        res.status(500).json({
            success: false,
            error: err.message || 'Runtime error occurred during execution.'
        });
    }
});

module.exports = router;