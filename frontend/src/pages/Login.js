import React, { useState } from "react";
import { Box, TextField, Button, Typography, Paper, Divider, Stack, IconButton, InputAdornment } from "@mui/material";
import { Google, Facebook, Visibility, VisibilityOff } from "@mui/icons-material";
import axios from "axios";
import { useNavigate, Link } from "react-router-dom";

const Login = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    try {
      setMsg("");
      const res = await axios.post(`${process.env.REACT_APP_API_URL}/auth/login`, { email, password });
      localStorage.setItem("token", res.data.token);
      localStorage.setItem("role", res.data.role);
      localStorage.setItem("name", res.data.name);
      localStorage.setItem("userId", res.data.id);
      navigate("/dashboard");
    } catch (error) {
      setMsg(error.response?.data?.message || "Failed to login");
    }
  };

  const handleMockSocialLogin = (provider) => {
    alert(`${provider} login is mocked for demo purposes.`);
  };

  return (
    <Box
      minHeight="100vh"
      display="flex"
      alignItems="center"
      justifyContent="center"
      sx={{
        bgcolor: 'background.default',
        backgroundImage: 'radial-gradient(at 50% 50%, rgba(108, 99, 255, 0.1) 0%, rgba(255, 255, 255, 0) 50%)'
      }}
    >
      <Paper elevation={0} sx={{ p: 5, borderRadius: 4, width: '100%', maxWidth: 450, border: '1px solid', borderColor: 'divider' }}>
        <Typography variant="h4" align="center" gutterBottom color="primary.main" fontWeight="bold">
          Apsara
        </Typography>
        <Typography variant="body2" align="center" color="text.secondary" mb={4}>
          Welcome back! Please login to your account.
        </Typography>

        <form onSubmit={handleLogin}>
          <TextField
            label="Email Address"
            value={email}
            onChange={e => setEmail(e.target.value)}
            fullWidth
            margin="normal"
            required
            variant="outlined"
          />
          <TextField
            label="Password"
            type={showPassword ? "text" : "password"}
            value={password}
            onChange={e => setPassword(e.target.value)}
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

          <Button
            type="submit"
            variant="contained"
            color="primary"
            fullWidth
            size="large"
            sx={{ mt: 3, mb: 2, height: 48 }}
          >
            Login
          </Button>

          {msg && <Typography color="error" align="center" mt={1}>{msg}</Typography>}
        </form>

        <Divider sx={{ my: 3 }}>
          <Typography variant="caption" color="text.secondary">OR LOGIN WITH</Typography>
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
            Don't have an account? <Link to="/register" style={{ textDecoration: 'none', color: '#6C63FF', fontWeight: 600 }}>Sign up</Link>
          </Typography>
        </Box>
      </Paper>
    </Box>
  );
};

export default Login;