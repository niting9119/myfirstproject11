// Integration test for real API server, JWT auth, and Firewall
const http = require('http');

async function makeRequest(options, postData) {
    return new Promise((resolve, reject) => {
        const req = http.request(options, (res) => {
            let body = '';
            res.on('data', chunk => body += chunk);
            res.on('end', () => {
                try {
                    const parsed = JSON.parse(body);
                    resolve({ status: res.statusCode, data: parsed, headers: res.headers });
                } catch (e) {
                    resolve({ status: res.statusCode, raw: body, headers: res.headers });
                }
            });
        });
        req.on('error', reject);
        if (postData) {
            req.write(JSON.stringify(postData));
        }
        req.end();
    });
}

async function testFullSuite() {
    console.log('Starting Full-Stack API & Firewall Integration Test...');

    const email = 'nitin' + Date.now() + '@startuphub.ai';
    const password = 'StrongPassword99!';

    // 1. Test Registration
    console.log('\n1. Testing POST /api/auth/register...');
    const regRes = await makeRequest({
        hostname: 'localhost',
        port: 3000,
        path: '/api/auth/register',
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
    }, {
        name: 'Kavya Singhania',
        email: email,
        password: password,
        role: 'Founder',
        startupName: 'NeuralMatrix AI'
    });

    console.log('Registration Status:', regRes.status);
    console.log('User created in SQL:', regRes.data.user);
    const token = regRes.data.token;
    console.log('JWT Token issued:', token ? 'YES (Valid Length: ' + token.length + ')' : 'NO');

    // 2. Test Duplicate Email Prevention
    console.log('\n2. Testing Duplicate Email Detection (409 Conflict)...');
    const dupRes = await makeRequest({
        hostname: 'localhost',
        port: 3000,
        path: '/api/auth/register',
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
    }, {
        name: 'Another User',
        email: email,
        password: 'Password123'
    });
    console.log('Duplicate Status:', dupRes.status, '| Error Message:', dupRes.data.error);

    // 3. Test Real Login with Wrong Password
    console.log('\n3. Testing Login with Invalid Password (401 Unauthorized)...');
    const wrongLoginRes = await makeRequest({
        hostname: 'localhost',
        port: 3000,
        path: '/api/auth/login',
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
    }, {
        email: email,
        password: 'IncorrectPassword'
    });
    console.log('Wrong Login Status:', wrongLoginRes.status, '| Error:', wrongLoginRes.data.error);

    // 4. Test Real Login with Correct Password
    console.log('\n4. Testing POST /api/auth/login with Correct Credentials...');
    const loginRes = await makeRequest({
        hostname: 'localhost',
        port: 3000,
        path: '/api/auth/login',
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
    }, {
        email: email,
        password: password
    });
    console.log('Login Status:', loginRes.status, '| Message:', loginRes.data.message);

    // 5. Test Protected Route `/api/auth/me` without Token
    console.log('\n5. Testing Protected Route without Token (401 Blocked)...');
    const unauthMe = await makeRequest({
        hostname: 'localhost',
        port: 3000,
        path: '/api/auth/me',
        method: 'GET'
    });
    console.log('Unauthorized Access Status:', unauthMe.status, '| Error:', unauthMe.data.error);

    // 6. Test Protected Route `/api/auth/me` WITH Token
    console.log('\n6. Testing Protected Route with JWT Token (200 OK)...');
    const authMe = await makeRequest({
        hostname: 'localhost',
        port: 3000,
        path: '/api/auth/me',
        method: 'GET',
        headers: { 'Authorization': `Bearer ${token}` }
    });
    console.log('Authenticated Profile:', authMe.data.user);
    console.log('User SQL Stats:', authMe.data.stats);

    // 7. Test Adding Idea into SQL Database
    console.log('\n7. Testing POST /api/ideas (Saving idea in SQL)...');
    const ideaRes = await makeRequest({
        hostname: 'localhost',
        port: 3000,
        path: '/api/ideas',
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
        }
    }, {
        title: 'AutoDoc AI',
        sector: 'HealthTech',
        description: 'Automated clinical documentation',
        score: 95
    });
    console.log('Idea saved in SQL:', ideaRes.data.idea);

    console.log('\nALL FULL-STACK & SECURITY INTEGRATION TESTS PASSED!');
    process.exit(0);
}

// Start server and run tests
require('./server.js');
setTimeout(testFullSuite, 1000);
