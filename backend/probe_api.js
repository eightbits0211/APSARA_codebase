const axios = require('axios');

const API_URL = 'http://localhost:5000/api';

async function probe() {
    try {
        console.log('0. Checking API Health...');
        try {
            const health = await axios.get('http://localhost:5000/');
            console.log('   API Status:', health.data);
        } catch (e) {
            console.error('   API Health Check Failed:', e.message);
            return;
        }

        console.log('1. Registering Retailer...');
        const retailerEmail = `retailer_${Date.now()}@test.com`;
        const retailerPassword = 'password123';
        let retailerId;
        try {
            await axios.post(`${API_URL}/auth/register`, {
                name: 'Test Retailer',
                email: retailerEmail,
                password: retailerPassword,
                role: 'retailer',
                location: 'Test City'
            });
            console.log('   Registered successfully, logging in...');

            const loginRes = await axios.post(`${API_URL}/auth/login`, {
                email: retailerEmail,
                password: retailerPassword
            });
            retailerId = loginRes.data.id;
            console.log('   Logged in Retailer:', retailerId);
        } catch (e) {
            console.error('   Auth failed:', e.response ? e.response.data : e.message);
            return;
        }

        console.log('2. Adding Retailer Item...');
        try {
            const itemRes = await axios.post(`${API_URL}/items`, {
                name: 'Probe Pencil',
                price: 10,
                quantity: 100,
                category: 'Pencils',
                description: 'A test pencil',
                seller: retailerId,
                type: 'retailer'
            });
            console.log('   Item Added:', itemRes.data._id);

            console.log('3. Fetching items as Customer (type=retailer)...');
            const fetchRes = await axios.get(`${API_URL}/items?type=retailer`);
            const items = fetchRes.data;
            console.log(`   Fetched ${items.length} items.`);

            const found = items.find(i => i._id === itemRes.data._id);
            if (found) {
                console.log('SUCCESS: Item found in customer fetch list!');
            } else {
                console.error('FAILURE: Item NOT found in customer fetch list.');
                console.log('   Items returned:', items.map(i => `${i.name} (${i.type})`));
            }
        } catch (e) {
            console.error('   Item operation failed:', e.response ? e.response.data : e.message);
        }

    } catch (e) {
        console.error('PROBE FAILED:', e.message);
    }
}

probe();
