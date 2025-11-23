import React, { useCallback, useEffect, useState } from "react";
import {
  Typography,
  Box,
  Card,
  CardContent,
  CardActions,
  Button,
  Grid,
  Divider,
  Chip,
  CircularProgress,
} from "@mui/material";
import axios from "axios";

/**
 * RetailerOrdersSales.js
 *
 * Shows customer orders that include items sold by the logged-in retailer.
 * - Fetches from GET /api/orders/retailer/sales/:retailerId
 * - Allows retailer to mark their portion of an order as "shipped" and "delivered"
 *   by calling PATCH /api/orders/:id/status with { status, actor }
 *
 * This version uses useCallback for stable references and supplies correct dependency arrays.
 */

export default function RetailerOrdersSales() {
  const retailerId = localStorage.getItem("userId");
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(false);
  const [updating, setUpdating] = useState(null); // orderId being updated
  const [error, setError] = useState("");
  

  // stable fetchOrders using useCallback so it can be used in useEffect deps safely
 const fetchOrders = useCallback(async () => {
  if (!retailerId) {
    console.warn("RetailerOrdersSales: no retailerId found in localStorage");
    setOrders([]);
    setError("Not logged in as retailer");
    return;
  }
  setLoading(true);
  setError("");
  try {
    const url = `${process.env.REACT_APP_API_URL}/orders/retailer/sales/${retailerId}`;
    console.info("RetailerOrdersSales: fetching", url);
    const res = await axios.get(url);
    console.info("RetailerOrdersSales: response", res.data);
    // res.data should be an array; guard defensively
    setOrders(Array.isArray(res.data) ? res.data : []);
  } catch (err) {
    console.error("RetailerOrdersSales: fetch failed", err, err?.response?.data);
    setError(err?.response?.data?.message || err.message || "Failed to load orders");
    setOrders([]);
  } finally {
    setLoading(false);
  }
}, [retailerId]);

  useEffect(() => {
    if (!retailerId) return;
    // initial load
    fetchOrders();

    // auto-refresh every 20s to reflect stock/status changes
    const t = setInterval(() => {
      fetchOrders();
    }, 20000);
    return () => clearInterval(t);
  }, [retailerId, fetchOrders]);

  const markStatus = useCallback(
    async (orderId, newStatus) => {
      if (!retailerId) {
        alert("Not authenticated as retailer");
        return;
      }
      if (!window.confirm(`Are you sure you want to mark this order as "${newStatus}"?`))
        return;
      try {
        setUpdating(orderId);
        await axios.patch(
          `${process.env.REACT_APP_API_URL}/orders/${orderId}/status`,
          { status: newStatus, actor: retailerId }
        );
        // optimistic update — reflect new status locally
        setOrders((prev) => prev.map((o) => (o._id === orderId ? { ...o, status: newStatus } : o)));
      } catch (e) {
        console.error("Failed to update order status:", e);
        alert("Failed to update status: " + (e?.response?.data?.message || e?.message));
        // refresh canonical state from server
        try {
          await fetchOrders();
        } catch (_) {
          /* ignore */
        }
      } finally {
        setUpdating(null);
      }
    },
    [retailerId, fetchOrders]
  );

  if (!retailerId) {
    return <Typography color="error">Please login as retailer to view sales orders.</Typography>;
  }

  return (
    <Box>
      <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 2 }}>
        <Typography variant="h6">Customer Orders (Your items)</Typography>
        <Button size="small" onClick={fetchOrders}>Refresh</Button>
      </Box>

      {loading && (
        <Box sx={{ display: "flex", justifyContent: "center", my: 4 }}>
          <CircularProgress />
        </Box>
      )}

      {error && (
        <Typography color="error" sx={{ mb: 2 }}>
          {error}
        </Typography>
      )}

      {!loading && orders.length === 0 && (
        <Typography>No customer orders including your items yet.</Typography>
      )}

      <Grid container spacing={2}>
        {orders.map((order) => {
          // Items that belong to this retailer within the order
          const myItems = (order.items || []).filter(
            (it) => it.item && String(it.item.seller) === String(retailerId)
          );

          if (myItems.length === 0) return null; // skip orders without retailer's items

          return (
            <Grid item xs={12} key={order._id}>
              <Card>
                <CardContent>
                  <Box sx={{ display: "flex", justifyContent: "space-between", mb: 1 }}>
                    <Box>
                      <Typography variant="subtitle1">Order ID: {order._id}</Typography>
                      <Typography variant="body2" color="text.secondary">
                        Customer: {order.customer?.name || order.customer?.email || "Customer"}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        Placed: {order.placedAt ? new Date(order.placedAt).toLocaleString() : "—"}
                      </Typography>
                    </Box>
                    <Box sx={{ textAlign: "right" }}>
                      <Chip
                        label={order.status || "pending"}
                        color={
                          order.status === "placed"
                            ? "info"
                            : order.status === "shipped"
                            ? "warning"
                            : order.status === "delivered"
                            ? "success"
                            : order.status === "fulfilled"
                            ? "primary"
                            : "default"
                        }
                      />
                    </Box>
                  </Box>

                  <Divider sx={{ mb: 1 }} />

                  <Typography variant="subtitle2">Your items in this order:</Typography>
                  <Box component="ul" sx={{ pl: 3 }}>
                    {myItems.map((it, idx) => (
                      <li key={idx}>
                        <Typography component="span">
                          {it.item?.name || "Item"} — Qty: {it.qty}
                        </Typography>
                      </li>
                    ))}
                  </Box>

                  {/* Optionally show other items in order */}
                  {order.items && order.items.length > myItems.length && (
                    <>
                      <Divider sx={{ my: 1 }} />
                      <Typography variant="subtitle2">Other items in order:</Typography>
                      <Box component="ul" sx={{ pl: 3 }}>
                        {order.items
                          .filter((it) => !(it.item && String(it.item.seller) === String(retailerId)))
                          .map((it, idx) => (
                            <li key={idx}>
                              <Typography component="span">
                                {it.item?.name || "Item"} — Qty: {it.qty}
                              </Typography>
                            </li>
                          ))}
                      </Box>
                    </>
                  )}

                  {order.address && (
                    <>
                      <Divider sx={{ my: 1 }} />
                      <Typography variant="body2"><b>Delivery address:</b> {order.address}</Typography>
                    </>
                  )}
                </CardContent>

                <CardActions>
                  {/* Mark Shipped: available when order status is 'placed' */}
                  {order.status === "placed" && (
                    <Button
                      size="small"
                      color="primary"
                      disabled={updating === order._id}
                      onClick={() => markStatus(order._id, "shipped")}
                    >
                      {updating === order._id ? "Updating..." : "Mark Shipped"}
                    </Button>
                  )}

                  {/* Mark Delivered: available when status is 'shipped' */}
                  {order.status === "shipped" && (
                    <Button
                      size="small"
                      color="success"
                      disabled={updating === order._id}
                      onClick={() => markStatus(order._id, "delivered")}
                    >
                      {updating === order._id ? "Updating..." : "Mark Delivered"}
                    </Button>
                  )}

                  <Button
                    size="small"
                    onClick={() => {
                      // quick action: show a simple alert with json (or navigate to order page)
                      const details = {
                        id: order._id,
                        status: order.status,
                        items: order.items.map(i => ({ name: i.item?.name, qty: i.qty })),
                        customer: order.customer?.name || order.customer?.email
                      };
                      alert(JSON.stringify(details, null, 2));
                    }}
                  >
                    View Details
                  </Button>
                </CardActions>
              </Card>
            </Grid>
          );
        })}
      </Grid>
    </Box>
  );
}