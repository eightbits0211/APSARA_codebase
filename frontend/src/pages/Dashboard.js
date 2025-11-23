import React from "react";
import { Box, Typography, Container } from "@mui/material";
import CustomerDashboard from "../components/CustomerDashboard";
import RetailerDashboard from "../components/RetailerDashboard";
import WholesalerDashboard from "../components/WholesalerDashboard";
import { Navigate } from "react-router-dom";

function Dashboard() {
  const role = localStorage.getItem("role");

  if (!role) {
    return <Navigate to="/login" replace />;
  }

  return (
    <Box sx={{ minHeight: "100vh", bgcolor: "background.default", py: 4 }}>
      <Container maxWidth="xl">
        {role === "customer" && <CustomerDashboard />}
        {role === "retailer" && <RetailerDashboard />}
        {role === "wholesaler" && <WholesalerDashboard />}
        {!["customer", "retailer", "wholesaler"].includes(role) && (
          <Typography variant="h5" color="error">Invalid role!</Typography>
        )}
      </Container>
    </Box>
  );
}
export default Dashboard;