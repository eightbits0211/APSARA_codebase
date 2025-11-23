const axios = require('axios');

const API_URL = 'http://localhost:5000/api';

async function verify() {
    try {
        console.log('--- REPRODUCING RETAILER ORDER ISSUE (WITH TOKEN) ---');

        // 1. Create Wholesaler
        const whEmail = `wh_order_v2_${Date.now()}@test.com`;
        const password = 'password123';
        const whReg = await axios.post(`${API_URL}/auth/register`, { name: 'WH', email: whEmail, password, role: 'wholesaler', location: 'Loc' });
        const whLogin = await axios.post(`${API_URL}/auth/login`, { email: whEmail, password });
        const whId = whLogin.data.id;
        const whToken = whLogin.data.token;

        // 2. Create Item
        const itemRes = await axios.post(`${API_URL}/items`, {
            name: 'Order Item', price: 10, quantity: 100, category: 'Pens', seller: whId, type: 'wholesaler'
        }, { headers: { 'x-auth-token': whToken } });
        const itemId = itemRes.data._id;

        // 3. Create Retailer
        const retEmail = `ret_order_v2_${Date.now()}@test.com`;
        await axios.post(`${API_URL}/auth/register`, { name: 'RET', email: retEmail, password, role: 'retailer', location: 'Loc' });
        const retLogin = await axios.post(`${API_URL}/auth/login`, { email: retEmail, password });
        const retId = retLogin.data.id;
        const retToken = retLogin.data.token;

        console.log('Retailer ID:', retId);
        console.log('Wholesaler ID:', whId);
        console.log('Item ID:', itemId);

        // 4. Attempt to place order WITH auth token
        console.log('Attempting to place order with token...');
        const payload = {
            items: [{ item: itemId, qty: 5 }],
            wholesaler: whId,
            retailer: retId,
            notes: 'Test order'
        };

        try {
            const orderRes = await axios.post(`${API_URL}/orders`, payload, { headers: { 'x-auth-token': retToken } });
            console.log('SUCCESS: Order placed.', orderRes.data._id);
        } catch (e) {
            console.error('FAILED to place order:', e.response ? e.response.data : e.message);
            process.exit(1);
        }

        console.log('--- VERIFICATION PASSED ---');

    } catch (e) {
        console.error('SETUP FAILED:', e.response ? e.response.data : e.message);
        process.exit(1);
    }
}

verify();
