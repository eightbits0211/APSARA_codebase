const express = require('express');
const router = express.Router();
const Message = require('../models/Message');
const User = require('../models/User');

/**
 * POST /api/messages
 * body: { order (optional), from, to, text }
 */
router.post('/', async (req, res) => {
  try {
    const from = (req.user && req.user.id) ? req.user.id : req.body.from;
    const { order, to, text } = req.body;
    if (!from) return res.status(400).json({ message: 'Missing sender (from)' });
    if (!to || !text) return res.status(400).json({ message: 'Missing recipient or text' });

    // validate recipient exists
    const recipient = await User.findById(to);
    if (!recipient) return res.status(404).json({ message: 'Recipient not found' });

    const msg = new Message({ order, from, to, text });
    await msg.save();
    const saved = await Message.findById(msg._id).populate('from', 'name role').populate('to', 'name role');
    res.status(201).json(saved);
  } catch (e) {
    console.error('Error POST /api/messages', e);
    res.status(500).json({ message: e.message || 'Server error' });
  }
});

/**
 * GET /api/messages/order/:orderId
 * Returns messages linked to a specific order.
 */
router.get('/order/:orderId', async (req, res) => {
  try {
    const msgs = await Message.find({ order: req.params.orderId }).sort({ createdAt: 1 })
      .populate('from', 'name role')
      .populate('to', 'name role');
    res.json(msgs);
  } catch (e) {
    console.error('Error GET /api/messages/order/:orderId', e);
    res.status(500).json({ message: e.message || 'Server error' });
  }
});

/**
 * GET /api/messages/thread?userA=&userB=
 * Returns messages between two users (either direction), ordered ascending.
 */
router.get('/thread', async (req, res) => {
  try {
    const { userA, userB } = req.query;
    if (!userA || !userB) return res.status(400).json({ message: 'userA and userB required' });
    const msgs = await Message.find({
      $or: [
        { from: userA, to: userB },
        { from: userB, to: userA }
      ]
    }).sort({ createdAt: 1 }).populate('from to', 'name role');
    res.json(msgs);
  } catch (e) {
    console.error('Error GET /api/messages/thread', e);
    res.status(500).json({ message: e.message || 'Server error' });
  }
});

/**
 * GET /api/messages/received/:userId
 * Returns a list of conversations for messages sent TO userId, grouped by sender (from).
 * Each entry: { from: { _id, name, role }, lastMessage: { text, createdAt }, unreadCount, lastOrderId(optional) }
 */
router.get('/received/:userId', async (req, res) => {
  try {
    const userId = req.params.userId;
    // find messages addressed to this user
    const msgs = await Message.find({ to: userId }).sort({ createdAt: -1 }).populate('from', 'name role');
    // group by sender
    const map = new Map();
    for (const m of msgs) {
      const fromId = String(m.from._id);
      if (!map.has(fromId)) {
        map.set(fromId, {
          from: m.from,
          lastMessage: { text: m.text, createdAt: m.createdAt },
          orderIds: m.order ? [m.order] : [],
          // unreadCount could be implemented if you add a 'read' flag to Message schema; for now 0
          unreadCount: 0
        });
      } else {
        const entry = map.get(fromId);
        // lastMessage already set from newest-first sort (we're iterating newest->oldest)
        if (m.order && !entry.orderIds.includes(String(m.order))) entry.orderIds.push(m.order);
      }
    }
    const conversations = Array.from(map.values());
    res.json(conversations);
  } catch (e) {
    console.error('Error GET /api/messages/received/:userId', e);
    res.status(500).json({ message: e.message || 'Server error' });
  }
});

module.exports = router;