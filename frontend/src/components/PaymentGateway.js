import React, { useState } from 'react';
import { Dialog, DialogTitle, DialogContent, DialogActions, Button, TextField, Typography, Box, CircularProgress } from '@mui/material';

export default function PaymentGateway({ open, onClose, amount, onPaymentSuccess, mode = 'card' }) {
    const [loading, setLoading] = useState(false);
    const [cardDetails, setCardDetails] = useState({ number: '', expiry: '', cvv: '' });
    const [upiId, setUpiId] = useState('');

    const handlePay = () => {
        if (mode === 'card') {
            if (!cardDetails.number || !cardDetails.expiry || !cardDetails.cvv) {
                return alert("Please enter all card details");
            }
        } else if (mode === 'upi') {
            if (!upiId) {
                return alert("Please enter UPI ID");
            }
        }

        setLoading(true);
        // Simulate payment processing delay
        setTimeout(() => {
            setLoading(false);
            const transactionId = `txn_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
            onPaymentSuccess(transactionId);
            onClose();
        }, 2000);
    };

    return (
        <Dialog open={open} onClose={loading ? null : onClose} maxWidth="xs" fullWidth>
            <DialogTitle>Secure Payment ({mode === 'upi' ? 'UPI' : 'Card'})</DialogTitle>
            <DialogContent>
                <Box sx={{ textAlign: 'center', mb: 2 }}>
                    <Typography variant="h6">Amount to Pay: ₹{amount}</Typography>
                </Box>

                {mode === 'card' ? (
                    <>
                        <TextField
                            label="Card Number"
                            fullWidth
                            margin="dense"
                            value={cardDetails.number}
                            onChange={e => setCardDetails({ ...cardDetails, number: e.target.value })}
                            disabled={loading}
                        />
                        <Box sx={{ display: 'flex', gap: 2 }}>
                            <TextField
                                label="Expiry (MM/YY)"
                                fullWidth
                                margin="dense"
                                value={cardDetails.expiry}
                                onChange={e => setCardDetails({ ...cardDetails, expiry: e.target.value })}
                                disabled={loading}
                            />
                            <TextField
                                label="CVV"
                                fullWidth
                                margin="dense"
                                type="password"
                                value={cardDetails.cvv}
                                onChange={e => setCardDetails({ ...cardDetails, cvv: e.target.value })}
                                disabled={loading}
                            />
                        </Box>
                    </>
                ) : (
                    <TextField
                        label="Enter UPI ID"
                        placeholder="example@upi"
                        fullWidth
                        margin="dense"
                        value={upiId}
                        onChange={e => setUpiId(e.target.value)}
                        disabled={loading}
                    />
                )}

                {loading && (
                    <Box sx={{ display: 'flex', justifyContent: 'center', mt: 2, alignItems: 'center', gap: 1 }}>
                        <CircularProgress size={20} />
                        <Typography variant="body2">Processing payment...</Typography>
                    </Box>
                )}
            </DialogContent>
            <DialogActions>
                <Button onClick={onClose} disabled={loading}>Cancel</Button>
                <Button variant="contained" onClick={handlePay} disabled={loading}>
                    Pay ₹{amount}
                </Button>
            </DialogActions>
        </Dialog>
    );
}
