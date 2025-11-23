import React, { useState, useEffect } from 'react';
import {
  AppBar, Toolbar, IconButton, Typography, Box, Badge,
  Menu, MenuItem, Button, Grid, Drawer,
  Dialog, DialogTitle, DialogContent, Rating, TextField, Container, useTheme, useMediaQuery
} from '@mui/material';
import ShoppingCartIcon from '@mui/icons-material/ShoppingCart';
import AccountCircle from '@mui/icons-material/AccountCircle';
import HistoryIcon from '@mui/icons-material/History';
import FilterListIcon from '@mui/icons-material/FilterList';
import DeleteIcon from '@mui/icons-material/Delete';
import AddIcon from '@mui/icons-material/Add';
import RemoveIcon from '@mui/icons-material/Remove';
import axios from 'axios';
import SearchAutocomplete from "./SearchAutocomplete";
import ProductCard from "./ProductCard";
import FilterSidebar from "./FilterSidebar";
import PaymentGateway from "./PaymentGateway";

export default function CustomerDashboard() {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));

  const [items, setItems] = useState([]);
  const [filteredItems, setFilteredItems] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [retailers, setRetailers] = useState([]);
  const [filters, setFilters] = useState({
    categories: [],
    priceRange: [0, 1000],
    availability: 'all',
    retailers: []
  });

  const [cart, setCart] = useState([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [profileAnchor, setProfileAnchor] = useState(null);
  const [profileOpen, setProfileOpen] = useState(false);
  const [orderHistoryOpen, setOrderHistoryOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);
  const [paymentOpen, setPaymentOpen] = useState(false);
  const [pendingOrder, setPendingOrder] = useState(null);

  const userId = localStorage.getItem('userId');

  // Fetch items
  useEffect(() => {
    let cancelled = false;
    const fetchItems = async () => {
      let url = `${process.env.REACT_APP_API_URL}/items?type=retailer`;
      if (searchTerm) url += `&q=${encodeURIComponent(searchTerm)}`;

      try {
        const res = await axios.get(url);
        const data = Array.isArray(res.data) ? res.data : (res.data.items || []);
        if (!cancelled) {
          setItems(data);
          setFilteredItems(data);

          // Extract unique retailers
          const unique = [];
          const seen = new Set();
          data.forEach(item => {
            if (item.seller && item.seller._id && !seen.has(item.seller._id)) {
              seen.add(item.seller._id);
              unique.push({ id: item.seller._id, name: item.seller.name || 'Unknown Retailer' });
            }
          });
          setRetailers(unique);
        }
      } catch (err) {
        console.error("Failed to load items:", err);
      }
    };
    fetchItems();
    return () => { cancelled = true; };
  }, [searchTerm]);

  // Apply filters
  useEffect(() => {
    let result = items;

    // Category Filter
    if (filters.categories.length > 0) {
      result = result.filter(item => filters.categories.includes(item.category));
    }

    // Retailer Filter
    if (filters.retailers.length > 0) {
      result = result.filter(item => item.seller && filters.retailers.includes(item.seller._id));
    }

    // Price Filter
    result = result.filter(item => item.price >= filters.priceRange[0] && item.price <= filters.priceRange[1]);

    // Availability Filter
    if (filters.availability === 'inStock') {
      result = result.filter(item => item.quantity > 0);
    }

    setFilteredItems(result);
  }, [items, filters]);

  const handleAddToCart = (prod, qty = 1) => {
    setCart(prev => {
      const exists = prev.find(i => i.itemId === prod._id);
      if (exists)
        return prev.map(i => i.itemId === prod._id
          ? { ...i, qty: Math.min((i.qty + qty), prod.quantity) }
          : i);
      return [...prev, { itemId: prod._id, name: prod.name, price: prod.price, qty, max: prod.quantity }];
    });
    setCartOpen(true);
  };

  const handlePlaceOrder = async (orderData, txnId = null) => {
    try {
      const payload = {
        ...orderData,
        transactionId: txnId,
        status: 'placed'
      };
      await axios.post(`${process.env.REACT_APP_API_URL}/orders/customer`, payload);
      setCart([]);
      setCheckoutOpen(false);
      setPaymentOpen(false);
      setPendingOrder(null);
      alert("Order placed successfully!");
    } catch (err) {
      console.error(err);
      alert("Failed to place order.");
    }
  };

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      {/* AppBar */}
      <AppBar position="sticky" elevation={0} sx={{ zIndex: theme.zIndex.drawer + 0 }}>
        <Toolbar>
          <Typography variant="h6" sx={{ fontWeight: 'bold', letterSpacing: 1, display: { xs: 'none', sm: 'block' } }}>
            Apsara
          </Typography>

          <Box sx={{ display: { xs: 'none', sm: 'block' }, mx: 2, flexGrow: 1, maxWidth: 400 }}>
            <SearchAutocomplete
              placeholder="Search products..."
              onSearch={setSearchTerm}
            />
          </Box>

          <IconButton color="inherit" onClick={() => setOrderHistoryOpen(true)}>
            <HistoryIcon />
          </IconButton>
          <IconButton color="inherit" onClick={() => setCartOpen(true)}>
            <Badge badgeContent={cart.length} color="secondary">
              <ShoppingCartIcon />
            </Badge>
          </IconButton>
          <IconButton color="inherit" onClick={e => setProfileAnchor(e.currentTarget)}>
            <AccountCircle />
          </IconButton>
          <Menu anchorEl={profileAnchor} open={!!profileAnchor} onClose={() => setProfileAnchor(null)}>
            <MenuItem onClick={() => { setProfileOpen(true); setProfileAnchor(null); }}>My Profile</MenuItem>
            <MenuItem onClick={() => { localStorage.clear(); window.location.href = "/login"; }}>Logout</MenuItem>
          </Menu>
        </Toolbar>
        <Box sx={{ display: { xs: 'block', sm: 'none' }, p: 1, bgcolor: 'primary.dark' }}>
          <SearchAutocomplete placeholder="Search..." onSearch={setSearchTerm} />
        </Box>
      </AppBar>

      <Container maxWidth="xl" sx={{ mt: 4, mb: 4, flexGrow: 1 }}>
        <Grid container spacing={3}>
          {/* Sidebar Filters (Desktop) */}
          <Grid item md={3} sx={{ display: { xs: 'none', md: 'block' } }}>
            <FilterSidebar filters={filters} onFilterChange={setFilters} retailers={retailers} />
          </Grid>

          {/* Mobile Filter Button */}
          <Grid item xs={12} sx={{ display: { md: 'none' } }}>
            <Button
              startIcon={<FilterListIcon />}
              variant="outlined"
              onClick={() => setMobileFilterOpen(true)}
              fullWidth
            >
              Filters
            </Button>
          </Grid>

          {/* Product Grid */}
          <Grid item xs={12} md={9}>
            <Grid container spacing={3}>
              {filteredItems.map(product => (
                <Grid item xs={12} sm={6} lg={4} key={product._id}>
                  <ProductCard
                    product={product}
                    onAddToCart={(p) => handleAddToCart(p)}
                    onViewDetails={setSelectedProduct}
                  />
                </Grid>
              ))}
              {filteredItems.length === 0 && (
                <Grid item xs={12}>
                  <Box textAlign="center" py={5}>
                    <Typography variant="h6" color="text.secondary">No products found.</Typography>
                  </Box>
                </Grid>
              )}
            </Grid>
          </Grid>
        </Grid>
      </Container>

      {/* Mobile Filter Drawer */}
      <Drawer anchor="left" open={mobileFilterOpen} onClose={() => setMobileFilterOpen(false)}>
        <Box width={280} p={2}>
          <FilterSidebar filters={filters} onFilterChange={setFilters} retailers={retailers} />
        </Box>
      </Drawer>

      {/* Cart Drawer */}
      <Drawer anchor="right" open={cartOpen} onClose={() => setCartOpen(false)}>
        <CartDrawerContent cart={cart} setCart={setCart} onCheckout={() => { setCartOpen(false); setCheckoutOpen(true); }} />
      </Drawer>

      {/* Dialogs */}
      <ProductDetailDialog
        open={!!selectedProduct}
        onClose={() => setSelectedProduct(null)}
        product={selectedProduct}
        userId={userId}
        onAddToCart={(prod, qty) => {
          handleAddToCart(prod, qty);
          setSelectedProduct(null);
        }}
      />
      <OrderHistoryDialog open={orderHistoryOpen} onClose={() => setOrderHistoryOpen(false)} />
      <CustomerProfileDialog open={profileOpen} onClose={() => setProfileOpen(false)} />
      <CheckoutDialog
        open={checkoutOpen}
        onClose={() => setCheckoutOpen(false)}
        cart={cart}
        total={cart.reduce((sum, c) => sum + c.price * c.qty, 0)}
        onProceedToPayment={(orderData) => {
          if (orderData.paymentMode === 'COD') {
            handlePlaceOrder(orderData);
          } else {
            setPendingOrder(orderData);
            setPaymentOpen(true);
          }
        }}
      />

      <PaymentGateway
        open={paymentOpen}
        onClose={() => setPaymentOpen(false)}
        amount={pendingOrder?.total || 0}
        mode={pendingOrder?.paymentMode === 'upi' ? 'upi' : 'card'}
        onPaymentSuccess={(txnId) => handlePlaceOrder(pendingOrder, txnId)}
      />
    </Box>
  );
}

