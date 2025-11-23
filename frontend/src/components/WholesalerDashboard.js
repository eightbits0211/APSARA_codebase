import React, { useState, useEffect } from 'react';
import {
  Typography, Box, Button, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Paper,
  Dialog, DialogTitle, DialogContent, TextField, IconButton, Tabs, Tab, Container, Chip,
  FormControl, InputLabel, Select, MenuItem
} from '@mui/material';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import AddIcon from '@mui/icons-material/Add';
import axios from 'axios';

import Navbar from "./Navbar";

export default function WholesalerDashboard() {
  const [tab, setTab] = useState(0);
  const [items, setItems] = useState([]);
  const [orders, setOrders] = useState([]);
  const [open, setOpen] = useState(false);
  // Initialize category to "Pens" to avoid validation error
  const [form, setForm] = useState({ name: "", price: "", quantity: "", category: "Pens", description: "", image: "" });
  const [editId, setEditId] = useState(null);

  const userId = localStorage.getItem('userId');
  const token = localStorage.getItem('token');

  const fetchItems = async () => {
    try {
      const res = await axios.get(`${process.env.REACT_APP_API_URL}/items?type=wholesaler`);
      setItems(res.data || []);
    } catch (err) { console.error(err); }
  };

  const fetchOrders = async () => {
    try {
      const res = await axios.get(`${process.env.REACT_APP_API_URL}/orders/for-wholesaler/${userId}`);
      setOrders(res.data || []);
    } catch (err) { console.error(err); }
  };

  useEffect(() => {
    if (tab === 0) fetchItems();
    else fetchOrders();
  }, [tab]);

  const handleSubmit = async () => {
    // Client-side validation
    if (!form.name || !form.price || !form.quantity || !form.category) {
      alert("Please fill in all required fields (Name, Price, Quantity, Category)");
      return;
    }

    try {
      if (editId) {
        await axios.put(`${process.env.REACT_APP_API_URL}/items/${editId}`, form, { headers: { 'x-auth-token': token } });
      } else {
        await axios.post(`${process.env.REACT_APP_API_URL}/items`, { ...form, seller: userId, type: 'wholesaler' }, { headers: { 'x-auth-token': token } });
      }
      setOpen(false);
      // Reset form with default category
      setForm({ name: "", price: "", quantity: "", category: "Pens", description: "", image: "" });
      setEditId(null);
      fetchItems();
    } catch (err) {
      console.error(err);
      alert("Failed to save item: " + (err.response?.data?.message || err.message));
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete item?")) return;
    try {
      await axios.delete(`${process.env.REACT_APP_API_URL}/items/${id}`, { headers: { 'x-auth-token': token } });
      fetchItems();
    } catch (err) {
      console.error(err);
      alert("Failed to delete: " + (err.response?.data?.message || err.message));
    }
  };

  const handleFulfill = async (orderId) => {
    try {
      // Use 'fulfilled' status to trigger inventory transfer in backend
      await axios.patch(`${process.env.REACT_APP_API_URL}/orders/${orderId}/status`, {
        status: 'fulfilled',
        actor: userId // Pass actor ID for validation
      }, { headers: { 'x-auth-token': token } });
      fetchOrders();
    } catch (err) {
      console.error(err);
      alert("Failed to update status: " + (err.response?.data?.message || err.message));
    }
  };

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      <Navbar />
      <Container maxWidth="lg" sx={{ mt: 4, mb: 4, flexGrow: 1 }}>
        <Box mb={4} display="flex" justifyContent="space-between" alignItems="center">
          <Typography variant="h4" fontWeight="bold" color="primary.dark">Wholesaler Dashboard</Typography>
          {tab === 0 && (
            <Button variant="contained" startIcon={<AddIcon />} onClick={() => { setEditId(null); setForm({ name: "", price: "", quantity: "", category: "Pens", description: "", image: "" }); setOpen(true); }}>
              Add Item
            </Button>
          )}
        </Box>

        <Paper elevation={0} sx={{ mb: 3, borderBottom: 1, borderColor: 'divider', bgcolor: 'transparent' }}>
          <Tabs value={tab} onChange={(_, v) => setTab(v)}>
            <Tab label="My Inventory" />
            <Tab label="Received Orders" />
          </Tabs>
        </Paper>

        <Box sx={{ minHeight: 400 }}>
          {tab === 0 && (
            <TableContainer component={Paper} elevation={2} sx={{ borderRadius: 2 }}>
              <Table>
                <TableHead sx={{ bgcolor: 'primary.light' }}>
                  <TableRow>
                    <TableCell sx={{ color: 'white', fontWeight: 'bold' }}>Name</TableCell>
                    <TableCell sx={{ color: 'white', fontWeight: 'bold' }}>Price</TableCell>
                    <TableCell sx={{ color: 'white', fontWeight: 'bold' }}>Stock</TableCell>
                    <TableCell sx={{ color: 'white', fontWeight: 'bold' }}>Category</TableCell>
                    <TableCell sx={{ color: 'white', fontWeight: 'bold' }}>Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {items.map(item => (
                    <TableRow key={item._id} hover>
                      <TableCell>{item.name}</TableCell>
                      <TableCell>₹{item.price}</TableCell>
                      <TableCell>{item.quantity}</TableCell>
                      <TableCell><Chip label={item.category} size="small" /></TableCell>
                      <TableCell>
                        <IconButton color="primary" onClick={() => { setEditId(item._id); setForm(item); setOpen(true); }}>
                          <EditIcon />
                        </IconButton>
                        <IconButton color="error" onClick={() => handleDelete(item._id)}>
                          <DeleteIcon />
                        </IconButton>
                      </TableCell>
                    </TableRow>
                  ))}
                  {items.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={5} align="center">No items found.</TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          )}

          {tab === 1 && (
            <TableContainer component={Paper} elevation={2} sx={{ borderRadius: 2 }}>
              <Table>
                <TableHead sx={{ bgcolor: 'secondary.light' }}>
                  <TableRow>
                    <TableCell sx={{ color: 'white', fontWeight: 'bold' }}>Order ID</TableCell>
                    <TableCell sx={{ color: 'white', fontWeight: 'bold' }}>Retailer</TableCell>
                    <TableCell sx={{ color: 'white', fontWeight: 'bold' }}>Items</TableCell>
                    <TableCell sx={{ color: 'white', fontWeight: 'bold' }}>Status</TableCell>
                    <TableCell sx={{ color: 'white', fontWeight: 'bold' }}>Action</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {orders.map(o => (
                    <TableRow key={o._id} hover>
                      <TableCell>{o._id.slice(-6)}</TableCell>
                      <TableCell>{o.retailer?.name || "Unknown"}</TableCell>
                      <TableCell>
                        {o.items.map((i, idx) => (
                          <div key={idx}>{i.item?.name} (x{i.qty})</div>
                        ))}
                      </TableCell>
                      <TableCell>
                        <Chip
                          label={o.status}
                          color={o.status === 'fulfilled' ? 'success' : 'warning'}
                          size="small"
                        />
                      </TableCell>
                      <TableCell>
                        {['pending', 'placed'].includes(o.status) && (
                          <Button variant="contained" size="small" onClick={() => handleFulfill(o._id)}>
                            Fulfill Order
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                  {orders.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={5} align="center">No orders received.</TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </Box>

        <Dialog open={open} onClose={() => setOpen(false)}>
          <DialogTitle>{editId ? "Edit Item" : "Add New Item"}</DialogTitle>
          <DialogContent>
            <TextField label="Name" fullWidth margin="normal" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
            <TextField label="Price" type="number" fullWidth margin="normal" value={form.price} onChange={e => setForm({ ...form, price: e.target.value })} />
            <TextField label="Quantity" type="number" fullWidth margin="normal" value={form.quantity} onChange={e => setForm({ ...form, quantity: e.target.value })} />

            <FormControl fullWidth margin="normal">
              <InputLabel>Category</InputLabel>
              <Select
                value={form.category}
                label="Category"
                onChange={e => setForm({ ...form, category: e.target.value })}
              >
                {["Pens", "Pencils", "Markers", "Erasers", "Notebooks", "Crayons", "Others"].map(c => (
                  <MenuItem key={c} value={c}>{c}</MenuItem>
                ))}
              </Select>
            </FormControl>

            <TextField label="Image URL" fullWidth margin="normal" value={form.image} onChange={e => setForm({ ...form, image: e.target.value })} />
            <TextField label="Description" fullWidth margin="normal" multiline rows={3} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
            <Button fullWidth variant="contained" sx={{ mt: 2 }} onClick={handleSubmit}>Save</Button>
          </DialogContent>
        </Dialog>
      </Container>
    </Box>
  );
}