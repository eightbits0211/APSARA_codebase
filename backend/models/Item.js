const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema({
  customer: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  rating: { type: Number, min: 1, max: 5, required: true },
  comment: String,
  date: { type: Date, default: Date.now }
});

const itemSchema = new mongoose.Schema({
  name: String,
  image: String,
  price: Number,
  quantity: Number,
  region: String,
  description: String,
  category: { type: String, enum: ["Pens", "Pencils", "Markers", "Erasers", "Notebooks", "Crayons", "Others"], required: true },
  seller: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  type: { type: String, enum: ['retailer', 'wholesaler', 'retailer_stock'] },
  reviews: [reviewSchema] // add this field!
}, { timestamps: true });

module.exports = mongoose.model('Item', itemSchema);