// Cart Drawer Component with Quantity Editing
function CartDrawerContent({ cart, setCart, onCheckout }) {
  const handleIncrement = (itemId) => {
    setCart(cart.map(item =>
      item.itemId === itemId && item.qty < item.max
        ? { ...item, qty: item.qty + 1 }
        : item
    ));
  };

  const handleDecrement = (itemId) => {
    setCart(cart.map(item =>
      item.itemId === itemId && item.qty > 1
        ? { ...item, qty: item.qty - 1 }
        : item
    ));
  };

  return (
    <Box sx={{ width: 350, p: 3, display: 'flex', flexDirection: 'column', height: '100%' }}>
      <Typography variant="h5" gutterBottom fontWeight="bold">Your Cart</Typography>
      <Box sx={{ flexGrow: 1, overflowY: 'auto' }}>
        {cart.length === 0 ? (
          <Typography color="text.secondary">Your cart is empty.</Typography>
        ) : (
          cart.map(c => (
            <Box key={c.itemId} sx={{ mb: 2, p: 2, bgcolor: 'background.default', borderRadius: 2 }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 1 }}>
                <Box>
                  <Typography variant="subtitle1" fontWeight="600">{c.name}</Typography>
                  <Typography variant="body2" color="text.secondary">₹{c.price} each</Typography>
                </Box>
                <IconButton color="error" size="small" onClick={() => setCart(cart.filter(item => item.itemId !== c.itemId))}>
                  <DeleteIcon />
                </IconButton>
              </Box>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <IconButton
                  size="small"
                  onClick={() => handleDecrement(c.itemId)}
                  disabled={c.qty <= 1}
                  sx={{ border: '1px solid #ddd' }}
                >
                  <RemoveIcon fontSize="small" />
                </IconButton>
                <Typography sx={{ minWidth: 40, textAlign: 'center', fontWeight: 600 }}>{c.qty}</Typography>
                <IconButton
                  size="small"
                  onClick={() => handleIncrement(c.itemId)}
                  disabled={c.qty >= c.max}
                  sx={{ border: '1px solid #ddd' }}
                >
                  <AddIcon fontSize="small" />
                </IconButton>
                <Typography variant="body2" color="text.secondary" sx={{ ml: 'auto' }}>
                  Subtotal: ₹{c.price * c.qty}
                </Typography>
              </Box>
            </Box>
          ))
        )}
      </Box>
      <Box sx={{ mt: 2, pt: 2, borderTop: '1px solid #eee' }}>
        <Typography variant="h6" gutterBottom>Total: ₹{cart.reduce((sum, c) => sum + c.price * c.qty, 0)}</Typography>
        <Button variant="contained" fullWidth size="large" disabled={cart.length === 0} onClick={onCheckout}>
          Checkout
        </Button>
      </Box>
    </Box>
  );
}

