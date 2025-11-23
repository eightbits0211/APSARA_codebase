import React, { useEffect, useState } from "react";
import {
    Typography, Box, Grid, Card, CardContent, CardActions, Button, IconButton
} from "@mui/material";
import axios from "axios";
import DeleteIcon from "@mui/icons-material/Delete";

export default function RetailerStorefront() {
    const [items, setItems] = useState([]);
    const [loading, setLoading] = useState(false);
    const sellerId = localStorage.getItem("userId");

    const load = async () => {
        if (!sellerId) return setItems([]);
        setLoading(true);
        try {
            // Fetch storefront items (type=retailer)
            const res = await axios.get(`${process.env.REACT_APP_API_URL}/items?seller=${sellerId}&type=retailer`);
            setItems(res.data || []);
        } catch (e) {
            console.error("Failed to load storefront", e);
            setItems([]);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        load();
    }, [sellerId]);

    const handleRemove = async (id) => {
        if (!window.confirm("Remove this item from storefront? (Stock will be lost/deleted)")) return;
        try {
            await axios.delete(`${process.env.REACT_APP_API_URL}/items/${id}`);
            load();
        } catch (e) {
            alert("Failed to delete");
        }
    };

    return (
        <Box>
            <Typography variant="h5" gutterBottom>My Storefront (Live)</Typography>
            <Typography variant="body2" color="text.secondary" paragraph>
                These items are visible to customers.
            </Typography>

            {loading && <Typography>Loading...</Typography>}

            <Grid container spacing={2}>
                {items.length === 0 && !loading && <Typography>No items in storefront. List items from your Warehouse.</Typography>}
                {items.map(item => (
                    <Grid item xs={12} sm={6} md={4} key={item._id}>
                        <Card>
                            <CardContent>
                                <img src={item.image || "https://source.unsplash.com/random/200x200?stationery"} alt={item.name} style={{ width: '100%', height: 140, objectFit: 'cover' }} />
                                <Typography variant="h6" sx={{ mt: 1 }}>{item.name}</Typography>
                                <Typography variant="h6" color="primary">₹{item.price}</Typography>
                                <Typography>Qty Available: {item.quantity}</Typography>
                            </CardContent>
                            <CardActions>
                                <IconButton color="error" onClick={() => handleRemove(item._id)}>
                                    <DeleteIcon />
                                </IconButton>
                            </CardActions>
                        </Card>
                    </Grid>
                ))}
            </Grid>
        </Box>
    );
}
