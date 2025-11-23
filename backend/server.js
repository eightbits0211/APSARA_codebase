require('dotenv').config();
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');
const itemRoutes = require('./routes/item');
const orderRoutes = require('./routes/order');
const retailerRoutes = require('./routes/retailer');

const app = express();
app.use(cors());
app.use(express.json());

// Root route to verify backend is running
app.get('/', (req, res) => {
  res.send('API is running...');
});

const startServer = async () => {
  try {
    const mongoServer = await MongoMemoryServer.create();
    const mongoUri = mongoServer.getUri();

    await mongoose.connect(mongoUri);
    console.log('MongoDB connected! (In-Memory)');

    // API Routes
    app.use('/api/auth', authRoutes);
    app.use('/api/users', userRoutes);
    app.use('/api/items', itemRoutes);
    app.use('/api/orders', orderRoutes);
    app.use('/api/retailers', retailerRoutes);

    const PORT = process.env.PORT || 5000;
    app.listen(PORT, () => console.log(`Server running at http://localhost:${PORT}`));
  } catch (err) {
    console.error(err);
  }
};

startServer();