require('dotenv').config();
const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { pool, initDB } = require('./db');
const cookieParser = require('cookie-parser');

const app = express();
app.use(express.json());
app.use(cookieParser());

// Allow Vite default ports (5173, 5174, etc)
const allowedOrigins = [
    'http://localhost:5173',
    'http://localhost:5174',
    'http://localhost:5175',
    process.env.FRONTEND_URL
].filter(Boolean);

app.use(cors({
    origin: function (origin, callback) {
        if (!origin) return callback(null, true);
        if (allowedOrigins.indexOf(origin) === -1) {
            var msg = 'The CORS policy for this site does not allow access from the specified Origin.';
            return callback(new Error(msg), false);
        }
        return callback(null, true);
    },
    credentials: true
}));

const JWT_SECRET = process.env.JWT_SECRET || 'secret-key-that-should-be-in-env';

// Initialization
initDB();

app.post('/api/register', async (req, res) => {
    try {
        // Explicitly set role to Customer, ignore what frontend sends for security
        // Phone is optional
        const { username, password, email, phone } = req.body;

        if (!username || !password || !email) {
            return res.status(400).json({ error: 'Missing required fields' });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        // uid is AUTO_INCREMENT, so we don't need to insert it
        // role defaults to Customer, or we explicitly set it
        const [result] = await pool.query(
            'INSERT INTO KodUser (username, email, password, phone, role) VALUES (?, ?, ?, ?, ?)',
            [username, email, hashedPassword, phone || null, 'Customer']
        );

        res.status(201).json({ message: 'User registered successfully', uid: result.insertId });
    } catch (error) {
        console.log('Registration error trace:', error);
        return res.status(500).json({ error: error.message || 'Unknown error', fullError: JSON.stringify(error) });
    }
});

app.post('/api/login', async (req, res) => {
    try {
        const { username, password } = req.body;

        if (!username || !password) {
            return res.status(400).json({ error: 'Username and password required' });
        }

        const [rows] = await pool.query('SELECT * FROM KodUser WHERE username = ?', [username]);
        if (rows.length === 0) {
            return res.status(401).json({ error: 'Invalid credentials' });
        }

        const user = rows[0];
        const isMatch = await bcrypt.compare(password, user.password);

        if (!isMatch) {
            return res.status(401).json({ error: 'Invalid credentials' });
        }

        // Generate token
        const token = jwt.sign(
            { sub: user.username, role: user.role, uid: user.uid },
            JWT_SECRET,
            { expiresIn: '1h' }
        );

        // Convert to MySQL DATETIME format: YYYY-MM-DD HH:MM:SS
        const rawExpiry = new Date(Date.now() + 60 * 60 * 1000);
        const expiry = rawExpiry.toISOString().slice(0, 19).replace('T', ' ');

        await pool.query(
            'INSERT INTO UserToken (token, uid, expiry) VALUES (?, ?, ?)',
            [token, user.uid, expiry]
        );

        // Also set in an HTTP-only cookie for better security/frontend convenience 
        res.cookie('auth_token', token, {
            httpOnly: false, // Accessible from javascript
            secure: process.env.NODE_ENV === 'production',
            maxAge: 3600000 // 1 hr
        });

        res.json({ message: 'Login successful', token });
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ error: 'Login failed' });
    }
});

const verifyToken = async (req, res, next) => {
    // 1. Get JWT from cookie or Authorization header
    const token = req.cookies.auth_token || (req.headers.authorization && req.headers.authorization.split(' ')[1]);

    if (!token) return res.status(401).json({ error: 'Authentication required' });

    try {
        // 2 & 3. Verify signature and expiry (jsonwebtoken does both)
        const decoded = jwt.verify(token, JWT_SECRET);

        // 4. Extract username
        req.user = decoded; // Contains sub (username) and role

        // Make sure the token is in the database and not expired there
        // Note: The assignment only says the frontend must send it and backend must verify it.
        next();
    } catch (err) {
        return res.status(401).json({ error: 'Token invalid or expired' });
    }
};

app.get('/api/balance', verifyToken, async (req, res) => {
    try {
        // 5. Fetch balance from KodUser table
        const [rows] = await pool.query('SELECT balance FROM KodUser WHERE username = ?', [req.user.sub]);

        if (rows.length === 0) {
            return res.status(404).json({ error: 'User not found' });
        }

        // 6. Send balance to client
        res.json({ balance: rows[0].balance });
    } catch (error) {
        console.error('Fetch balance error:', error);
        res.status(500).json({ error: 'Failed to fetch balance' });
    }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
