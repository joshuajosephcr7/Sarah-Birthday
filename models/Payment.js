const mongoose = require('mongoose');

const paymentSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    invoiceNumber: {
        type: String,
        required: true,
        unique: true
    },
    amount: {
        type: Number,
        required: true
    },
    category: {
        type: String,
        required: true
    },
    status: {
        type: String,
        enum: ['Completed', 'Pending', 'Overdue'],
        default: 'Pending'
    },
    paymentMethod: {
        type: String,
        enum: ['Cash', 'UPI', 'QR Code', ''],
        default: ''
    },
    date: {
        type: Date,
        default: Date.now
    },
    dueDate: Date
}, { timestamps: true });

module.exports = mongoose.model('Payment', paymentSchema);
