const express = require('express');
const mongoose = require('mongoose');
const Item = require('../models/Item');
const auth = require('../middleware/auth');
const router = express.Router();

/**
 * Helper: escape a user string so it can be safely used in a Mongo $regex
 */
function escapeRegexForMongo(text) {
  if (typeof text !== 'string') return '';
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * GET /api/items
 * - Query params supported:
 *   - q (search string; matches name or description, case-insensitive)
 *   - category
 *   - region
 *   - type
 *   - minrating (numeric)
 *   - limit (numeric)
 *
 * Returns an array of items (normalized from several possible response shapes).
 */
router.get('/', async (req, res) => {
  try {
    const { region, type, q, category, minrating, limit } = req.query;
    const filter = {};

    if (region) filter.region = region;
    if (type) filter.type = type;
    if (category) filter.category = category;

    if (q) {
      const escaped = escapeRegexForMongo(q.trim());
      // search by name OR description (case-insensitive)
      filter.$or = [
        { name: { $regex: escaped, $options: 'i' } },
        { description: { $regex: escaped, $options: 'i' } }
      ];
    }

    let query = Item.find(filter).sort({ createdAt: -1 });

    const lim = parseInt(limit, 10);
    if (!isNaN(lim) && lim > 0) query = query.limit(lim);

    const docs = await query.populate('seller', 'name').lean().exec();

    // If minrating supplied, filter in JS (reviews are embedded)
    let items = docs || [];
    if (minrating !== undefined) {
      const min = Number(minrating) || 0;
      items = items.filter(item => {
        const reviews = item.reviews || [];
        if (reviews.length === 0) return false;
        const sum = reviews.reduce((acc, r) => acc + (r.rating || 0), 0);
        const avg = reviews.length ? sum / reviews.length : 0;
        return avg >= min;
      });
    }

    res.json(items);
  } catch (e) {
    console.error("GET /api/items error:", e);
    res.status(500).json({ message: 'Server error fetching items' });
  }
});

/**
 * POST /api/items
 * Create a new item
 */
router.post('/', auth, async (req, res) => {
  try {
    const { name, image, price, quantity, region, description, seller, type, category } = req.body;

    // 1. Restrict creation: Only Wholesalers can create new items
    if (req.user.role !== 'wholesaler') {
      return res.status(403).json({ message: 'Only wholesalers can create new items' });
    }

    // 2. Ensure type is 'wholesaler'
    if (type && type !== 'wholesaler') {
      return res.status(400).json({ message: 'Wholesalers can only create wholesaler items' });
    }

    if (!name) return res.status(400).json({ message: "Name is required" });

    const item = new Item({
      name,
      image: image || '',
      price: Number(price) || 0,
      quantity: Number(quantity) || 0,
      region: region || '',
      description: description || '',
      seller: seller || null,
      type: type || 'retailer',
      category: category || ''
    });

    await item.save();
    res.status(201).json(item);
  } catch (e) {
    console.error("POST /api/items error:", e);
    res.status(500).json({ message: e.message || 'Server error creating item' });
  }
});

/**
 * PUT /api/items/:id
 * Update item
 */
router.put('/:id', async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: 'Invalid item id' });
    }
    const item = await Item.findByIdAndUpdate(req.params.id, req.body, { new: true }).exec();
    if (!item) return res.status(404).json({ message: 'Item not found' });
    res.json(item);
  } catch (e) {
    console.error("PUT /api/items/:id error:", e);
    res.status(500).json({ message: e.message || 'Server error updating item' });
  }
});

/**
 * DELETE /api/items/:id
 */
router.delete('/:id', auth, async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: 'Invalid item id' });
    }
    const item = await Item.findById(req.params.id);
    if (!item) return res.status(404).json({ message: 'Item not found' });

    // Check ownership
    if (String(item.seller) !== String(req.user.id)) {
      return res.status(403).json({ message: 'Not authorized to delete this item' });
    }

    await Item.findByIdAndDelete(req.params.id).exec();
    res.json({ message: "Item deleted" });
  } catch (e) {
    console.error("DELETE /api/items/:id error:", e);
    res.status(500).json({ message: e.message || 'Server error deleting item' });
  }
});

/**
 * POST /api/items/:id/review
 * Add a review to an item
 */
router.post('/:id/review', async (req, res) => {
  try {
    const { rating, comment, customer } = req.body;
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: 'Invalid item id' });
    }
    const item = await Item.findById(req.params.id);
    if (!item) return res.status(404).json({ message: "Item not found" });

    // push review with timestamp
    item.reviews = item.reviews || [];
    item.reviews.push({
      rating: Number(rating) || 0,
      comment: comment || '',
      customer: customer || null,
      date: new Date()
    });
    await item.save();
    res.json(item);
  } catch (e) {
    console.error("POST /api/items/:id/review error:", e);
    res.status(500).json({ message: e.message || 'Server error adding review' });
  }
});

/**
 * GET /api/items/:id/stock
 */
router.get('/:id/stock', async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: 'Invalid item id' });
    }
    const item = await Item.findById(req.params.id).select('quantity').lean().exec();
    if (!item) return res.status(404).json({ message: 'Item not found' });
    res.json({ quantity: item.quantity || 0 });
  } catch (e) {
    console.error("GET /api/items/:id/stock error:", e);
    res.status(500).json({ message: 'Server error' });
  }
});

/**
 * GET /api/items/retailers/:retailerId/reviews
 * Returns items sold by retailer with reviews and average rating
 *
 * NOTE: placed before the '/:id' route so it is not shadowed.
 */
router.get('/retailers/:retailerId/reviews', async (req, res) => {
  try {
    const retailerId = req.params.retailerId;
    if (!mongoose.Types.ObjectId.isValid(retailerId)) {
      return res.status(400).json({ message: 'Invalid retailer id' });
    }

    const items = await Item.find({ seller: retailerId }).select('name reviews').lean().exec();

    const result = items.map(it => {
      const reviews = it.reviews || [];
      const avg = reviews.length ? (reviews.reduce((s, r) => s + (r.rating || 0), 0) / reviews.length) : 0;
      return {
        itemId: it._id,
        name: it.name,
        avgRating: Number(avg.toFixed(1)),
        reviews
      };
    });

    return res.json(result);
  } catch (e) {
    console.error("GET /api/items/retailers/:retailerId/reviews error:", e);
    res.status(500).json({ message: 'Server error' });
  }
});

/**
 * GET /api/items/:id
 * Should be the last GET with :id param so more specific routes are matched first.
 */
router.get('/:id', async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: 'Invalid item id' });
    }
    const item = await Item.findById(req.params.id).exec();
    if (!item) return res.status(404).json({ message: "Item not found" });
    res.json(item);
  } catch (e) {
    console.error("GET /api/items/:id error:", e);
    res.status(500).json({ message: e.message || 'Server error' });
  }
});

module.exports = router;