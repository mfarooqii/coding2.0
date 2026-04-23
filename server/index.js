const express = require('express');
const cors = require('cors');
const exerciseRoutes = require('./routes/exerciseRoutes');
const executionRoutes = require('./routes/executionRoutes');
const adminRoutes = require('./routes/adminRoutes');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors({ origin: /^http:\/\/localhost:\d+$/, credentials: true }));
app.use(express.json());

// Public routes – no auth required
app.use('/api', exerciseRoutes);         // /api/courses, /api/courses/:id/chapters, /api/exercises/:id
app.use('/api/execute', executionRoutes); // /api/execute  POST
app.use('/api/admin', adminRoutes);       // /api/admin/smoke-tests  POST

app.get('/', (req, res) => res.json({ status: 'ok', message: 'Coding Platform API' }));

app.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));
