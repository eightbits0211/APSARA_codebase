import React, { useState } from 'react';
import { Typography, Tabs, Tab, Box, Paper, Container } from "@mui/material";
import RetailerInventory from "./RetailerInventory";
import RetailerStorefront from "./RetailerStorefront";
import RetailerOrdersPlaced from "./RetailerOrdersPlaced";
import RetailerOrdersSales from "./RetailerOrdersSales";
import RetailerPlaceOrder from "./RetailerPlaceOrder";
import RetailerReviews from "./RetailerReviews";
import Navbar from "./Navbar";

export default function RetailerDashboard() {
  const [tab, setTab] = useState(0);

  return (
    <Box sx={{ bgcolor: '#f4f6f8', minHeight: '100vh' }}>
      <Navbar />
      <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
        <Paper sx={{ mb: 3 }}>
          <Tabs value={tab} onChange={(e, v) => setTab(v)} centered>
            <Tab label="Customer Orders" />
            <Tab label="Warehouse Inventory" />
            <Tab label="My Storefront" />
            <Tab label="Place Orders (Wholesale)" />
            <Tab label="My Orders" />
            <Tab label="Customer Feedback" />
          </Tabs>
        </Paper>

        {tab === 0 && <RetailerOrdersSales />}
        {tab === 1 && <RetailerInventory />}
        {tab === 2 && <RetailerStorefront />}
        {tab === 3 && <RetailerPlaceOrder />}
        {tab === 4 && <RetailerOrdersPlaced />}
        {tab === 5 && <RetailerReviews />}
      </Container>
    </Box>
  );
}
