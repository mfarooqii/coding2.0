const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const bcrypt = require('bcrypt');
const { getDb } = require('../mockDb');

const sign = (user) =>
  jwt.sign(
    { id: user.id, username: user.username, email: user.email },
    process.env.JWT_SECRET || 'SUPER_SECRET_KEY',
    { expiresIn: '7d' }
  );

// POST /api/auth/register
router.post('/register', async (req, res) => {
  const { username, email, password } = req.body;
  if (!username || !email || !password)
    return res.status(400).json({ message: 'All fields are required.' });

  try {
    const db = getDb();
    const hashed = await bcrypt.hash(password, 10);
    const result = await db.addUser({ username, email, password: hashed });
    if (!result.success)
      return res.status(409).json({ message: result.message });

    const token = sign(result.user);
    res.status(201).json({
      token,
      user: { id: result.user.id, username: result.user.username, email: result.user.email }
    });
  } catch (err) {
    res.status(500).json({ message: 'Registration failed.' });
  }
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password)
    return res.status(400).json({ message: 'Email and password are required.' });

  try {
    const db = getDb();
    const user = await db.findUserByEmail(email);
    if (!user) return res.status(401).json({ message: 'Invalid credentials.' });

    const match = await bcrypt.compare(password, user.password);
    if (!match) return res.status(401).json({ message: 'Invalid credentials.' });

    const token = sign(user);
    res.json({
      token,
      user: { id: user.id, username: user.username, email: user.email }
    });
  } catch (err) {
    res.status(500).json({ message: 'Login failed.' });
  }
});

module.exports = router;
