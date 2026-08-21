// StartupHub AI - Real SQL Database Layer (SQLite3)
const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

const dbDir = path.join(__dirname);
if (!fs.existsSync(dbDir)) {
    fs.mkdirSync(dbDir, { recursive: true });
}

const dbPath = path.join(dbDir, 'startuphub.db');
const db = new Database(dbPath);

// Enable WAL mode for high performance & ACID compliance
db.pragma('journal_mode = WAL');

// Helper to safely add column if not exists
function ensureColumn(table, column, definition) {
    try {
        const columns = db.prepare(`PRAGMA table_info(${table})`).all().map(c => c.name);
        if (!columns.includes(column)) {
            db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
        }
    } catch (e) {
        console.warn(`Column check note for ${table}.${column}:`, e.message);
    }
}

// Initialize Clean Production SQL Tables
function initDatabase() {
    // 1. Users Table
    db.exec(`
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            email TEXT UNIQUE NOT NULL,
            role TEXT NOT NULL DEFAULT 'Founder',
            password_hash TEXT NOT NULL,
            startup_name TEXT DEFAULT '',
            avatar_initials TEXT DEFAULT 'SH',
            cash_in_bank INTEGER DEFAULT 0,
            monthly_burn INTEGER DEFAULT 0,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            last_login DATETIME
        );
    `);

    // Ensure columns for upgrades
    ensureColumn('users', 'cash_in_bank', 'INTEGER DEFAULT 0');
    ensureColumn('users', 'monthly_burn', 'INTEGER DEFAULT 0');
    ensureColumn('users', 'startup_name', "TEXT DEFAULT ''");
    ensureColumn('users', 'avatar_initials', "TEXT DEFAULT 'SH'");
    ensureColumn('users', 'google_id', 'TEXT');

    // 2. Ideas Table
    db.exec(`
        CREATE TABLE IF NOT EXISTS ideas (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            title TEXT NOT NULL,
            sector TEXT NOT NULL,
            target_audience TEXT,
            description TEXT NOT NULL,
            score INTEGER DEFAULT 0,
            market_analysis TEXT,
            tech_stack TEXT,
            monetization TEXT,
            risks TEXT,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        );
    `);

    ensureColumn('ideas', 'market_analysis', 'TEXT');
    ensureColumn('ideas', 'tech_stack', 'TEXT');
    ensureColumn('ideas', 'monetization', 'TEXT');
    ensureColumn('ideas', 'risks', 'TEXT');

    // 3. Saved Pitch Decks Table
    db.exec(`
        CREATE TABLE IF NOT EXISTS pitch_decks (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            company_name TEXT NOT NULL,
            value_prop TEXT NOT NULL,
            slides_json TEXT NOT NULL,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        );
    `);

    // 4. Investor Connections Table
    db.exec(`
        CREATE TABLE IF NOT EXISTS investor_connections (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            investor_name TEXT NOT NULL,
            firm TEXT NOT NULL,
            ticket TEXT DEFAULT '',
            status TEXT DEFAULT 'Pending Intro',
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        );
    `);

    ensureColumn('investor_connections', 'ticket', "TEXT DEFAULT ''");

    // 5. Audit & Security Logs Table
    db.exec(`
        CREATE TABLE IF NOT EXISTS security_logs (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            event_type TEXT NOT NULL,
            email TEXT,
            ip_address TEXT,
            user_agent TEXT,
            status TEXT NOT NULL,
            timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
        );
    `);

    console.log('SQLite Production Database Schema synchronized at:', dbPath);
}

initDatabase();

module.exports = db;
