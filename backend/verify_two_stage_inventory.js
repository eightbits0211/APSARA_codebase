const axios = require('axios');

const API_URL = 'http://localhost:5000/api';

async function verify() {
    try {
        console.log('--- VERIFYING TWO-STAGE INVENTORY ---');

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

        // 3. Retailer orders item
        console.log('3. Retailer orders 10 items...');
        const orderRes = await axios.post(`${API_URL}/orders`, {
            items: [{ item: whItemId, qty: 10 }],
            wholesaler: whId,
            retailer: retId,
            expectedDeliveryDate: new Date()
        });
        const orderId = orderRes.data._id;

        // 4. Wholesaler fulfills order
        console.log('4. Wholesaler fulfills order...');
        await axios.patch(`${API_URL}/orders/${orderId}/status`, { status: 'fulfilled', actor: whId });

        // 5. Check Warehouse (retailer_stock)
        console.log('5. Checking Warehouse Inventory...');
        const warehouseRes = await axios.get(`${API_URL}/items?seller=${retId}&type=retailer_stock`);
        const warehouseItem = warehouseRes.data.find(i => i.name === 'Wholesale Pen');

        if (!warehouseItem) throw new Error('Item not in Warehouse!');
        if (warehouseItem.quantity !== 10) throw new Error(`Warehouse qty incorrect. Expected 10, got ${warehouseItem.quantity}`);
        console.log('   SUCCESS: Warehouse has 10 items.');
        const warehouseItemId = warehouseItem._id;

        // 6. Publish to Storefront
        console.log('6. Publishing 5 items to Storefront...');
        await axios.post(`${API_URL}/retailers/publish`, {
            itemId: warehouseItemId,
            quantity: 5,
            price: 30 // Markup price
        });

        // 7. Check Warehouse and Storefront
        console.log('7. Checking Inventories...');
        const warehouseRes2 = await axios.get(`${API_URL}/items?seller=${retId}&type=retailer_stock`);
        const warehouseItem2 = warehouseRes2.data.find(i => i._id === warehouseItemId);
        if (warehouseItem2.quantity !== 5) throw new Error(`Warehouse qty incorrect after publish. Expected 5, got ${warehouseItem2.quantity}`);
        console.log('   SUCCESS: Warehouse has 5 items.');

        const storefrontRes = await axios.get(`${API_URL}/items?seller=${retId}&type=retailer`);
        const storefrontItem = storefrontRes.data.find(i => i.name === 'Wholesale Pen');
        if (!storefrontItem) throw new Error('Item not in Storefront!');
        if (storefrontItem.quantity !== 5) throw new Error(`Storefront qty incorrect. Expected 5, got ${storefrontItem.quantity}`);
        if (storefrontItem.price !== 30) throw new Error(`Storefront price incorrect. Expected 30, got ${storefrontItem.price}`);
        console.log('   SUCCESS: Storefront has 5 items at price 30.');

        // 8. Customer buys from Storefront
        console.log('8. Customer buys 2 items...');
        const custOrderRes = await axios.post(`${API_URL}/orders/customer`, {
            items: [{ item: storefrontItem._id, qty: 2 }],
            customer: custId,
            address: '123 St',
            paymentMode: 'COD'
        });
        const custOrderId = custOrderRes.data._id;

        // 9. Retailer ships
        console.log('9. Retailer ships...');
        await axios.patch(`${API_URL}/orders/${custOrderId}/status`, { status: 'shipped', actor: retId });

        // 10. Check Storefront
        console.log('10. Checking Storefront after sale...');
        const storefrontRes2 = await axios.get(`${API_URL}/items?seller=${retId}&type=retailer`);
        const storefrontItem2 = storefrontRes2.data.find(i => i._id === storefrontItem._id);
        if (storefrontItem2.quantity !== 3) throw new Error(`Storefront qty incorrect after sale. Expected 3, got ${storefrontItem2.quantity}`);
        console.log('   SUCCESS: Storefront has 3 items (5 - 2).');

        console.log('--- VERIFICATION PASSED ---');

    } catch (e) {
        console.error('VERIFICATION FAILED:', e.response ? e.response.data : e.message);
    }
}

verify();
