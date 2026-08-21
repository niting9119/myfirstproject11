// Google OAuth2 Configuration for Gmail Authentication
const passport = require('passport');
const GoogleStrategy = require('passport-google-oauth20').Strategy;
const db = require('../db/database');
const jwt = require('jsonwebtoken');
require('dotenv').config();

const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID || 'your_client_id_here';
const GOOGLE_CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET || 'your_client_secret_here';
const CALLBACK_URL = process.env.GOOGLE_CALLBACK_URL || 'http://localhost:3000/auth/google/callback';
const JWT_SECRET = process.env.JWT_SECRET || 'startuphub_secure_production_secret_key_2026';

// Configure Google OAuth Strategy
passport.use(new GoogleStrategy({
    clientID: GOOGLE_CLIENT_ID,
    clientSecret: GOOGLE_CLIENT_SECRET,
    callbackURL: CALLBACK_URL
}, async (accessToken, refreshToken, profile, done) => {
    try {
        const email = profile.emails[0].value;
        const name = profile.displayName;
        const googleId = profile.id;
        const avatar = profile.photos[0]?.value || null;

        // Check if user exists
        let user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);

        if (!user) {
            // Create new user via Google OAuth
            const stmt = db.prepare(`
                INSERT INTO users (name, email, role, startup_name, avatar_initials, cash_in_bank, monthly_burn, google_id, password_hash)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            `);

            const initials = name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
            const placeholderHash = 'oauth_' + googleId; // Placeholder for OAuth users

            const info = stmt.run(
                name,
                email,
                'Founder',
                '',
                initials || 'SH',
                0,
                0,
                googleId,
                placeholderHash
            );

            user = {
                id: info.lastInsertRowid,
                name: name,
                email: email,
                role: 'Founder',
                startup_name: '',
                avatar_initials: initials || 'SH',
                google_id: googleId
            };
        } else {
            // Update existing user with Google ID if not already set
            if (!user.google_id) {
                db.prepare('UPDATE users SET google_id = ? WHERE email = ?').run(googleId, email);
                user.google_id = googleId;
            }
        }

        return done(null, user);
    } catch (error) {
        console.error('Google OAuth error:', error);
        return done(error, null);
    }
}));

// Serialize user
passport.serializeUser((user, done) => {
    done(null, user.id);
});

// Deserialize user
passport.deserializeUser((id, done) => {
    try {
        const user = db.prepare('SELECT * FROM users WHERE id = ?').get(id);
        done(null, user);
    } catch (error) {
        done(error, null);
    }
});

module.exports = passport;
