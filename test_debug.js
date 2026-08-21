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

async function check() {
    const res = await req({
        hostname: 'localhost',
        port: 3000,
        path: '/api/auth/register',
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
    }, {
        name: 'Aarav Mehta',
        email: 'aarav_' + Date.now() + '@startup.com',
        password: 'Password123!',
        role: 'Founder'
    });
    console.log('Response:', res);
}
check();
