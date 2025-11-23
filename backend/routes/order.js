const express = require('express');
const mongoose = require('mongoose');
const Item = require('../models/Item');
const User = require('../models/User');
const router = express.Router();

// load Order model at runtime to avoid circular require issues
function getOrderModel() {
  return require('../models/Order');
}
function ensureModel(res, Model, modelName = 'Model') {
  if (!Model || typeof Model.find !== 'function') {
    console.error(`${modelName} is not a valid model`, Model);
    res.status(500).json({ message: `${modelName} not available on server` });
    return false;
  }
  return true;
}

// helper: escape regex for name matching
function escapeRegExp(string) {
  return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Create retailer -> wholesaler order
 * POST /api/orders
 */
router.post('/', async (req, res) => {
  try {
    const Order = getOrderModel();
    if (!ensureModel(res, Order, 'Order')) return;

    const { items, wholesaler, retailer, notes, paymentStatus, transactionId, paymentMode } = req.body;

    if (!items || !items.length) {
      return res.status(400).json({ message: "No items in order" });
    }
    if (!wholesaler) {
      return res.status(400).json({ message: "Wholesaler is required" });
    }

    // Verify items exist
    for (let i of items) {
      const itemDoc = await Item.findById(i.item);
      if (!itemDoc) return res.status(404).json({ message: `Item ${i.item} not found` });
    }

    const order = new Order({
      items,
      wholesaler,
      retailer, // optional if not passed, but usually passed from frontend
      notes,
      status: 'placed',
      placedAt: Date.now(),
      paymentStatus: paymentStatus || 'pending',
      transactionId,
      paymentMode: paymentMode || 'card' // Default to card if not specified
    });

    await order.save();

    const saved = await Order.findById(order._id)
      .populate('items.item')
      .populate('retailer', '-password')
      .populate('wholesaler', '-password');

    res.status(201).json(saved);
  } catch (e) {
    console.error("Error in POST /api/orders:", e);
    res.status(500).json({ message: e.message || 'Server error creating order' });
  }
});

/**
 * Customer places order
 * POST /api/orders/customer
 */
router.post('/customer', async (req, res) => {
  try {
    const Order = getOrderModel();
    if (!ensureModel(res, Order, 'Order')) return;

    const { items, customer, address, paymentMode, paymentStatus, transactionId } = req.body;
    if (!Array.isArray(items) || items.length === 0) return res.status(400).json({ message: 'No items to order' });

    for (let i of items) {
      let original = await Item.findById(i.item);
      if (!original) return res.status(404).json({ message: `Item not found` });
    }

    const order = new Order({
      items, customer, address, paymentMode,
      status: 'placed',
      placedAt: Date.now(),
      paymentStatus: paymentStatus || 'pending',
      transactionId
    });
    await order.save();
    const saved = await Order.findById(order._id).populate('items.item').populate('customer', '-password');
    res.status(201).json(saved);
  } catch (e) {
    console.error("Error in POST /api/orders/customer:", e);
    res.status(500).json({ message: e.message || 'Server error placing customer order' });
  }
});

/**
 * GET customer orders for customer portal
 * GET /api/orders/customer/:customerId
 */
router.get('/customer/:customerId', async (req, res) => {
  try {
    const Order = getOrderModel();
    if (!ensureModel(res, Order, 'Order')) return;

    const customerId = req.params.customerId;
    if (!mongoose.Types.ObjectId.isValid(customerId)) {
      return res.status(400).json({ message: 'Invalid customer id' });
    }

    const orders = await Order.find({ customer: customerId })
      .populate('items.item')
      .populate('customer', '-password')
      .sort({ placedAt: -1 });

    res.json(orders);
  } catch (e) {
    console.error("Error in GET /api/orders/customer/:customerId:", e);
    res.status(500).json({ message: 'Server error fetching customer orders' });
  }
});

/**
 * Get wholesaler's orders
 * GET /api/orders/for-wholesaler/:wholesalerId
 */
router.get('/for-wholesaler/:wholesalerId', async (req, res) => {
  try {
    const Order = getOrderModel();
    if (!ensureModel(res, Order, 'Order')) return;

    const wholesalerId = req.params.wholesalerId;
    if (!mongoose.Types.ObjectId.isValid(wholesalerId)) {
      return res.status(400).json({ message: 'Invalid wholesaler id' });
    }

    const orders = await Order.find({ wholesaler: wholesalerId })
      .populate('retailer', '-password')
      .populate('items.item')
      .sort({ placedAt: -1 });

    res.json(orders);
  } catch (e) {
    console.error("Error in GET /api/orders/for-wholesaler/:id:", e);
    res.status(500).json({ message: 'Server error while fetching wholesaler orders' });
  }
});

/**
 * Get retailer's placed orders (retailer -> wholesaler)
 * GET /api/orders/retailer/placed/:retailerId
 */
router.get('/retailer/placed/:retailerId', async (req, res) => {
  try {
    const Order = getOrderModel();
    if (!ensureModel(res, Order, 'Order')) return;

    const orders = await Order.find({ retailer: req.params.retailerId })
      .populate('items.item')
      .populate('wholesaler', '-password')
      .sort({ placedAt: -1 });
    res.json(orders);
  } catch (e) {
    console.error("Error in GET /api/orders/retailer/placed/:id:", e);
    res.status(500).json({ message: e.message || 'Server error' });
  }
});

/**
 * Get customer orders that include items sold by this retailer
 * GET /api/orders/retailer/sales/:retailerId
 */
router.get('/retailer/sales/:retailerId', async (req, res) => {
  try {
    const Order = getOrderModel();
    if (!ensureModel(res, Order, 'Order')) return;

    const retailerId = req.params.retailerId;
    const orders = await Order.find({ customer: { $exists: true, $ne: null } })
      .populate('items.item')
      .populate('customer', '-password')
      .sort({ placedAt: -1 });

    const filtered = orders.filter(order =>
      order.items && order.items.some(it => it.item && String(it.item.seller) === String(retailerId))
    );

    res.json(filtered);
  } catch (e) {
    console.error("Error in GET /api/orders/retailer/sales/:id:", e);
    res.status(500).json({ message: e.message || 'Server error' });
  }
});

/**
 * Generic status update with business side-effects
 * PATCH /api/orders/:id/status
 */
router.patch('/:id/status', async (req, res) => {
  try {
    const Order = getOrderModel();
    if (!ensureModel(res, Order, 'Order')) return;

    const order = await Order.findById(req.params.id).populate('items.item');
    if (!order) return res.status(404).json({ message: 'Order not found' });

    const { status, actor } = req.body;
    if (!status) return res.status(400).json({ message: 'Status required' });

    // Case: wholesaler fulfills retailer->wholesaler order (no customer on order)
    if (status === 'fulfilled' && order.wholesaler && order.retailer && !order.customer) {
      if (actor && String(actor) !== String(order.wholesaler)) {
        return res.status(403).json({ message: 'Only wholesaler can mark fulfilled' });
      }

      for (const it of order.items) {
        // whItem: the wholesaler's item document
        const whItem = await Item.findById(it.item._id || it.item);
        if (!whItem) continue;

        // decrement wholesaler stock
        whItem.quantity = Math.max(0, (whItem.quantity || 0) - (it.qty || 0));
        await whItem.save();

        // Try to find an existing retailer item by case-insensitive name match
        const nameRegex = new RegExp(`^${escapeRegExp(String(whItem.name || "")).trim()}$`, 'i');
        let retailerItem = await Item.findOne({ seller: order.retailer, name: { $regex: nameRegex }, type: 'retailer_stock' });

        if (retailerItem) {
          // Merge: increase existing retailer item's quantity
          retailerItem.quantity = (retailerItem.quantity || 0) + (it.qty || 0);
          // Optionally keep the retailer's price unchanged (they may want to set their own price)
          await retailerItem.save();
        } else {
          // create new item entry for retailer
          const newItem = new Item({
            name: whItem.name,
            image: whItem.image,
            price: whItem.price,
            quantity: it.qty || 0,
            region: whItem.region,
            description: whItem.description,
            category: whItem.category,
            seller: order.retailer,
            type: 'retailer_stock' // Go to Warehouse first
          });
          await newItem.save();
        }
      }

      order.status = 'fulfilled';
      order.fulfilledAt = Date.now();
      await order.save();
      const updated = await Order.findById(order._id).populate('items.item').populate('wholesaler', '-password').populate('retailer', '-password');
      return res.json(updated);
    }

    // Case: retailer ships an order to customer -> status 'shipped'
    if (status === 'shipped' && order.customer) {
      if (!actor) return res.status(400).json({ message: 'Actor (retailer id) required for shipping' });

      // validate stock for items that belong to actor (retailer)
      for (const it of order.items) {
        const itemDoc = await Item.findById(it.item._id || it.item);
        if (!itemDoc) continue;
        if (String(itemDoc.seller) !== String(actor)) continue;
        if (itemDoc.quantity < (it.qty || 0)) {
          return res.status(400).json({ message: `Not enough stock for ${itemDoc.name}` });
        }
      }

      // decrement retailer stock for their items
      for (const it of order.items) {
        const itemDoc = await Item.findById(it.item._id || it.item);
        if (!itemDoc) continue;
        if (String(itemDoc.seller) !== String(actor)) continue;
        itemDoc.quantity = Math.max(0, (itemDoc.quantity || 0) - (it.qty || 0));
        await itemDoc.save();
      }

      order.status = 'shipped';
      await order.save();
      const updated = await Order.findById(order._id).populate('items.item').populate('customer', '-password');
      return res.json(updated);
    }

    // Case: mark delivered (customer)
    if (status === 'delivered' && order.customer) {
      order.status = 'delivered';
      order.fulfilledAt = Date.now();
      await order.save();
      const updated = await Order.findById(order._id).populate('items.item').populate('customer', '-password');
      return res.json(updated);
    }

    // fallback generic updates
    order.status = status;
    if (status === 'cancelled') order.fulfilledAt = null;
    await order.save();
    const updated = await Order.findById(order._id).populate('items.item');
    res.json(updated);
  } catch (e) {
    console.error("Error in PATCH /api/orders/:id/status:", e);
    res.status(500).json({ message: e.message || 'Server error' });
  }
});

module.exports = router;