// Order History Dialog
function OrderHistoryDialog({ open, onClose }) {
  const [orders, setOrders] = useState([]);
  const userId = localStorage.getItem('userId');

  useEffect(() => {
    if (open && userId) {
      axios.get(`${process.env.REACT_APP_API_URL}/orders/customer/${userId}`)
        .then(res => setOrders(res.data || []))
        .catch(err => console.error(err));
    }
  }, [open, userId]);

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle>Your Orders</DialogTitle>
      <DialogContent dividers>
        {orders.length === 0 ? <Typography>No orders placed yet.</Typography> : (
          orders.map(order => (
            <Box key={order._id} sx={{ mb: 2, p: 2, border: "1px solid #eee", borderRadius: 2 }}>
              <Box display="flex" justifyContent="space-between">
                <Typography variant="subtitle2">Order #{order._id.slice(-6)}</Typography>
                <Typography variant="caption" color="text.secondary">{new Date(order.placedAt).toLocaleDateString()}</Typography>
              </Box>
              <Typography color={order.status === 'delivered' ? 'success.main' : 'primary'}>
                Status: {order.status}
              </Typography>
              <Box mt={1}>
                {order.items.map((i, idx) => (
                  <Typography key={idx} variant="body2">• {i.item?.name || 'Item'} (x{i.qty})</Typography>
                ))}
              </Box>
            </Box>
          ))
        )}
      </DialogContent>
    </Dialog>
  );
}

