// StartupHub AI - Production Express Server with Pure Real-User Data, SQL & Firewall
require('dotenv').config();
const express = require('express');
const path = require('path');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const session = require('express-session');
const passport = require('./auth/gmail-oauth');

// Database Connection
const db = require('./db/database');

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'startuphub_secure_production_secret_key_2026';

// ==================== FIREWALL & SECURITY CONFIGURATION ====================

// 1. Helmet Security Firewall Headers
app.use(
    helmet({
        contentSecurityPolicy: {
            directives: {
                defaultSrc: ["'self'"],
                scriptSrc: [
                    "'self'",
                    "'unsafe-inline'",
                    "https://cdnjs.cloudflare.com",
                    "https://cdn.jsdelivr.net"
                ],
                styleSrc: [
                    "'self'",
                    "'unsafe-inline'",
                    "https://cdnjs.cloudflare.com",
                    "https://fonts.googleapis.com"
                ],
                fontSrc: [
                    "'self'",
                    "https://cdnjs.cloudflare.com",
                    "https://fonts.gstatic.com"
                ],
                imgSrc: ["'self'", "data:", "https:"],
                connectSrc: ["'self'"],
                upgradeInsecureRequests: null
            }
        },
        crossOriginEmbedderPolicy: false
    })
);

// 2. CORS Policy
app.use(cors());

// 3. Body Parsers with payload limits
app.use(express.json({ limit: '100kb' }));
app.use(express.urlencoded({ extended: true, limit: '100kb' }));

// 3.5 Session Configuration for OAuth
app.use(session({
    secret: process.env.JWT_SECRET || 'startuphub_session_secret',
    resave: false,
    saveUninitialized: false,
    cookie: {
        secure: process.env.NODE_ENV === 'production',
        httpOnly: true,
        maxAge: 24 * 60 * 60 * 1000 // 24 hours
    }
}));

// Passport Middleware
app.use(passport.initialize());
app.use(passport.session());

// 4. Rate Limiting Firewall
const globalLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 300,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        success: false,
        error: 'Firewall Alert: Too many requests from this IP. Please try again in 15 minutes.'
    }
});
app.use('/api', globalLimiter);

const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 30,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        success: false,
        error: 'Security Firewall: Too many authentication attempts. Please wait 15 minutes.'
    }
});

// Serve Static Frontend Files
app.use(express.static(path.join(__dirname)));

// ==================== AUTHENTICATION MIDDLEWARE ====================
function authenticateToken(req, res, next) {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
        return res.status(401).json({
            success: false,
            error: 'Access Denied: Please log in to continue.'
        });
    }

    jwt.verify(token, JWT_SECRET, (err, user) => {
        if (err) {
            return res.status(403).json({
                success: false,
                error: 'Session Expired or Invalid Token. Please log in again.'
            });
        }
        req.user = user;
        next();
    });
}

function logSecurityEvent(eventType, email, ip, userAgent, status) {
    try {
        const stmt = db.prepare(`
            INSERT INTO security_logs (event_type, email, ip_address, user_agent, status)
            VALUES (?, ?, ?, ?, ?)
        `);
        stmt.run(eventType, email, ip || '127.0.0.1', userAgent || 'Browser', status);
    } catch (e) {
        console.error('Security log error:', e.message);
    }
}

// ==================== REAL AUTHENTICATION APIS ====================

