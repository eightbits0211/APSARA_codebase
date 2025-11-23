import React from 'react';
import { Box, Typography, Slider, FormControl, FormLabel, FormGroup, FormControlLabel, Checkbox, RadioGroup, Radio, Paper, Divider } from '@mui/material';

const categories = ['Pens', 'Pencils', 'Markers', 'Erasers', 'Notebooks', 'Crayons', 'Others'];

const FilterSidebar = ({ filters, onFilterChange, retailers }) => {
    const handleRetailerChange = (retailerId) => {
        const current = filters.retailers || [];
        const newRetailers = current.includes(retailerId)
            ? current.filter(r => r !== retailerId)
            : [...current, retailerId];
        onFilterChange({ ...filters, retailers: newRetailers });
    };

    const handleCategoryChange = (cat) => {
        const newCats = filters.categories.includes(cat)
            ? filters.categories.filter(c => c !== cat)
            : [...filters.categories, cat];
        onFilterChange({ ...filters, categories: newCats });
    };

    return (
        <Paper elevation={0} sx={{ p: 3, height: '100%', borderRight: '1px solid', borderColor: 'divider' }}>
            <Typography variant="h6" gutterBottom fontWeight="bold">Filters</Typography>

            <Box mb={4}>
                <FormLabel component="legend" sx={{ mb: 1, fontWeight: 600 }}>Price Range</FormLabel>
                <Slider
                    value={filters.priceRange}
                    onChange={(_, newValue) => onFilterChange({ ...filters, priceRange: newValue })}
                    valueLabelDisplay="auto"
                    min={0}
                    max={1000}
                />
                <Box display="flex" justifyContent="space-between">
                    <Typography variant="caption">₹0</Typography>
                    <Typography variant="caption">₹1000+</Typography>
                </Box>
            </Box>

            <Divider sx={{ my: 2 }} />

            <Box mb={4}>
                <FormLabel component="legend" sx={{ mb: 1, fontWeight: 600 }}>Retailers</FormLabel>
                <FormGroup>
                    {retailers && retailers.map(retailer => (
                        <FormControlLabel
                            key={retailer.id}
                            control={
                                <Checkbox
                                    checked={filters.retailers && filters.retailers.includes(retailer.id)}
                                    onChange={() => handleRetailerChange(retailer.id)}
                                    size="small"
                                />
                            }
                            label={<Typography variant="body2">{retailer.name}</Typography>}
                        />
                    ))}
                    {(!retailers || retailers.length === 0) && <Typography variant="caption" color="text.secondary">No retailers found</Typography>}
                </FormGroup>
            </Box>

            <Divider sx={{ my: 2 }} />

            <Box mb={4}>
                <FormLabel component="legend" sx={{ mb: 1, fontWeight: 600 }}>Categories</FormLabel>
                <FormGroup>
                    {categories.map(cat => (
                        <FormControlLabel
                            key={cat}
                            control={
                                <Checkbox
                                    checked={filters.categories.includes(cat)}
                                    onChange={() => handleCategoryChange(cat)}
                                    size="small"
                                />
                            }
                            label={<Typography variant="body2">{cat}</Typography>}
                        />
                    ))}
                </FormGroup>
            </Box>

            <Divider sx={{ my: 2 }} />

            <Box>
                <FormLabel component="legend" sx={{ mb: 1, fontWeight: 600 }}>Availability</FormLabel>
                <RadioGroup
                    value={filters.availability}
                    onChange={(e) => onFilterChange({ ...filters, availability: e.target.value })}
                >
                    <FormControlLabel value="all" control={<Radio size="small" />} label={<Typography variant="body2">All Items</Typography>} />
                    <FormControlLabel value="inStock" control={<Radio size="small" />} label={<Typography variant="body2">In Stock Only</Typography>} />
                </RadioGroup>
            </Box>
        </Paper>
    );
};

export default FilterSidebar;
