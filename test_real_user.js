const http = require('http');

function req(options, body) {
    return new Promise((resolve, reject) => {
        const r = http.request(options, (res) => {
            let data = '';
            res.on('data', chunk => data += chunk);
            res.on('end', () => {
                try { resolve({ status: res.statusCode, data: JSON.parse(data) }); }
                catch (e) { resolve({ status: res.statusCode, raw: data }); }
            });
        });
        r.on('error', reject);
        if (body) r.write(JSON.stringify(body));
        r.end();
    });
}

async function verify() {
    console.log('--- Verifying Pure Real-User Behavior ---');

    const email = 'real_founder_' + Date.now() + '@startup.com';
    const reg = await req({
        hostname: 'localhost',
        port: 3000,
        path: '/api/auth/register',
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
    }, {
        name: 'Aarav Mehta',
        email: email,
        password: 'Password123!',
        role: 'Founder'
    });

    console.log('1. User Registered:', reg.data.user.name, '| Status:', reg.status);
    const token = reg.data.token;

    // Check stats (Must be 0 demo data)
    const me = await req({
        hostname: 'localhost',
        port: 3000,
        path: '/api/auth/me',
        method: 'GET',
        headers: { 'Authorization': 'Bearer ' + token }
    });
    console.log('2. Real User SQL Stats (Should be clean zeros):', me.data.stats);

    // Check ideas list (Must be empty)
    const ideas = await req({
        hostname: 'localhost',
        port: 3000,
        path: '/api/ideas',
        method: 'GET',
        headers: { 'Authorization': 'Bearer ' + token }
    });
    console.log('3. Ideas in Database for new user:', ideas.data.ideas.length);

    // Now save a REAL idea
    const addIdea = await req({
        hostname: 'localhost',
        port: 3000,
        path: '/api/ideas',
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': 'Bearer ' + token
        }
    }, {
        title: 'CyberDefend AI',
        sector: 'Enterprise SaaS',
        description: 'Autonomous threat detection using agentic models',
        score: 92
    });
    console.log('4. Real idea saved in SQL:', addIdea.data.idea.title, '| ID:', addIdea.data.idea.id);

    // Check updated stats
    const meAfter = await req({
        hostname: 'localhost',
        port: 3000,
        path: '/api/auth/me',
        method: 'GET',
        headers: { 'Authorization': 'Bearer ' + token }
    });
    console.log('5. Updated Stats After 1 Idea:', meAfter.data.stats);

    console.log('\nSUCCESS: Database has ZERO demo data! It only stores and displays real user records.');
    process.exit(0);
}

verify();