// 1. User Registration (`POST /api/auth/register`)
app.post('/api/auth/register', authLimiter, async (req, res) => {
    try {
        const { name, email, role, password, startupName } = req.body;
        const ip = req.ip || req.connection.remoteAddress;
        const userAgent = req.headers['user-agent'];

        if (!name || !email || !password) {
            return res.status(400).json({
                success: false,
                error: 'Full name, email, and password are required.'
            });
        }

        const normalizedEmail = email.toLowerCase().trim();
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(normalizedEmail)) {
            return res.status(400).json({
                success: false,
                error: 'Please enter a valid email address.'
            });
        }

        if (password.length < 6) {
            return res.status(400).json({
                success: false,
                error: 'Password must be at least 6 characters long.'
            });
        }

        const existingUser = db.prepare('SELECT id FROM users WHERE email = ?').get(normalizedEmail);
        if (existingUser) {
            logSecurityEvent('REGISTER_FAIL_DUPLICATE', normalizedEmail, ip, userAgent, 'BLOCKED');
            return res.status(409).json({
                success: false,
                error: 'An account with this email already exists. Please login instead.'
            });
        }

        // Cryptographic Password Hash (Bcrypt 10 rounds)
        const salt = await bcrypt.genSalt(10);
        const passwordHash = await bcrypt.hash(password, salt);

        const initials = name.trim().split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) || 'SH';

        const stmt = db.prepare(`
            INSERT INTO users (name, email, role, password_hash, startup_name, avatar_initials, cash_in_bank, monthly_burn, last_login)
            VALUES (?, ?, ?, ?, ?, ?, 0, 0, CURRENT_TIMESTAMP)
        `);

        const info = stmt.run(
            name.trim(),
            normalizedEmail,
            role || 'Founder',
            passwordHash,
            startupName ? startupName.trim() : '',
            initials
        );

        const newUserId = info.lastInsertRowid;

        // Issue JWT Token
        const token = jwt.sign(
            { id: newUserId, email: normalizedEmail, role: role || 'Founder' },
            JWT_SECRET,
            { expiresIn: '7d' }
        );

        logSecurityEvent('REGISTER_SUCCESS', normalizedEmail, ip, userAgent, 'SUCCESS');

        return res.status(201).json({
            success: true,
            message: 'Account registered successfully!',
            token,
            user: {
                id: newUserId,
                name: name.trim(),
                email: normalizedEmail,
                role: role || 'Founder',
                startupName: startupName ? startupName.trim() : '',
                avatarInitials: initials
            }
        });

    } catch (err) {
        console.error('Registration Error:', err);
        return res.status(500).json({ success: false, error: 'Internal server error during registration.' });
    }
});

// 2. User Login (`POST /api/auth/login`)
app.post('/api/auth/login', authLimiter, async (req, res) => {
    try {
        const { email, password } = req.body;
        const ip = req.ip || req.connection.remoteAddress;
        const userAgent = req.headers['user-agent'];

        if (!email || !password) {
            return res.status(400).json({ success: false, error: 'Email and password are required.' });
        }

        const normalizedEmail = email.toLowerCase().trim();

        const user = db.prepare(`
            SELECT id, name, email, role, password_hash, startup_name, avatar_initials
            FROM users
            WHERE email = ?
        `).get(normalizedEmail);

        if (!user) {
            logSecurityEvent('LOGIN_FAIL_NOT_FOUND', normalizedEmail, ip, userAgent, 'FAILED');
            return res.status(401).json({ success: false, error: 'Invalid email or password.' });
        }

        const isMatch = await bcrypt.compare(password, user.password_hash);
        if (!isMatch) {
            logSecurityEvent('LOGIN_FAIL_BAD_PASSWORD', normalizedEmail, ip, userAgent, 'FAILED');
            return res.status(401).json({ success: false, error: 'Invalid email or password.' });
        }

        db.prepare('UPDATE users SET last_login = CURRENT_TIMESTAMP WHERE id = ?').run(user.id);

        const token = jwt.sign(
            { id: user.id, email: user.email, role: user.role },
            JWT_SECRET,
            { expiresIn: '7d' }
        );

        logSecurityEvent('LOGIN_SUCCESS', normalizedEmail, ip, userAgent, 'SUCCESS');

        return res.json({
            success: true,
            message: 'Login successful!',
            token,
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
                role: user.role,
                startupName: user.startup_name,
                avatarInitials: user.avatar_initials
            }
        });

    } catch (err) {
        console.error('Login Error:', err);
        return res.status(500).json({ success: false, error: 'Internal server error during authentication.' });
    }
});

// 3. User Session & Real-Time Dynamic Metrics (`GET /api/auth/me`)
app.get('/api/auth/me', authenticateToken, (req, res) => {
    try {
        const user = db.prepare(`
            SELECT id, name, email, role, startup_name, avatar_initials, cash_in_bank, monthly_burn, created_at, last_login
            FROM users
            WHERE id = ?
        `).get(req.user.id);

        if (!user) {
            return res.status(404).json({ success: false, error: 'User profile not found.' });
        }

        // Real counts from SQL Database only for this specific user
        const ideasCount = db.prepare('SELECT COUNT(*) as count FROM ideas WHERE user_id = ?').get(user.id).count;
        const investorsCount = db.prepare('SELECT COUNT(*) as count FROM investor_connections WHERE user_id = ?').get(user.id).count;
        const pitchCount = db.prepare('SELECT COUNT(*) as count FROM pitch_decks WHERE user_id = ?').get(user.id).count;

        // Dynamic Health Score computation based on real user actions
        let healthScore = 0;
        if (ideasCount > 0) healthScore += 30;
        if (pitchCount > 0) healthScore += 25;
        if (investorsCount > 0) healthScore += 25;
        if (user.cash_in_bank > 0 && user.monthly_burn > 0) {
            const runway = user.cash_in_bank / user.monthly_burn;
            if (runway >= 12) healthScore += 20;
            else if (runway >= 6) healthScore += 10;
        }

        return res.json({
            success: true,
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
                role: user.role,
                startupName: user.startup_name,
                avatarInitials: user.avatar_initials,
                cashInBank: user.cash_in_bank,
                monthlyBurn: user.monthly_burn,
                createdAt: user.created_at
            },
            stats: {
                ideasCount,
                investorsCount,
                pitchCount,
                healthScore
            }
        });
    } catch (err) {
        console.error('Me Auth Error:', err);
        return res.status(500).json({ success: false, error: 'Could not fetch user profile.' });
    }
});

