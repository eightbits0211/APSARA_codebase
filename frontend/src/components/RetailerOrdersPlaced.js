import React, { useEffect, useState } from 'react';
import { Typography, Box, Card, CardContent, Button } from "@mui/material";
import axios from 'axios';

export default function RetailerOrdersPlaced() {
  const [orders, setOrders] = useState([]);
  const retailerId = localStorage.getItem('userId');

  useEffect(() => {
    if (!retailerId) return;
    axios.get(`${process.env.REACT_APP_API_URL}/orders/retailer/placed/${retailerId}`)
      .then(res => setOrders(res.data || []))
      .catch(err => { console.error(err); setOrders([]); });
  }, []);

  if (!retailerId) return <Typography>Login again to view placed orders.</Typography>;

  if (orders.length === 0) return <Typography>No wholesale orders placed yet.</Typography>;

  return (
    <Box>
      {orders.map(order => (
        <Card key={order._id} sx={{ mb: 2 }}>
          <CardContent>
            <Typography>Order ID: {order._id}</Typography>
            <Typography>Wholesaler: {order.wholesaler?.name || order.wholesaler?.email}</Typography>
            <Typography>Status: {order.status}</Typography>
            <Typography>Date: {new Date(order.placedAt).toLocaleString()}</Typography>
            <Typography>Items:</Typography>
            <ul>
              {order.items.map((it, i) => (
                <li key={i}>{it.item?.name || 'item'} — Qty: {it.qty}</li>
              ))}
            </ul>
            <Typography>Notes: {order.notes || '—'}</Typography>
          </CardContent>
          <Box sx={{ p: 1 }}>
            {/* Optionally add actions: view details, cancel, etc. */}
            <Button size="small" onClick={() => window.alert('View details not implemented')}>View details</Button>
          </Box>
        </Card>
      ))}
    </Box>
  );
}