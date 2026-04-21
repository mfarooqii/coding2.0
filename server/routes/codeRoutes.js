// server/routes/codeRoutes.js

const express = require('express');
const router = express.Router();
// Assume we have a service layer that interacts with MongoDB models
// const CodeService = require('../services/codeService'); 

/**
 * @route GET /api/code/my-code
 * @description Fetches the most recently edited code by the authenticated user.
 * @param {object} req User info attached by authentication middleware (e.g., req.user.id)
 * @param {object} res Response object
 */
router.get('/my-code', async (req, res) => {
    // In a real app, middleware would attach the user ID from the JWT token.
    const userId = req.user ? req.user.id : null; 

    if (!userId) {
        return res.status(401).json({ message: "Authentication required to view code." });
    }

    try {
        // *** TODO: Replace with actual database call ***
        // const code = await CodeService.getLatestCodeByUser(userId);
        
        // Mock Response for now
        const mockCode = {
            id: "mock-1",
            content: "// This is placeholder content for the user's last session.",
            language: "javascript",
            lastModified: new Date().toISOString()
        };
        
        res.status(200).json(mockCode);

    } catch (error) {
        console.error("Error fetching code:", error);
        res.status(500).json({ message: "Failed to retrieve code." });
    }
});

/**
 * @route POST /api/code/save
 * @description Saves or updates a specific code snippet.
 * @param {object} req Body containing { content, language }
 * @param {object} res Response object
 */
router.post('/save', async (req, res) => {
    const { content, language } = req.body;
    const userId = req.user ? req.user.id : null; 

    if (!userId) {
        return res.status(401).json({ message: "Authentication required to save code." });
    }
    if (!content || !language) {
        return res.status(400).json({ message: "Content and language are required." });
    }

    try {
        // *** TODO: Replace with actual database call ***
        // const newCode = await CodeService.saveCode(userId, content, language);
        
        // Mock success response
        const mockResponse = {
            message: "Code saved successfully.",
            codeId: "new-mock-id",
            savedCode: {
                content: content,
                language: language,
                lastModified: new Date().toISOString()
            }
        };

        res.status(201).json(mockResponse);

    } catch (error) {
        console.error("Error saving code:", error);
        res.status(500).json({ message: "Failed to save code to the database." });
    }
});

module.exports = router;