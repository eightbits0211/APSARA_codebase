const express = require('express');
const User = require('../models/User');
const router = express.Router();

// GET /api/users?role=wholesaler
// optional role query param: ?role=wholesaler
router.get('/', async (req, res) => {
  try {
    const { role } = req.query;
    const filter = {};
    if (role) filter.role = role;
    // exclude password
    const users = await User.find(filter).select('-password').lean();
    res.json(users);
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

module.exports = router;