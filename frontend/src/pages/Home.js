import React from "react";
import { Box, Typography, Button, Stack } from "@mui/material";
import StorefrontIcon from '@mui/icons-material/Storefront';

const Home = () => (
  <Box
    sx={{
      minHeight: "100vh",
      background: 'linear-gradient(120deg,#7f7fd5,#86a8e7,#91eac9)',
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      color: "#333",
    }}
  >
    <StorefrontIcon sx={{ fontSize: 90, mb: 2, color: '#fff' }} />
    <Typography variant="h3" fontWeight={700} color="#fff">APSARA Stationery</Typography>
    <Typography variant="h6" sx={{ mt: 2, color: "#f5f5f7" }}>
      Your one-stop place for all art & office supplies. Local, authentic, and fast!
    </Typography>
    <Stack direction="row" spacing={2} sx={{ mt: 4 }}>
      <Button size="large" variant="contained" color="success" href="/register">Get Started</Button>
      <Button size="large" variant="outlined" color="inherit" href="/login">Login</Button>
    </Stack>
  </Box>
);

export default Home;