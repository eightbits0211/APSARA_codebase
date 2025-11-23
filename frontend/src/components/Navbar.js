import React, { useState } from 'react';
import {
    AppBar, Toolbar, Typography, IconButton, Box, Menu, MenuItem, useTheme
} from '@mui/material';
import AccountCircle from '@mui/icons-material/AccountCircle';
import axios from 'axios';

export default function Navbar({ children, title = "Apsara" }) {
    const theme = useTheme();
    const [anchorEl, setAnchorEl] = useState(null);
    const userId = localStorage.getItem('userId');

    const handleMenu = (event) => {
        setAnchorEl(event.currentTarget);
    };

    const handleClose = () => {
        setAnchorEl(null);
    };

    const handleLogout = () => {
        localStorage.clear();
        window.location.href = "/login";
    };

    const [profileOpen, setProfileOpen] = useState(false);
    const [profile, setProfile] = useState(null);

    const handleProfile = async () => {
        setAnchorEl(null);
        // In a real app, we might show a dialog here. 
        // For now, let's just alert the user details or show a simple dialog if we want to be fancy.
        // But since the user just asked for the bar, I'll stick to the existing pattern.
        // The CustomerDashboard has a specific dialog. I'll try to make this generic or just show an alert for now for other roles.

        if (userId) {
            try {
                const res = await axios.get(`${process.env.REACT_APP_API_URL}/auth/profile/${userId}`);
                alert(`Name: ${res.data.name}\nEmail: ${res.data.email}\nRole: ${res.data.role}\nLocation: ${res.data.location}`);
            } catch (e) {
                console.error(e);
            }
        }
    };

    return (
        <AppBar position="sticky" elevation={0} sx={{ zIndex: theme.zIndex.drawer + 1 }}>
            <Toolbar>
                <Typography variant="h6" sx={{ flexGrow: 1, fontWeight: 'bold', letterSpacing: 1 }}>
                    {title}
                </Typography>

                {children}

                <IconButton
                    size="large"
                    aria-label="account of current user"
                    aria-controls="menu-appbar"
                    aria-haspopup="true"
                    onClick={handleMenu}
                    color="inherit"
                >
                    <AccountCircle />
                </IconButton>
                <Menu
                    id="menu-appbar"
                    anchorEl={anchorEl}
                    anchorOrigin={{
                        vertical: 'top',
                        horizontal: 'right',
                    }}
                    keepMounted
                    transformOrigin={{
                        vertical: 'top',
                        horizontal: 'right',
                    }}
                    open={Boolean(anchorEl)}
                    onClose={handleClose}
                >
                    <MenuItem onClick={handleProfile}>My Profile</MenuItem>
                    <MenuItem onClick={handleLogout}>Logout</MenuItem>
                </Menu>
            </Toolbar>
        </AppBar>
    );
}