// ==================== REAL USER DATA BUSINESS APIS ====================

// 4. Get User Ideas (`GET /api/ideas`)
app.get('/api/ideas', authenticateToken, (req, res) => {
    try {
        const ideas = db.prepare(`
            SELECT id, title, sector, target_audience, description, score, market_analysis, tech_stack, monetization, risks, created_at
            FROM ideas
            WHERE user_id = ?
            ORDER BY created_at DESC
        `).all(req.user.id);

        return res.json({ success: true, ideas });
    } catch (err) {
        return res.status(500).json({ success: false, error: 'Failed to fetch ideas.' });
    }
});

// 5. Save New Idea (`POST /api/ideas`)
app.post('/api/ideas', authenticateToken, (req, res) => {
    try {
        const { title, sector, targetAudience, description, score, marketAnalysis, techStack, monetization, risks } = req.body;
        if (!title || !description) {
            return res.status(400).json({ success: false, error: 'Title and description are required.' });
        }

        const calculatedScore = score || Math.floor(Math.random() * 14) + 84;

        const stmt = db.prepare(`
            INSERT INTO ideas (user_id, title, sector, target_audience, description, score, market_analysis, tech_stack, monetization, risks)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `);

        const info = stmt.run(
            req.user.id,
            title.trim(),
            sector || 'General Tech',
            targetAudience || 'General Audience',
            description.trim(),
            calculatedScore,
            marketAnalysis || '',
            techStack || '',
            monetization || '',
            risks || ''
        );

        return res.status(201).json({
            success: true,
            idea: {
                id: info.lastInsertRowid,
                title: title.trim(),
                sector,
                targetAudience,
                description,
                score: calculatedScore,
                created_at: new Date().toISOString()
            }
        });
    } catch (err) {
        console.error('Save Idea Error:', err);
        return res.status(500).json({ success: false, error: 'Failed to save idea.' });
    }
});

// 6. Delete User Idea (`DELETE /api/ideas/:id`)
app.delete('/api/ideas/:id', authenticateToken, (req, res) => {
    try {
        const result = db.prepare('DELETE FROM ideas WHERE id = ? AND user_id = ?').run(req.params.id, req.user.id);
        if (result.changes === 0) {
            return res.status(404).json({ success: false, error: 'Idea not found.' });
        }
        return res.json({ success: true, message: 'Idea deleted successfully from database.' });
    } catch (err) {
        return res.status(500).json({ success: false, error: 'Failed to delete idea.' });
    }
});

// 7. Get User Saved Pitch Decks (`GET /api/pitches`)
app.get('/api/pitches', authenticateToken, (req, res) => {
    try {
        const pitches = db.prepare(`
            SELECT id, company_name, value_prop, slides_json, created_at
            FROM pitch_decks
            WHERE user_id = ?
            ORDER BY created_at DESC
        `).all(req.user.id);

        return res.json({ success: true, pitches });
    } catch (err) {
        return res.status(500).json({ success: false, error: 'Failed to fetch pitch decks.' });
    }
});

// 8. Save New Pitch Deck (`POST /api/pitches`)
app.post('/api/pitches', authenticateToken, (req, res) => {
    try {
        const { companyName, valueProp, slidesJson } = req.body;
        if (!companyName) {
            return res.status(400).json({ success: false, error: 'Company name is required.' });
        }

        const stmt = db.prepare(`
            INSERT INTO pitch_decks (user_id, company_name, value_prop, slides_json)
            VALUES (?, ?, ?, ?)
        `);

        const info = stmt.run(
            req.user.id,
            companyName.trim(),
            valueProp || '',
            typeof slidesJson === 'object' ? JSON.stringify(slidesJson) : (slidesJson || '[]')
        );

        return res.status(201).json({
            success: true,
            pitch: {
                id: info.lastInsertRowid,
                companyName,
                valueProp
            }
        });
    } catch (err) {
        console.error('Save Pitch Error:', err);
        return res.status(500).json({ success: false, error: 'Failed to save pitch deck.' });
    }
});

