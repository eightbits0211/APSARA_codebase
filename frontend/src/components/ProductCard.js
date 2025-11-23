import React from 'react';
import { Card, CardMedia, CardContent, Typography, CardActions, Button, Box, Rating, Chip } from '@mui/material';
import { AddShoppingCart, Visibility } from '@mui/icons-material';

const ProductCard = ({ product, onAddToCart, onViewDetails }) => {
    return (
        <Card
            sx={{
                height: '100%',
                display: 'flex',
                flexDirection: 'column',
                position: 'relative',
                overflow: 'visible',
            }}
        >
            {product.quantity === 0 && (
                <Chip
                    label="Out of Stock"
                    color="error"
                    size="small"
                    sx={{ position: 'absolute', top: 10, right: 10, zIndex: 1 }}
                />
            )}
            <CardMedia
                component="img"
                image={product.image || "https://source.unsplash.com/random/300x300?stationery"}
                alt={product.name}
                height="200"
                sx={{
                    borderTopLeftRadius: 12,
                    borderTopRightRadius: 12,
                    objectFit: 'cover'
                }}
            />
            <CardContent sx={{ flexGrow: 1, pb: 1 }}>
                <Typography gutterBottom variant="h6" component="div" noWrap>
                    {product.name}
                </Typography>
                <Box display="flex" justifyContent="space-between" alignItems="center" mb={1}>
                    <Typography variant="h6" color="primary.main" fontWeight="bold">
                        ₹{product.price}
                    </Typography>
                    <Rating value={product.avgRating || 4.5} precision={0.5} size="small" readOnly />
                </Box>
                <Typography variant="caption" display="block" color="text.secondary" mb={1}>
                    Sold by: {product.seller?.name || 'Unknown Retailer'}
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{
                    display: '-webkit-box',
                    WebkitLineClamp: 2,
                    WebkitBoxOrient: 'vertical',
                    overflow: 'hidden',
                    height: 40
                }}>
                    {product.description || "No description available."}
                </Typography>
            </CardContent>
            <CardActions sx={{ p: 2, pt: 0 }}>
                <Button
                    variant="contained"
                    fullWidth
                    startIcon={<AddShoppingCart />}
                    disabled={product.quantity === 0}
                    onClick={(e) => { e.stopPropagation(); onAddToCart(product); }}
                >
                    Add
                </Button>
                <Button
                    variant="outlined"
                    fullWidth
                    startIcon={<Visibility />}
                    onClick={(e) => { e.stopPropagation(); onViewDetails(product); }}
                >
                    View
                </Button>
            </CardActions>
        </Card>
    );
};

export default ProductCard;
