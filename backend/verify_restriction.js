const axios = require('axios');

const API_URL = 'http://localhost:5000/api';

async function verify() {
    try {
        console.log('--- VERIFYING RETAILER RESTRICTION ---');

        const retEmail = `ret_rest_${Date.now()}@test.com`;
        const password = 'password123';

        // Register Retailer
        await axios.post(`${API_URL}/auth/register`, { name: 'RET', email: retEmail, password, role: 'retailer', location: 'Loc' });
        const retLogin = await axios.post(`${API_URL}/auth/login`, { email: retEmail, password });
        const retToken = retLogin.data.token;
        const retId = retLogin.data.id;

        console.log('1. Retailer trying to create item...');
        try {
            await axios.post(`${API_URL}/items`, {
                name: 'Illegal Item', price: 100, quantity: 100, category: 'Pens', seller: retId, type: 'retailer'
            }, { headers: { 'x-auth-token': retToken } });

            console.error('FAILED: Retailer was able to create item!');
            process.exit(1);
        } catch (e) {
            if (e.response && e.response.status === 403) {
                console.log('   SUCCESS: Retailer blocked (403 Forbidden).');
            } else {
                console.error('FAILED: Unexpected error:', e.response ? e.response.status : e.message);
                process.exit(1);
            }
        }

        console.log('--- VERIFICATION PASSED ---');

    } catch (e) {
        console.error('VERIFICATION FAILED:', e.response ? e.response.data : e.message);
        process.exit(1);
    }
}

verify();
