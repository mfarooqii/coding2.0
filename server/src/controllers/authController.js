const User = require('../models/User');
const mockDb = require('../mockDb');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

// @route   POST
// @desc    Register User
// @access  Public
exports.registerUser = async (req, res) => {
    const { username, email, password } = req.body;

    if (!username || !email || !password) {
        return res.status(400).json({ msg: 'Please enter all fields' });
    }

    try {
        // 1. Check if user exists
        let user = await mockDb.findUserByEmail(email);
        if (user) {
            return res.status(400).json({ msg: 'User already exists' });
        }

        // 2. Hash password
        const hashedPassword = await bcrypt.hash(password, 10);

        // 3. Create new user
        user = await mockDb.addUser({
            username,
            email,
            password: hashedPassword,
        });

        // 4. Generate Token
        const payload = {
            user: {
                id: user.id,
                username: user.username
            }
        };

        jwt.sign(payload, process.env.JWT_SECRET || 'SUPER_SECRET_KEY', { expiresIn: '1h' }, (err, token) => {
            if (err) throw err;
            res.status(201).json({
                msg: 'User registered successfully',
                token,
                userId: user.id
            });
        });

    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error during registration');
    }
};

// @route   POST
// @desc    Authenticate User & Get Token
// @access  Public
exports.loginUser = async (req, res) => {
    const { email, password } = req.body;

    try {
        // 1. Find user by email
        let user = await mockDb.findUserByEmail(email);
        if (!user) {
            return res.status(400).json({ msg: 'Invalid Credentials' });
        }

        // 2. Compare password
        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(400).json({ msg: 'Invalid Credentials' });
        }

        // 3. Generate Token
        const payload = {
            user: {
                id: user.id,
                username: user.username
            }
        };

        jwt.sign(payload, process.env.JWT_SECRET || 'SUPER_SECRET_KEY', { expiresIn: '1h' }, (err, token) => {
            if (err) throw err;
            res.status(200).json({
                msg: 'Login successful',
                token,
                userId: user.id
            });
        });

    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error during login');
    }
};
