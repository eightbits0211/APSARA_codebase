import React, { useState } from "react";
import { Box, TextField, Button, Typography, Paper, Divider, Stack, IconButton, InputAdornment } from "@mui/material";
import { Google, Facebook, Visibility, VisibilityOff } from "@mui/icons-material";
import axios from "axios";
import { useNavigate, Link } from "react-router-dom";

const Register = () => {
  const [role, setRole] = useState("customer");
  const [form, setForm] = useState({ name: "", email: "", password: "", location: "" });
  const [msg, setMsg] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const navigate = useNavigate();

  const handleChange = e => setForm({ ...form, [e.target.name]: e.target.value });

  const handleRegister = async (e) => {
    e.preventDefault();
    try {
      setMsg("");
      await axios.post(`${process.env.REACT_APP_API_URL}/auth/register`, { ...form, role });
      setMsg("Registered! Redirecting to login...");
      setTimeout(() => navigate("/login"), 1500);
    } catch (err) {
      setMsg(err.response?.data?.message || "Failed to register");
    }
  }

  const handleMockSocialLogin = (provider) => {
    alert(`${provider} signup is mocked for demo purposes.`);
  };

  return (
    <Box
      minHeight="100vh"
      display="flex"
      alignItems="center"
      justifyContent="center"
      sx={{
        bgcolor: 'background.default',
        backgroundImage: 'radial-gradient(at 50% 50%, rgba(255, 101, 132, 0.1) 0%, rgba(255, 255, 255, 0) 50%)'
      }}
    >
      <Paper elevation={0} sx={{ p: 5, borderRadius: 4, width: '100%', maxWidth: 500, border: '1px solid', borderColor: 'divider' }}>
        <Typography variant="h4" align="center" gutterBottom color="primary.main" fontWeight="bold">
          Join Apsara
        </Typography>
        <Typography variant="body2" align="center" color="text.secondary" mb={4}>
          Create your account to get started.
        </Typography>

        <form onSubmit={handleRegister}>
          <TextField
            label="Full Name"
            name="name"
            value={form.name}
            onChange={handleChange}
            fullWidth
            margin="normal"
            required
            variant="outlined"
          />
          <TextField
            label="Email Address"
            name="email"
            value={form.email}
            onChange={handleChange}
            fullWidth
            margin="normal"
            required
            variant="outlined"
          />
          <TextField
            label="Password"
            name="password"
            type={showPassword ? "text" : "password"}
            value={form.password}
            onChange={handleChange}
            fullWidth
            margin="normal"
            required
            variant="outlined"
            InputProps={{
              endAdornment: (
                <InputAdornment position="end">
                  <IconButton onClick={() => setShowPassword(!showPassword)} edge="end">
                    {showPassword ? <VisibilityOff /> : <Visibility />}
                  </IconButton>
                </InputAdornment>
              )
            }}
          />

          <TextField
            select
            label="I am a..."
            value={role}
            onChange={e => setRole(e.target.value)}
            fullWidth
            margin="normal"
            SelectProps={{
              native: true,
            }}
            variant="outlined"
          >
            <option value="customer">Customer</option>
            <option value="retailer">Retailer</option>
            <option value="wholesaler">Wholesaler</option>
          </TextField>

          <TextField
            label="Location"
            name="location"
            value={form.location}
            onChange={handleChange}
            fullWidth
            margin="normal"
            required
            variant="outlined"
            helperText="We use this to show local products"
          />

          <Button
            type="submit"
            variant="contained"
            color="primary"
            fullWidth
            size="large"
            sx={{ mt: 3, mb: 2, height: 48 }}
          >
            Create Account
          </Button>

          {msg && <Typography color={msg.includes('Registered') ? "success.main" : "error"} align="center" mt={1}>{msg}</Typography>}
        </form>

        <Divider sx={{ my: 3 }}>
          <Typography variant="caption" color="text.secondary">OR SIGN UP WITH</Typography>
        </Divider>

        <Stack direction="row" spacing={2} justifyContent="center">
          <Button
            variant="outlined"
            startIcon={<Google />}
            onClick={() => handleMockSocialLogin('Google')}
            fullWidth
            sx={{ borderColor: '#ddd', color: 'text.primary' }}
          >
            Google
          </Button>
          <Button
            variant="outlined"
            startIcon={<Facebook />}
            onClick={() => handleMockSocialLogin('Facebook')}
            fullWidth
            sx={{ borderColor: '#ddd', color: 'text.primary' }}
          >
            Facebook
          </Button>
        </Stack>

        <Box mt={4} textAlign="center">
          <Typography variant="body2" color="text.secondary">
            Already have an account? <Link to="/login" style={{ textDecoration: 'none', color: '#6C63FF', fontWeight: 600 }}>Login</Link>
          </Typography>
        </Box>
      </Paper>
    </Box>
  );
};

export default Register;