const mongoose = require('mongoose');

const orderSchema = new mongoose.Schema({
  items: [{ item: { type: mongoose.Schema.Types.ObjectId, ref: 'Item' }, qty: Number }],
  customer: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  address: String,
  paymentMode: { type: String, enum: ['COD', 'card', 'upi'] }, // optional
  retailer: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  wholesaler: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  status: { type: String, enum: ['pending', 'placed', 'shipped', 'delivered', 'fulfilled', 'cancelled'], default: 'pending' },
  placedAt: { type: Date, default: Date.now },
  fulfilledAt: Date,
  notes: String,
  expectedDeliveryDate: Date,
  paymentStatus: { type: String, enum: ['pending', 'paid', 'failed'], default: 'pending' },
  transactionId: String
});

// Ensure model is only defined once (avoid OverwriteModelError in dev hot-reload)
const MODEL_NAME = 'Order';
if (mongoose.models && mongoose.models[MODEL_NAME]) {
  module.exports = mongoose.models[MODEL_NAME];
} else {
  module.exports = mongoose.model(MODEL_NAME, orderSchema);
}