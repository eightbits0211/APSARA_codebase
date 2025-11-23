import React, { useEffect, useState } from "react";
import {
  Typography, Box, Button, Grid, Card, CardContent, CardActions,
  Dialog, DialogTitle, DialogContent, DialogActions, TextField, IconButton, FormControl, InputLabel, Select, MenuItem
} from "@mui/material";
import axios from "axios";
import StorefrontIcon from "@mui/icons-material/Storefront";

export default function RetailerInventory() {
  const [items, setItems] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [selectedItem, setSelectedItem] = useState(null);
  const [publishData, setPublishData] = useState({ quantity: 1, price: 0 });
  const [loading, setLoading] = useState(false);
  const sellerId = localStorage.getItem("userId");

  const load = async () => {
    if (!sellerId) return setItems([]);
    setLoading(true);
    try {
      // Fetch only warehouse items (retailer_stock)
      const res = await axios.get(`${process.env.REACT_APP_API_URL}/items?seller=${sellerId}&type=retailer_stock`);
      setItems(res.data || []);
    } catch (e) {
      console.error("Failed to load retailer inventory", e);
      setItems([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    const t = setInterval(load, 15000); // refresh every 15s
    return () => clearInterval(t);
    // eslint-disable-next-line
  }, [sellerId]);

  const openPublishModal = (item) => {
    setSelectedItem(item);
    setPublishData({ quantity: 1, price: item.price });
    setShowModal(true);
  };

  const handlePublish = async () => {
    if (!selectedItem) return;
    try {
      await axios.post(`${process.env.REACT_APP_API_URL}/retailers/publish`, {
        itemId: selectedItem._id,
        quantity: publishData.quantity,
        price: publishData.price
      });
      alert("Item published to Storefront!");
      setShowModal(false);
      load();
    } catch (e) {
      console.error("Publish failed", e);
      alert("Publish failed: " + (e.response?.data?.message || e.message));
    }
  };

  return (
    <Box>
      <Typography variant="h5" gutterBottom>Warehouse Inventory (Backroom)</Typography>
      <Typography variant="body2" color="text.secondary" paragraph>
        These items are in your warehouse but NOT visible to customers.
        Click "List to Store" to make them available for sale.
      </Typography>

      {loading && <Typography>Loading inventory...</Typography>}

      <Grid container spacing={2}>
        {items.length === 0 && !loading && <Typography>No items in warehouse. Order from Wholesaler to restock.</Typography>}
        {items.map(item => (
          <Grid item xs={12} sm={6} md={4} key={item._id}>
            <Card sx={{ bgcolor: '#f5f5f5' }}>
              <CardContent>
                <Typography variant="h6">{item.name}</Typography>
                <Typography>Stock: {item.quantity}</Typography>
                <Typography variant="body2">Cost: ₹{item.price}</Typography>
                <Typography variant="caption" display="block">{item.category}</Typography>
              </CardContent>
              <CardActions>
                <Button
                  variant="contained"
                  startIcon={<StorefrontIcon />}
                  onClick={() => openPublishModal(item)}
                  fullWidth
                >
                  List to Store
                </Button>
              </CardActions>
            </Card>
          </Grid>
        ))}
      </Grid>

      {/* Publish Modal */}
      <Dialog open={showModal} onClose={() => setShowModal(false)}>
        <DialogTitle>List "{selectedItem?.name}" to Storefront</DialogTitle>
        <DialogContent>
          <Typography variant="body2" gutterBottom>
            Available in Warehouse: {selectedItem?.quantity}
          </Typography>
          <TextField
            label="Quantity to Sell"
            type="number"
            fullWidth
            margin="dense"
            value={publishData.quantity}
            onChange={e => setPublishData({ ...publishData, quantity: e.target.value })}
            inputProps={{ max: selectedItem?.quantity, min: 1 }}
          />
          <TextField
            label="Selling Price (₹)"
            type="number"
            fullWidth
            margin="dense"
            value={publishData.price}
            onChange={e => setPublishData({ ...publishData, price: e.target.value })}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setShowModal(false)}>Cancel</Button>
          <Button variant="contained" onClick={handlePublish}>Publish</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}