// 9. Get User's Investor Connections (`GET /api/investors/connections`)
app.get('/api/investors/connections', authenticateToken, (req, res) => {
    try {
        const connections = db.prepare(`
            SELECT id, investor_name, firm, ticket, status, created_at
            FROM investor_connections
            WHERE user_id = ?
            ORDER BY created_at DESC
        `).all(req.user.id);

        return res.json({ success: true, connections });
    } catch (err) {
        return res.status(500).json({ success: false, error: 'Failed to fetch connections.' });
    }
});

// 10. Record Investor Connection (`POST /api/investors/connect`)
app.post('/api/investors/connect', authenticateToken, (req, res) => {
    try {
        const { investorName, firm, ticket } = req.body;
        if (!investorName || !firm) {
            return res.status(400).json({ success: false, error: 'Investor name and firm are required.' });
        }

        const stmt = db.prepare(`
            INSERT INTO investor_connections (user_id, investor_name, firm, ticket, status)
            VALUES (?, ?, ?, ?, 'Intro Dispatched')
        `);
        const info = stmt.run(req.user.id, investorName.trim(), firm.trim(), ticket || '');

        return res.status(201).json({
            success: true,
            connection: {
                id: info.lastInsertRowid,
                investor_name: investorName,
                firm,
                status: 'Intro Dispatched'
            }
        });
    } catch (err) {
        return res.status(500).json({ success: false, error: 'Failed to record connection.' });
    }
});

// 11. Save User Financials (`POST /api/finance`)
app.post('/api/finance', authenticateToken, (req, res) => {
    try {
        const { cashInBank, monthlyBurn } = req.body;
        const cash = parseInt(cashInBank, 10) || 0;
        const burn = parseInt(monthlyBurn, 10) || 0;

        db.prepare('UPDATE users SET cash_in_bank = ?, monthly_burn = ? WHERE id = ?').run(cash, burn, req.user.id);

        return res.json({ success: true, cashInBank: cash, monthlyBurn: burn });
    } catch (err) {
        return res.status(500).json({ success: false, error: 'Failed to update financials.' });
    }
});

// ==================== GOOGLE GEMINI AI ENDPOINTS ====================
const gemini = require('./ai/gemini');

// 1. Generate Startup Pitch
app.post('/api/ai/generate-pitch', authenticateToken, async (req, res) => {
    try {
        const { startupName, description, targetMarket, fundingGoal } = req.body;

        if (!startupName || !description) {
            return res.status(400).json({ success: false, error: 'Startup name and description are required.' });
        }

        const result = await gemini.generateStartupPitch(
            startupName,
            description,
            targetMarket || 'Not specified',
            fundingGoal || 0
        );

        if (!result.success) {
            return res.status(500).json({ success: false, error: result.error });
        }

        return res.json({ success: true, pitch: result.pitch });
    } catch (err) {
        console.error('Pitch generation error:', err);
        return res.status(500).json({ success: false, error: 'Failed to generate pitch.' });
    }
});

// 2. Generate Business Plan
app.post('/api/ai/generate-business-plan', authenticateToken, async (req, res) => {
    try {
        const { startupName, industry, targetAudience, budget } = req.body;

        if (!startupName || !industry) {
            return res.status(400).json({ success: false, error: 'Startup name and industry are required.' });
        }

        const result = await gemini.generateBusinessPlan(
            startupName,
            industry,
            targetAudience || 'Not specified',
            budget || 0
        );

        if (!result.success) {
            return res.status(500).json({ success: false, error: result.error });
        }

        return res.json({ success: true, businessPlan: result.businessPlan });
    } catch (err) {
        console.error('Business plan error:', err);
        return res.status(500).json({ success: false, error: 'Failed to generate business plan.' });
    }
});

