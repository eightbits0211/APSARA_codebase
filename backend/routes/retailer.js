const express = require('express');
const mongoose = require('mongoose');
const Item = require('../models/Item');
const router = express.Router();

/**
 * POST /api/retailers/publish
 * Move stock from Warehouse (retailer_stock) to Storefront (retailer)
 */
router.post('/publish', async (req, res) => {
  try {
    const { itemId, quantity, price } = req.body;

    if (!itemId || !quantity || !price) {
      return res.status(400).json({ message: 'Item ID, quantity, and price are required' });
    }

    const warehouseItem = await Item.findById(itemId);
    if (!warehouseItem) {
      return res.status(404).json({ message: 'Warehouse item not found' });
    }

    if (warehouseItem.type !== 'retailer_stock') {
      return res.status(400).json({ message: 'Item is not in warehouse (wrong type)' });
    }

    if (warehouseItem.quantity < quantity) {
      return res.status(400).json({ message: `Not enough stock in warehouse. Available: ${warehouseItem.quantity}` });
    }

    // 1. Decrement Warehouse Stock
    warehouseItem.quantity -= Number(quantity);
    await warehouseItem.save();

    // 2. Add to Storefront
    // Check if we already have this item in storefront (same name, same seller, type='retailer')
    let storefrontItem = await Item.findOne({
      seller: warehouseItem.seller,
      name: warehouseItem.name,
      type: 'retailer'
    });

    if (storefrontItem) {
      storefrontItem.quantity += Number(quantity);
      storefrontItem.price = Number(price); // Update price to latest
      await storefrontItem.save();
    } else {
      storefrontItem = new Item({
        name: warehouseItem.name,
        image: warehouseItem.image,
        price: Number(price),
        quantity: Number(quantity),
        region: warehouseItem.region,
        description: warehouseItem.description,
        category: warehouseItem.category,
        seller: warehouseItem.seller,
        type: 'retailer'
      });
      await storefrontItem.save();
    }

    res.json({ message: 'Item published to storefront', warehouseItem, storefrontItem });

  } catch (e) {
    console.error("POST /api/retailers/publish error:", e);
    res.status(500).json({ message: e.message || 'Server error' });
  }
});

module.exports = router;