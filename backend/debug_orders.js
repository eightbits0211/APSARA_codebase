const mongoose = require('mongoose');
const User = require('./models/User');
const Item = require('./models/Item');
const Order = require('./models/Order');

mongoose.connect('mongodb://localhost:27017/apsara_stationery', {
    useNewUrlParser: true,
    useUnifiedTopology: true,
});

async function debug() {
    try {
        console.log('--- USERS ---');
        const users = await User.find({});
        users.forEach(u => console.log(`${u._id} - ${u.name} (${u.role})`));

        console.log('\n--- ITEMS ---');
        const items = await Item.find({});
        items.forEach(i => console.log(`${i._id} - ${i.name} - Seller: ${i.seller} - Type: ${i.type}`));

        console.log('\n--- ORDERS ---');
        const orders = await Order.find({}).populate('items.item');
        orders.forEach(o => {
            console.log(`Order ${o._id} - Customer: ${o.customer} - Status: ${o.status}`);
            o.items.forEach(it => {
                if (it.item) {
                    console.log(`  Item: ${it.item.name} - Seller: ${it.item.seller}`);
                } else {
                    console.log(`  Item: ${it.item} (Not populated or null)`);
                }
            });
        });

    } catch (e) {
        console.error(e);
    } finally {
        mongoose.disconnect();
    }
}

debug();
