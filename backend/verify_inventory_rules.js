const axios = require('axios');

const API_URL = 'http://localhost:5000/api';

async function verify() {
    try {
        console.log('--- VERIFYING INVENTORY RULES ---');

        // 1. Setup Users
        console.log('1. Creating Users...');
        const whEmail = `wh_${Date.now()}@test.com`;
        const retEmail = `ret_${Date.now()}@test.com`;
        const custEmail = `cust_${Date.now()}@test.com`;
        const password = 'password123';

        // Register Wholesaler
        await axios.post(`${API_URL}/auth/register`, { name: 'WH', email: whEmail, password, role: 'wholesaler', location: 'Loc' });
        const whLogin = await axios.post(`${API_URL}/auth/login`, { email: whEmail, password });
        const whId = whLogin.data.id;
        const whToken = whLogin.data.token;

        // Register Retailer
        await axios.post(`${API_URL}/auth/register`, { name: 'RET', email: retEmail, password, role: 'retailer', location: 'Loc' });
        const retLogin = await axios.post(`${API_URL}/auth/login`, { email: retEmail, password });
        const retId = retLogin.data.id;

        // Register Customer
        await axios.post(`${API_URL}/auth/register`, { name: 'CUST', email: custEmail, password, role: 'customer', location: 'Loc' });
        const custLogin = await axios.post(`${API_URL}/auth/login`, { email: custEmail, password });
        const custId = custLogin.data.id;

        console.log('   Users created.');

        // 2. Wholesaler creates item
        console.log('2. Wholesaler creates item...');
        const whItemRes = await axios.post(`${API_URL}/items`, {
            name: 'Wholesale Pen', price: 5, quantity: 1000, category: 'Pens', description: 'Bulk', seller: whId, type: 'wholesaler'
        }, { headers: { 'x-auth-token': whToken } });
        const whItemId = whItemRes.data._id;
        console.log('   Wholesaler Item:', whItemId);

        // 3. Retailer orders item
        console.log('3. Retailer orders 50 items...');
        const orderRes = await axios.post(`${API_URL}/orders`, {
            items: [{ item: whItemId, qty: 50 }],
            wholesaler: whId,
            retailer: retId,
            expectedDeliveryDate: new Date()
        });
        const orderId = orderRes.data._id;

        // 4. Wholesaler fulfills order
        console.log('4. Wholesaler fulfills order...');
        await axios.patch(`${API_URL}/orders/${orderId}/status`, { status: 'fulfilled', actor: whId });

        // 5. Check Retailer Inventory
        console.log('5. Checking Retailer Inventory...');
        const retInvRes = await axios.get(`${API_URL}/items?seller=${retId}`);
        const retItem = retInvRes.data.find(i => i.name === 'Wholesale Pen');

        if (!retItem) throw new Error('Retailer item not created after fulfillment!');
        if (retItem.quantity !== 50) throw new Error(`Retailer quantity incorrect. Expected 50, got ${retItem.quantity}`);
        console.log('   SUCCESS: Retailer has 50 items.');
        const retItemId = retItem._id;

        // 6. Customer orders item from Retailer
        console.log('6. Customer orders 10 items from Retailer...');
        const custOrderRes = await axios.post(`${API_URL}/orders/customer`, {
            items: [{ item: retItemId, qty: 10 }],
            customer: custId,
            address: '123 St',
            paymentMode: 'COD'
        });
        const custOrderId = custOrderRes.data._id;

        // 7. Retailer ships order
        console.log('7. Retailer ships order...');
        await axios.patch(`${API_URL}/orders/${custOrderId}/status`, { status: 'shipped', actor: retId });

        // 8. Check Retailer Inventory again
        console.log('8. Checking Retailer Inventory after shipping...');
        const retInvRes2 = await axios.get(`${API_URL}/items?seller=${retId}`);
        const retItem2 = retInvRes2.data.find(i => i._id === retItemId);

        if (retItem2.quantity !== 40) throw new Error(`Retailer quantity incorrect after shipping. Expected 40, got ${retItem2.quantity}`);
        console.log('   SUCCESS: Retailer has 40 items (50 - 10).');

        console.log('--- VERIFICATION PASSED ---');

    } catch (e) {
        console.error('VERIFICATION FAILED:', e.response ? e.response.data : e.message);
    }
}

verify();
