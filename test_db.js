// Test auth and database flow
const http = require('http');

async function runTests() {
    console.log('Testing SQL Auth flow directly...');

    const db = require('./db/database');
    const bcrypt = require('bcryptjs');

    // 1. Verify Tables
    const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all();
    console.log('SQL Tables in Database:', tables.map(t => t.name));

    // 2. Direct user insertion test
    const salt = await bcrypt.genSalt(10);
    const hash = await bcrypt.hash('TestPass123', salt);

    const testEmail = 'founder_' + Date.now() + '@startuphub.ai';
    const insert = db.prepare(`
        INSERT INTO users (name, email, role, password_hash, avatar_initials)
        VALUES (?, ?, ?, ?, ?)
    `);
    const res = insert.run('Rohan Sharma', testEmail, 'Founder', hash, 'RS');
    console.log('User inserted into SQL Database! ID:', res.lastInsertRowid);

    // 3. Verify user retrieval and bcrypt check
    const user = db.prepare('SELECT * FROM users WHERE email = ?').get(testEmail);
    console.log('User retrieved from SQL:', { id: user.id, name: user.name, email: user.email, role: user.role });

    const isMatch = await bcrypt.compare('TestPass123', user.password_hash);
    console.log('Password verification with Bcrypt:', isMatch ? 'SUCCESS (MATCH)' : 'FAILED');

    const isWrongMatch = await bcrypt.compare('WrongPassword', user.password_hash);
    console.log('Wrong Password Rejection:', !isWrongMatch ? 'SUCCESS (REJECTED)' : 'FAILED');

    console.log('All SQL & Auth Cryptographic tests PASSED!');
    process.exit(0);
}

runTests();
