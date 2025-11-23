import React, { useEffect, useState } from "react";
import {
  Dialog, DialogTitle, DialogContent, DialogActions,
  Button, TextField, Box, MenuItem, Select, InputLabel, FormControl, Grid, Card, CardContent, Typography, IconButton, Paper, RadioGroup, FormControlLabel, Radio
} from "@mui/material";
import axios from "axios";
import AddIcon from "@mui/icons-material/Add";
import RemoveIcon from "@mui/icons-material/Remove";
import CloseIcon from "@mui/icons-material/Close";
import PaymentGateway from "./PaymentGateway";

/**
 * RetailerPlaceOrder component
 * Refactored to be a page component (not a modal)
 */
export default function RetailerPlaceOrder({ prefillItem = null }) {
  const [wholesalers, setWholesalers] = useState([]);
  const [selectedWholesaler, setSelectedWholesaler] = useState("");
  const [catalog, setCatalog] = useState([]);
  const [cart, setCart] = useState([]);
  const [notes, setNotes] = useState("");
  const [viewProduct, setViewProduct] = useState(null); // id of product to view
  const [viewProductData, setViewProductData] = useState(null);
  const [loadingView, setLoadingView] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [paymentOpen, setPaymentOpen] = useState(false);
  const [pendingPayload, setPendingPayload] = useState(null);
  const [totalAmount, setTotalAmount] = useState(0);
  const [paymentMode, setPaymentMode] = useState('card');

  useEffect(() => {
    // fetch wholesalers
    axios.get(`${process.env.REACT_APP_API_URL}/users?role=wholesaler`)
      .then(res => setWholesalers(res.data || []))
      .catch(err => { console.error(err); setWholesalers([]); });

    // reset state
    setSelectedWholesaler("");
    setCatalog([]);
    setCart(prefillItem ? [{ item: prefillItem._id, qty: 1, name: prefillItem.name }] : []);
    setNotes("");
    setViewProduct(null);
    setViewProductData(null);
  }, [prefillItem]);

  useEffect(() => {
    if (!selectedWholesaler) {
      setCatalog([]);
      return;
    }
    // load wholesaler catalog filtered by seller
    axios.get(`${process.env.REACT_APP_API_URL}/items?type=wholesaler&seller=${selectedWholesaler}`)
      .then(res => setCatalog(res.data || []))
      .catch(err => { console.error(err); setCatalog([]); });
  }, [selectedWholesaler]);

  // load product details when viewProduct is set
  useEffect(() => {
    if (!viewProduct) {
      setViewProductData(null);
      return;
    }
    setLoadingView(true);
    axios.get(`${process.env.REACT_APP_API_URL}/items/${viewProduct}`)
      .then(res => setViewProductData(res.data))
      .catch(err => {
        console.error("Failed to load product details", err);
        setViewProductData(null);
      })
      .finally(() => setLoadingView(false));
  }, [viewProduct]);

  const addToCart = (product) => {
    setCart(prev => {
      const existing = prev.find(p => p.item === product._id);
      if (existing) return prev.map(p => p.item === product._id ? { ...p, qty: Math.min((p.qty + 1), product.quantity || 9999) } : p);
      return [...prev, { item: product._id, qty: 1, name: product.name }];
    });
  };

  const changeQty = (itemId, delta) => {
    setCart(prev => prev.map(p => p.item === itemId ? { ...p, qty: Math.max(1, p.qty + delta) } : p));
  };

  const removeFromCart = (itemId) => {
    setCart(prev => prev.filter(p => p.item !== itemId));
  };

  const submitOrder = async () => {
    if (!selectedWholesaler) return alert("Select a wholesaler");
    if (!cart.length) return alert("Add at least one item");

    const payload = {
      items: cart.map(c => ({ item: c.item, qty: c.qty })),
      wholesaler: selectedWholesaler,
      notes,
      paymentMode
    };

    // Calculate total
    const total = cart.reduce((sum, c) => {
      const item = catalog.find(p => p._id === c.item);
      return sum + (item ? item.price * c.qty : 0);
    }, 0);
    setTotalAmount(total);
    setPendingPayload(payload);
    setPaymentOpen(true);
  };

  const handlePaymentSuccess = async (txnId) => {
    try {
      setSubmitting(true);
      const retailerId = localStorage.getItem('userId');
      const token = localStorage.getItem('token');

      const finalPayload = {
        ...pendingPayload,
        retailer: retailerId || pendingPayload.retailer,
        paymentStatus: 'paid',
        transactionId: txnId
      };

      const res = await axios.post(`${process.env.REACT_APP_API_URL}/orders`, finalPayload, { headers: { 'x-auth-token': token } });
      alert("Order placed successfully! Transaction ID: " + txnId);
      // quick refresh so retailer order history reflects the placed order
      window.location.reload();
    } catch (e) {
      console.error("Place order failed:", e);

      // Prefer a friendly message from the server if present
      const serverMsg = e?.response?.data?.message || e?.response?.data || null;
      const msg = serverMsg || e?.message || "Failed to place order";

      // Show to user
      alert("Failed to place order: " + msg);
    } finally {
      setSubmitting(false);
      setPaymentOpen(false);
      setPendingPayload(null);
    }
  };

  return (
    <Paper sx={{ p: 3 }}>
      <Typography variant="h5" gutterBottom>Order from Wholesaler</Typography>

      <Box sx={{ display: 'flex', gap: 2, mb: 2 }}>
        <FormControl fullWidth>
          <InputLabel id="wholesaler-label">Select Wholesaler</InputLabel>
          <Select
            labelId="wholesaler-label"
            value={selectedWholesaler}
            label="Select Wholesaler"
            onChange={(e) => setSelectedWholesaler(e.target.value)}
          >
            <MenuItem value="">-- choose --</MenuItem>
            {wholesalers.map(w => <MenuItem key={w._id} value={w._id}>{w.name} ({w.email})</MenuItem>)}
          </Select>
        </FormControl>
        <TextField
          placeholder="Notes (optional)"
          value={notes}
          onChange={e => setNotes(e.target.value)}
          fullWidth
        />
      </Box>

      <Typography variant="subtitle1" sx={{ mb: 1 }}>Catalog</Typography>
      <Grid container spacing={2} sx={{ mb: 2 }}>
        {catalog.map(p => (
          <Grid item xs={12} sm={6} md={4} key={p._id}>
            <Card>
              <CardContent>
                <Typography variant="subtitle1">{p.name}</Typography>
                <Typography>₹{p.price} | Stock: {p.quantity}</Typography>
                <Box sx={{ mt: 1, display: 'flex', gap: 1 }}>
                  <Button size="small" variant="outlined" onClick={() => addToCart(p)}>Add</Button>
                  <Button size="small" onClick={() => setViewProduct(p._id)}>View</Button>
                </Box>
              </CardContent>
            </Card>
          </Grid>
        ))}
        {catalog.length === 0 && <Typography sx={{ mt: 1, ml: 1 }}>No items found for this wholesaler.</Typography>}
      </Grid>

      <Typography variant="subtitle1">Cart</Typography>
      <Box sx={{ mt: 1, mb: 3 }}>
        {cart.length === 0 && <Typography>No items in cart.</Typography>}
        {cart.map(c => (
          <Box key={c.item} sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
            <Typography sx={{ flex: 1 }}>{c.name}</Typography>
            <IconButton size="small" onClick={() => changeQty(c.item, -1)}><RemoveIcon /></IconButton>
            <Typography>{c.qty}</Typography>
            <IconButton size="small" onClick={() => changeQty(c.item, 1)}><AddIcon /></IconButton>
            <Button size="small" color="error" onClick={() => removeFromCart(c.item)}>Remove</Button>
          </Box>
        ))}
      </Box>

      <Box sx={{ mb: 2 }}>
        <Typography variant="subtitle1" gutterBottom>Payment Mode</Typography>
        <RadioGroup row value={paymentMode} onChange={(e) => setPaymentMode(e.target.value)}>
          <FormControlLabel value="card" control={<Radio />} label="Credit/Debit Card" />
          <FormControlLabel value="upi" control={<Radio />} label="UPI" />
        </RadioGroup>
      </Box>

      <Box sx={{ display: 'flex', justifyContent: 'flex-end' }}>
        <Button variant="contained" size="large" onClick={submitOrder} disabled={submitting}>
          {submitting ? "Placing..." : "Place Order"}
        </Button>
      </Box>

      {/* Product details modal */}
      <Dialog open={!!viewProduct} onClose={() => setViewProduct(null)} maxWidth="sm" fullWidth>
        <DialogTitle>Product details</DialogTitle>
        <DialogContent>
          {loadingView && <Typography>Loading...</Typography>}
          {!loadingView && viewProductData && (
            <Box>
              <Typography variant="h6">{viewProductData.name}</Typography>
              <Typography>Price: ₹{viewProductData.price}</Typography>
              <Typography>Stock: {viewProductData.quantity}</Typography>
              <Typography sx={{ mt: 1 }}>Category: {viewProductData.category}</Typography>
              <Typography sx={{ mt: 1 }}>Region: {viewProductData.region}</Typography>
              <Typography sx={{ mt: 1 }}>Description: {viewProductData.description || '—'}</Typography>

              {Array.isArray(viewProductData.reviews) && viewProductData.reviews.length > 0 && (
                <>
                  <Typography sx={{ mt: 2 }} variant="subtitle1">Reviews</Typography>
                  {viewProductData.reviews.map((r, i) => (
                    <Box key={i} sx={{ mt: 1, p: 1, border: '1px solid #eee', borderRadius: 1 }}>
                      <Typography variant="body2">Rating: {r.rating} / 5</Typography>
                      <Typography variant="body2">{r.comment || ''}</Typography>
                      <Typography variant="caption" sx={{ color: '#666' }}>{r.date ? new Date(r.date).toLocaleDateString() : ''}</Typography>
                    </Box>
                  ))}
                </>
              )}
            </Box>
          )}
          {!loadingView && !viewProductData && <Typography>Unable to load product details.</Typography>}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setViewProduct(null)}>Close</Button>
        </DialogActions>
      </Dialog>

      <PaymentGateway
        open={paymentOpen}
        onClose={() => setPaymentOpen(false)}
        amount={totalAmount}
        mode={paymentMode}
        onPaymentSuccess={handlePaymentSuccess}
      />
    </Paper>
  );
}