// Customer Profile Dialog
function CustomerProfileDialog({ open, onClose }) {
  const [profile, setProfile] = useState(null);
  const userId = localStorage.getItem('userId');

  useEffect(() => {
    if (open && userId) {
      axios.get(`${process.env.REACT_APP_API_URL}/auth/profile/${userId}`)
        .then(res => setProfile(res.data))
        .catch(err => console.error(err));
    }
  }, [open, userId]);

  return (
    <Dialog open={open} onClose={onClose}>
      <DialogTitle>My Profile</DialogTitle>
      <DialogContent>
        {profile ? (
          <Box>
            <Typography><b>Name:</b> {profile.name}</Typography>
            <Typography><b>Email:</b> {profile.email}</Typography>
            <Typography><b>Location:</b> {profile.location}</Typography>
          </Box>
        ) : <Typography>Loading...</Typography>}
      </DialogContent>
    </Dialog>
  );
}

// Product Detail Dialog
function ProductDetailDialog({ open, onClose, product, userId, onAddToCart }) {
  const [reviews, setReviews] = useState([]);
  const [rating, setRating] = useState(0);
  const [reviewText, setReviewText] = useState("");

  useEffect(() => {
    if (open && product) {
      axios.get(`${process.env.REACT_APP_API_URL}/items/${product._id}`)
        .then(res => setReviews(res.data.reviews || []))
        .catch(err => setReviews([]));
    }
  }, [open, product]);

  const handleSubmitReview = async () => {
    if (!rating) return;
    try {
      await axios.post(`${process.env.REACT_APP_API_URL}/items/${product._id}/review`, {
        customer: userId,
        rating,
        comment: reviewText
      });
      setRating(0);
      setReviewText("");
      const updated = await axios.get(`${process.env.REACT_APP_API_URL}/items/${product._id}`);
      setReviews(updated.data.reviews || []);
    } catch (e) {
      alert("Failed to submit review");
    }
  };

  if (!product) return null;

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle>{product.name}</DialogTitle>
      <DialogContent dividers>
        <Grid container spacing={3}>
          <Grid item xs={12} md={5}>
            <img src={product.image || "https://source.unsplash.com/random/300x300?stationery"} alt="" style={{ width: '100%', borderRadius: 8 }} />
          </Grid>
          <Grid item xs={12} md={7}>
            <Typography variant="h5" gutterBottom>₹{product.price}</Typography>
            <Typography variant="body1" paragraph>{product.description}</Typography>
            <Box display="flex" alignItems="center" gap={2} mb={3}>
              <Button variant="contained" onClick={() => onAddToCart(product, 1)} disabled={product.quantity === 0}>
                Add to Cart
              </Button>
            </Box>

            <Typography variant="h6" gutterBottom>Reviews</Typography>
            <Box maxHeight={200} overflow="auto" mb={2}>
              {reviews.length === 0 ? <Typography variant="body2">No reviews yet.</Typography> :
                reviews.map((r, i) => (
                  <Box key={i} mb={1} p={1} bgcolor="background.default" borderRadius={1}>
                    <Rating value={r.rating} size="small" readOnly />
                    <Typography variant="body2">{r.comment}</Typography>
                  </Box>
                ))
              }
            </Box>

            <Box>
              <Typography variant="subtitle2">Write a Review</Typography>
              <Rating value={rating} onChange={(_, v) => setRating(v)} />
              <TextField fullWidth size="small" placeholder="Comment..." value={reviewText} onChange={e => setReviewText(e.target.value)} sx={{ mt: 1 }} />
              <Button size="small" variant="outlined" sx={{ mt: 1 }} onClick={handleSubmitReview} disabled={!rating}>Submit</Button>
            </Box>
          </Grid>
        </Grid>
      </DialogContent>
    </Dialog>
  );
}

