import React, { useEffect, useState } from "react";
import { Box, Typography, Card, CardContent } from "@mui/material";
import axios from "axios";

export default function RetailerReviews() {
  const [items, setItems] = useState([]);
  const retailerId = localStorage.getItem("userId");

  useEffect(() => {
    if (!retailerId) return;
    axios.get(`${process.env.REACT_APP_API_URL}/items/retailers/${retailerId}/reviews`)
      .then(res => setItems(res.data || []))
      .catch(err => {
        console.error("Failed to load reviews", err);
        setItems([]);
      });
  }, [retailerId]);

  if (!retailerId) return <Typography>Please login as retailer to view reviews.</Typography>;
  if (items.length === 0) return <Typography>No reviews yet for your items.</Typography>;

  return (
    <Box>
      {items.map(it => (
        <Card key={it.itemId} sx={{ mb: 2 }}>
          <CardContent>
            <Typography variant="h6">{it.name} — Avg: {it.avgRating}</Typography>
            {it.reviews && it.reviews.length ? it.reviews.map((r, idx) => (
              <Box key={idx} sx={{ mt: 1, p: 1, border: '1px solid #eee', borderRadius: 1 }}>
                <Typography variant="body2">Rating: {r.rating} / 5</Typography>
                <Typography variant="body2">{r.comment || r.text || ''}</Typography>
                <Typography variant="caption">{r.date ? new Date(r.date).toLocaleString() : ''}</Typography>
              </Box>
            )) : <Typography>No reviews for this item.</Typography>}
          </CardContent>
        </Card>
      ))}
    </Box>
  );
}