// 3. Generate Market Analysis
app.post('/api/ai/market-analysis', authenticateToken, async (req, res) => {
    try {
        const { product, targetMarket, competitors } = req.body;

        if (!product || !targetMarket) {
            return res.status(400).json({ success: false, error: 'Product and target market are required.' });
        }

        const result = await gemini.generateMarketAnalysis(
            product,
            targetMarket,
            competitors || 'Not specified'
        );

        if (!result.success) {
            return res.status(500).json({ success: false, error: result.error });
        }

        return res.json({ success: true, analysis: result.analysis });
    } catch (err) {
        console.error('Market analysis error:', err);
        return res.status(500).json({ success: false, error: 'Failed to generate market analysis.' });
    }
});

// 3.5 Competitor Intelligence & SWOT
app.post('/api/ai/competitor-analysis', authenticateToken, async (req, res) => {
    try {
        const competitor = typeof req.body.competitor === 'string'
            ? req.body.competitor.trim()
            : '';

        if (!competitor || competitor.length > 120) {
            return res.status(400).json({
                success: false,
                error: 'A competitor name up to 120 characters is required.'
            });
        }

        const result = await gemini.generateCompetitorAnalysis(competitor);

        if (!result.success) {
            return res.status(502).json({ success: false, error: result.error });
        }

        return res.json({ success: true, competitor, analysis: result.analysis });
    } catch (err) {
        console.error('Competitor analysis error:', err);
        return res.status(500).json({ success: false, error: 'Failed to analyze competitor.' });
    }
});

// 4. AI Chatbot
app.post('/api/ai/chat', authenticateToken, async (req, res) => {
    try {
        const { message } = req.body;

        if (!message) {
            return res.status(400).json({ success: false, error: 'Message is required.' });
        }

        const result = await gemini.chatWithAI(req.user.id, message);

        if (!result.success) {
            return res.status(500).json({ success: false, error: result.error });
        }

        return res.json({ success: true, reply: result.reply });
    } catch (err) {
        console.error('Chat error:', err);
        return res.status(500).json({ success: false, error: 'Failed to process chat message.' });
    }
});

// 5. Clear Chat History
app.post('/api/ai/clear-chat', authenticateToken, (req, res) => {
    try {
        gemini.clearChatHistory(req.user.id);
        return res.json({ success: true, message: 'Chat history cleared.' });
    } catch (err) {
        return res.status(500).json({ success: false, error: 'Failed to clear chat history.' });
    }
});

// ==================== GOOGLE OAUTH2 AUTHENTICATION (GMAIL) ====================

// Google OAuth Login Route
app.get('/auth/google',
    passport.authenticate('google', { scope: ['profile', 'email'] })
);

// Google OAuth Callback Route
app.get('/auth/google/callback',
    passport.authenticate('google', { failureRedirect: '/' }),
    (req, res) => {
        try {
            // Generate JWT token after successful OAuth
            const token = jwt.sign(
                { id: req.user.id, email: req.user.email },
                process.env.JWT_SECRET || 'startuphub_secure_production_secret_key_2026',
                { expiresIn: '24h' }
            );

            // Update last login
            db.prepare('UPDATE users SET last_login = CURRENT_TIMESTAMP WHERE id = ?').run(req.user.id);

            // Redirect to dashboard with token
            res.redirect(`/dashboard?token=${token}&name=${encodeURIComponent(req.user.name)}&email=${encodeURIComponent(req.user.email)}`);
        } catch (err) {
            console.error('OAuth callback error:', err);
            res.redirect('/?error=authentication_failed');
        }
    }
);

// Get OAuth User Info
app.get('/auth/oauth/user', (req, res) => {
    if (!req.isAuthenticated()) {
        return res.status(401).json({ success: false, error: 'Not authenticated' });
    }

    res.json({
        success: true,
        user: {
            id: req.user.id,
            name: req.user.name,
            email: req.user.email,
            role: req.user.role,
            startupName: req.user.startup_name,
            avatarInitials: req.user.avatar_initials
        }
    });
});

// Logout
app.post('/auth/logout', (req, res) => {
    req.logout((err) => {
        if (err) {
            return res.status(500).json({ success: false, error: 'Logout failed' });
        }
        res.json({ success: true, message: 'Logged out successfully' });
    });
});

// ==================== ROUTE FALLBACKS ====================
app.get('/login', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

app.get('/dashboard', (req, res) => {
    res.sendFile(path.join(__dirname, 'dashboard.html'));
});

// Start Server
app.listen(PORT, () => {
    console.log(`
    =======================================================
    StartupHub AI Pure User-Driven Server Online
    URL: http://localhost:${PORT}
    Security: Helmet WAF + Rate Limiting + Bcrypt + JWT
    SQL Database: SQLite3 (startuphub.db)
  =======================================================
    `);
});