// Checkout Dialog
function CheckoutDialog({ open, onClose, cart, total, onProceedToPayment }) {
  const [step, setStep] = useState(0);
  const [address, setAddress] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('');
  const userId = localStorage.getItem('userId');

  const handleProceed = () => {
    onProceedToPayment({
      items: cart.map(c => ({ item: c.itemId, qty: c.qty })),
      customer: userId,
      address,
      paymentMode: paymentMethod,
      total
    });
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>Checkout</DialogTitle>
      <DialogContent dividers>
        {step === 0 && (
          <>
            <Typography variant="h6" gutterBottom>Order Summary</Typography>
            {cart.map(c => (
              <Box key={c.itemId} display="flex" justifyContent="space-between" mb={1}>
                <Typography>{c.name} x {c.qty}</Typography>
                <Typography>₹{c.price * c.qty}</Typography>
              </Box>
            ))}
            <Typography variant="h6" align="right" mt={2}>Total: ₹{total}</Typography>
            <TextField label="Delivery Address" fullWidth margin="normal" value={address} onChange={e => setAddress(e.target.value)} />
            <Button fullWidth variant="contained" sx={{ mt: 2 }} onClick={() => setStep(1)} disabled={!address}>Next: Payment</Button>
          </>
        )}
        {step === 1 && (
          <>
            <Typography variant="h6" gutterBottom>Select Payment Method</Typography>
            <Button fullWidth variant={paymentMethod === 'card' ? 'contained' : 'outlined'} onClick={() => setPaymentMethod('card')} sx={{ mb: 1 }}>Credit/Debit Card</Button>
            <Button fullWidth variant={paymentMethod === 'upi' ? 'contained' : 'outlined'} onClick={() => setPaymentMethod('upi')} sx={{ mb: 1 }}>UPI</Button>
            <Button fullWidth variant={paymentMethod === 'COD' ? 'contained' : 'outlined'} onClick={() => setPaymentMethod('COD')} sx={{ mb: 1 }}>Cash on Delivery</Button>

            <Box display="flex" gap={2} mt={2}>
              <Button fullWidth variant="outlined" onClick={() => setStep(0)}>Back</Button>
              <Button fullWidth variant="contained" onClick={handleProceed} disabled={!paymentMethod}>Proceed to Payment</Button>
            </Box>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}