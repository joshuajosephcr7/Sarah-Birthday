const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const dotenv = require('dotenv');
const path = require('path');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const User = require('./models/User');
const Booking = require('./models/Booking');
const Performance = require('./models/Performance');
const Announcement = require('./models/Announcement');
const Payment = require('./models/Payment');
const Attendance = require('./models/Attendance');
const Feedback = require('./models/Feedback');

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// Global request logger
app.use((req, res, next) => {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
    next();
});

// Connect to MongoDB
const mongoURI = process.env.MONGODB_URI;
if (!mongoURI) {
    console.error('❌ MONGODB_URI is not defined in .env file');
} else {
    mongoose.connect(mongoURI)
        .then(() => console.log('✅ Connected to MongoDB'))
        .catch(err => {
            console.error('❌ MongoDB connection error:', err.message);
        });
}

// JWT Middleware
const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    if (!token) {
        console.warn('Auth Failed: No token provided');
        return res.status(401).json({ message: 'No token provided' });
    }

    jwt.verify(token, process.env.JWT_SECRET || 'secret123', (err, user) => {
        if (err) {
            console.error('Auth Failed: Invalid token', err.message);
            return res.status(403).json({ message: 'Invalid token' });
        }
        req.user = user;
        next();
    });
};

// Admin-only middleware
const requireAdmin = (req, res, next) => {
    if (req.user.role !== 'admin') {
        console.warn(`Auth Failed: Admin role required, user has: ${req.user.role}`);
        return res.status(403).json({ message: 'Admin access required' });
    }
    next();
};

// ═══════════════════════════════════════════════
// AUTH ROUTES
// ═══════════════════════════════════════════════

// Register — STUDENT ONLY (coaches added by admin)
app.post('/api/auth/register', async (req, res) => {
    try {
        const { fullName, email, password, dob, playerRole, contactNumber, experienceLevel } = req.body;
        
        // Hardening: email validation and trim
        const cleanEmail = email.toLowerCase().trim();
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(cleanEmail)) {
            return res.status(400).json({ message: 'Invalid email address format' });
        }

        let user = await User.findOne({ email: cleanEmail });
        if (user) return res.status(400).json({ message: 'An account with this email already exists' });

        // Force role to student — no public admin/coach registration
        user = new User({ 
            fullName: fullName.trim(), 
            email: cleanEmail, 
            password, 
            dob, 
            playerRole, 
            contactNumber, 
            experienceLevel, 
            role: 'student' 
        });
        await user.save();
        
        const token = jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET || 'secret123');
        res.status(201).json({ token, user: { id: user._id, fullName: user.fullName, role: user.role } });
    } catch (err) {
        console.error('Registration Error:', err);
        res.status(500).json({ message: 'Registration failed. Please try again.' });
    }
});

// Login — role auto-detected from database
app.post('/api/auth/login', async (req, res) => {
    try {
        const { email, password } = req.body;
        const user = await User.findOne({ email });
        
        if (!user) {
            return res.status(400).json({ message: 'Wrong credentials' });
        }

        const isMatch = await user.comparePassword(password);
        if (!isMatch) {
            return res.status(400).json({ message: 'Wrong credentials' });
        }

        const token = jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET || 'secret123');
        res.json({ token, user: { id: user._id, fullName: user.fullName, role: user.role } });
    } catch (err) {
        console.error('Login Error:', err);
        res.status(500).json({ message: 'Login failed. Please try again.' });
    }
});

// ═══════════════════════════════════════════════
// ADMIN: COACH MANAGEMENT
// ═══════════════════════════════════════════════

// Admin creates a coach account
app.post('/api/admin/create-coach', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const { fullName, email, password, contactNumber, playerRole } = req.body;
        
        let existing = await User.findOne({ email });
        if (existing) return res.status(400).json({ message: 'A user with this email already exists' });

        const coach = new User({ 
            fullName, email, password, 
            contactNumber, 
            playerRole: playerRole || 'Coach',
            role: 'coach' 
        });
        await coach.save();
        
        res.status(201).json({ message: 'Coach account created successfully', coach: { id: coach._id, fullName: coach.fullName, email: coach.email } });
    } catch (err) {
        console.error('Create coach error:', err);
        res.status(500).json({ message: 'Failed to create coach account' });
    }
});

// Admin creates a physio account
app.post('/api/admin/create-physio', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const { fullName, email, password, contactNumber } = req.body;
        
        let existing = await User.findOne({ email });
        if (existing) return res.status(400).json({ message: 'A user with this email already exists' });

        const physio = new User({ 
            fullName, email, password, 
            contactNumber, 
            role: 'physio' 
        });
        await physio.save();
        
        res.status(201).json({ message: 'Physio account created successfully', physio: { id: physio._id, fullName: physio.fullName, email: physio.email } });
    } catch (err) {
        console.error('Create physio error:', err);
        res.status(500).json({ message: 'Failed to create physio account' });
    }
});

// Admin deletes a user
app.delete('/api/admin/users/:id', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const user = await User.findById(req.params.id);
        if (!user) return res.status(404).json({ message: 'User not found' });
        if (user.role === 'admin') return res.status(403).json({ message: 'Cannot delete admin account' });
        
        await User.findByIdAndDelete(req.params.id);
        res.json({ message: 'User removed from academy' });
    } catch (err) {
        console.error('User Deletion Error:', err);
        res.status(500).json({ message: 'Failed to remove user' });
    }
});

// ═══════════════════════════════════════════════
// USER MANAGEMENT
// ═══════════════════════════════════════════════

app.get('/api/users', authenticateToken, async (req, res) => {
    if (req.user.role !== 'admin' && req.user.role !== 'coach') {
        return res.status(403).json({ message: 'Access denied' });
    }
    try {
        let query = {};
        if (req.user.role === 'coach') {
            // Coaches only see their assigned students
            query = { assignedCoach: req.user.id, role: 'student' };
        }
        const users = await User.find(query, '-password')
            .populate('assignedCoach', 'fullName')
            .sort({ role: 1, fullName: 1 });
        res.json(users);
    } catch (err) {
        console.error('Fetch Users Error:', err);
        res.status(500).json({ message: 'Failed to fetch users' });
    }
});

// Public route to get coaches (for student registration coach select)
app.get('/api/public/coaches', async (req, res) => {
    try {
        const coaches = await User.find({ role: 'coach' }, 'fullName _id');
        res.json(coaches);
    } catch (err) {
        res.status(500).json({ message: 'Failed to fetch coaches' });
    }
});

// Assign Coach (Admin only)
app.patch('/api/users/:id/assign-coach', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const { coachId } = req.body;
        
        // Verification: Ensure coach exists and has coach role
        const coach = await User.findOne({ _id: coachId, role: 'coach' });
        if (!coach) return res.status(400).json({ message: 'Selected coach is invalid or does not exist' });

        const user = await User.findByIdAndUpdate(req.params.id, { assignedCoach: coachId }, { new: true })
            .populate('assignedCoach', 'fullName');
        res.json(user);
    } catch (err) {
        console.error('Coach Assignment Error:', err);
        res.status(500).json({ message: 'Coach assignment failed' });
    }
});

// Update user (Admin only)
app.patch('/api/users/:id', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const user = await User.findByIdAndUpdate(req.params.id, req.body, { new: true });
        res.json(user);
    } catch (err) {
        console.error('Update User Error:', err);
        res.status(500).json({ message: 'Update failed' });
    }
});

// ═══════════════════════════════════════════════
// BOOKING ROUTES
// ═══════════════════════════════════════════════

app.get('/api/bookings', authenticateToken, async (req, res) => {
    try {
        let query = {};
        if (req.user.role === 'student') {
            query = { userId: req.user.id };
        } else if (req.user.role === 'coach') {
            const students = await User.find({ assignedCoach: req.user.id }, '_id');
            const studentIds = students.map(s => s._id);
            query = { userId: { $in: [req.user.id, ...studentIds] } };
        } else if (req.user.role === 'physio') {
            query = { sessionType: { $in: ['Cupping', 'Recovery Therapy'] } };
        }
        // Admin sees all
        const bookings = await Booking.find(query).populate('userId', 'fullName').sort({ date: -1 });
        res.json(bookings);
    } catch (err) {
        console.error('Fetch Bookings Error:', err);
        res.status(500).json({ message: 'Failed to fetch bookings' });
    }
});

app.post('/api/bookings', authenticateToken, async (req, res) => {
    try {
        const bookingDate = new Date(req.body.date);
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        if (bookingDate < today) {
            return res.status(400).json({ message: 'Cannot book sessions on past dates' });
        }
        
        const booking = new Booking({ ...req.body, userId: req.user.id, status: 'Confirmed' });
        await booking.save();
        res.status(201).json(booking);
    } catch (err) {
        res.status(500).json({ message: 'Booking failed' });
    }
});

// Get bookings for a specific student (admin use for invoicing)
app.get('/api/bookings/user/:userId', authenticateToken, async (req, res) => {
    if (req.user.role !== 'admin') {
        return res.status(403).json({ message: 'Admin access required' });
    }
    try {
        const bookings = await Booking.find({ userId: req.params.userId })
            .sort({ createdAt: -1 });
        res.json(bookings);
    } catch (err) {
        res.status(500).json({ message: 'Failed to fetch user bookings' });
    }
});

// Update bookings
app.patch('/api/bookings/:id/status', authenticateToken, async (req, res) => {
    if (req.user.role !== 'admin' && req.user.role !== 'physio') {
        return res.status(403).json({ message: 'Not authorized to change status' });
    }
    try {
        const booking = await Booking.findByIdAndUpdate(req.params.id, { status: req.body.status }, { new: true });
        res.json(booking);
    } catch (err) {
        console.error('Update Booking Status Error:', err);
        res.status(500).json({ message: 'Failed to update booking' });
    }
});

// ═══════════════════════════════════════════════
// PERFORMANCE ROUTES
// ═══════════════════════════════════════════════

app.get('/api/performance', authenticateToken, async (req, res) => {
    try {
        let query = {};
        if (req.user.role === 'coach') {
            const students = await User.find({ assignedCoach: req.user.id }, '_id');
            const studentIds = students.map(s => s._id);
            query = { userId: { $in: studentIds } };
        } else if (req.user.role === 'student') {
            query = { userId: req.user.id };
        }
        const stats = await Performance.find(query).populate('userId', 'fullName').sort({ date: -1 });
        res.json(stats);
    } catch (err) {
        console.error('Fetch Performance Error:', err);
        res.status(500).json({ message: 'Failed to fetch performance data' });
    }
});

app.post('/api/performance', authenticateToken, async (req, res) => {
    if (req.user.role !== 'admin' && req.user.role !== 'coach') {
        return res.status(403).json({ message: 'Only coaches and admins can log performance' });
    }
    try {
        const { date } = req.body;
        const perfDate = new Date(date);
        const today = new Date();
        today.setHours(23, 59, 59, 999); // Allow today

        if (perfDate > today) {
            return res.status(400).json({ message: 'Cannot log performance for future dates' });
        }

        const performance = new Performance(req.body);
        await performance.save();
        res.status(201).json(performance);
    } catch (err) {
        console.error('Save Performance Error:', err);
        res.status(500).json({ message: 'Failed to save performance' });
    }
});

// ═══════════════════════════════════════════════
// ANNOUNCEMENT ROUTES
// ═══════════════════════════════════════════════

app.get('/api/announcements', authenticateToken, async (req, res) => {
    try {
        let query = {};
        if (req.user.role === 'student') {
            query = { $or: [{ targetRole: 'all' }, { targetRole: 'student' }] };
        } else if (req.user.role === 'coach') {
            query = { $or: [{ targetRole: 'all' }, { targetRole: 'coach' }] };
        }
        const announcements = await Announcement.find(query).sort({ createdAt: -1 });
        res.json(announcements);
    } catch (err) {
        console.error('Fetch Announcements Error:', err);
        res.status(500).json({ message: 'Failed to fetch announcements' });
    }
});

app.post('/api/announcements', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const announcement = new Announcement({ ...req.body, author: req.user.id });
        await announcement.save();
        res.status(201).json(announcement);
    } catch (err) {
        console.error('Announcement Creation Error:', err);
        res.status(500).json({ message: 'Announcement creation failed' });
    }
});

// ═══════════════════════════════════════════════
// PAYMENT ROUTES (Admin managed)
// ═══════════════════════════════════════════════

app.get('/api/payments', authenticateToken, async (req, res) => {
    try {
        const query = req.user.role === 'admin' ? {} : { userId: req.user.id };
        const payments = await Payment.find(query).populate('userId', 'fullName email').sort({ date: -1 });
        res.json(payments);
    } catch (err) {
        console.error('Fetch Payments Error:', err);
        res.status(500).json({ message: 'Failed to fetch payments' });
    }
});

// Admin generates invoice
app.post('/api/payments', authenticateToken, requireAdmin, async (req, res) => {
    try {
        console.log('Incoming Payment Request:', req.body);
        const { userId, amount, category, dueDate } = req.body;
        
        const due = new Date(dueDate);
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        if (due < today) {
            return res.status(400).json({ message: 'Due date cannot be in the past' });
        }

        const invoiceNumber = 'INV-' + Date.now().toString().slice(-4) + '-' + Math.floor(1000 + Math.random() * 9000);
        const payment = new Payment({ userId, amount, category, dueDate, invoiceNumber, status: 'Pending' });
        await payment.save();
        res.status(201).json(payment);
    } catch (err) {
        console.error('Payment Error Details:', err);
        res.status(500).json({ message: 'Invoice generation failed' });
    }
});

// Student pays invoice
app.patch('/api/payments/:id/pay', authenticateToken, async (req, res) => {
    try {
        const payment = await Payment.findOne({ _id: req.params.id, userId: req.user.id });
        if (!payment) return res.status(404).json({ message: 'Invoice not found' });
        payment.status = 'Completed';
        payment.paymentMethod = req.body.paymentMethod || 'Cash';
        await payment.save();
        res.json({ message: 'Payment successful', payment });
    } catch (err) {
        console.error('Payment Processing Error:', err);
        res.status(500).json({ message: 'Payment failed' });
    }
});

// ═══════════════════════════════════════════════
// ATTENDANCE ROUTES
// ═══════════════════════════════════════════════

app.get('/api/attendance', authenticateToken, async (req, res) => {
    try {
        let query = {};
        if (req.user.role === 'coach') {
            query = { coachId: req.user.id };
        } else if (req.user.role === 'student') {
            query = { userId: req.user.id };
        }
        const attendance = await Attendance.find(query)
            .populate('userId', 'fullName email')
            .populate('coachId', 'fullName')
            .sort({ date: -1 });
        res.json(attendance);
    } catch (err) {
        console.error('Fetch Attendance Error:', err);
        res.status(500).json({ message: 'Failed to fetch attendance' });
    }
});

app.post('/api/attendance', authenticateToken, async (req, res) => {
    if (req.user.role !== 'admin' && req.user.role !== 'coach') {
        return res.status(403).json({ message: 'Only coaches and admins can mark attendance' });
    }
    try {
        const { date } = req.body;
        const attDate = new Date(date);
        const today = new Date();
        today.setHours(23, 59, 59, 999);

        if (attDate > today) {
            return res.status(400).json({ message: 'Cannot mark attendance for future dates' });
        }

        const record = new Attendance({ ...req.body, coachId: req.user.id });
        await record.save();
        res.status(201).json(record);
    } catch (err) {
        console.error('Attendance Tracking Error:', err);
        res.status(500).json({ message: 'Failed to track attendance' });
    }
});

// ═══════════════════════════════════════════════
// DASHBOARD STATS
// ═══════════════════════════════════════════════

app.get('/api/dashboard/stats', authenticateToken, async (req, res) => {
    try {
        const userId = req.user.id;
        const role = req.user.role;
        let stats = {};

        if (role === 'admin') {
            stats.totalStudents = await User.countDocuments({ role: 'student' });
            stats.totalCoaches = await User.countDocuments({ role: 'coach' });
            const totalPayments = await Payment.aggregate([
                { $match: { status: 'Completed' } },
                { $group: { _id: null, total: { $sum: '$amount' } } }
            ]);
            stats.totalRevenue = totalPayments.length > 0 ? totalPayments[0].total : 0;
            stats.pendingPayments = await Payment.countDocuments({ status: 'Pending' });
            stats.activeBookings = await Booking.countDocuments({ status: { $ne: 'Cancelled' } });
            stats.announcements = await Announcement.countDocuments();
        } else if (role === 'coach') {
            stats.myStudents = await User.countDocuments({ assignedCoach: userId });
            stats.attendanceRecords = await Attendance.countDocuments({ coachId: userId });
            const coachStudents = await User.find({ assignedCoach: userId }, '_id');
            const studentIds = coachStudents.map(s => s._id);
            stats.performanceReviews = await Performance.countDocuments({ userId: { $in: studentIds } });
            stats.upcomingSessions = await Booking.countDocuments({ 
                userId: { $in: studentIds },
                status: 'Confirmed', 
                date: { $gte: new Date() } 
            });
        } else if (role === 'physio') {
            stats.myBookings = await Booking.countDocuments({ sessionType: { $in: ['Cupping', 'Recovery Therapy'] } });
            stats.upcomingSessions = await Booking.countDocuments({ 
                sessionType: { $in: ['Cupping', 'Recovery Therapy'] },
                status: 'Confirmed',
                date: { $gte: new Date() } 
            });
            stats.completedSessions = await Booking.countDocuments({ 
                sessionType: { $in: ['Cupping', 'Recovery Therapy'] },
                status: 'Completed' 
            });
        } else {
            stats.myBookings = await Booking.countDocuments({ userId });
            stats.myAttendance = await Attendance.countDocuments({ userId, status: 'Present' });
            stats.unpaidFees = await Payment.countDocuments({ userId, status: { $in: ['Pending', 'Overdue'] } });
            stats.myPerformances = await Performance.countDocuments({ userId });
        }
        res.json(stats);
    } catch (err) {
        console.error('Dashboard Stats Error:', err);
        res.status(500).json({ message: 'Failed to load statistics' });
    }
});

// ═══════════════════════════════════════════════
// STUDENT SCHEDULE (upcoming sessions + bookings)
// ═══════════════════════════════════════════════

app.get('/api/schedule', authenticateToken, async (req, res) => {
    try {
        const userId = req.user.id;
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const bookings = await Booking.find({ 
            userId, 
            date: { $gte: today },
            status: { $ne: 'Cancelled' }
        }).sort({ date: 1 }).limit(10);

        // Get pending payments for reminders
        const pendingPayments = await Payment.find({ 
            userId, 
            status: 'Pending' 
        }).sort({ dueDate: 1 });

        res.json({ bookings, pendingPayments });
    } catch (err) {
        console.error('Load Schedule Error:', err);
        res.status(500).json({ message: 'Failed to load schedule' });
    }
});

// ═══════════════════════════════════════════════
// FEEDBACK ROUTES
// ═══════════════════════════════════════════════

// User submits feedback
app.post('/api/feedback', authenticateToken, async (req, res) => {
    try {
        const feedback = new Feedback({
            ...req.body,
            userId: req.user.id
        });
        await feedback.save();
        res.status(201).json(feedback);
    } catch (err) {
        console.error('Feedback Submission Error:', err);
        res.status(500).json({ message: 'Failed to submit feedback' });
    }
});

// User gets their own feedback history
app.get('/api/feedback/my', authenticateToken, async (req, res) => {
    try {
        const history = await Feedback.find({ userId: req.user.id }).sort({ createdAt: -1 });
        res.json(history);
    } catch (err) {
        console.error('Fetch feedback History Error:', err);
        res.status(500).json({ message: 'Failed to fetch your feedback' });
    }
});

// Admin gets all feedback
app.get('/api/feedback', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const allFeedback = await Feedback.find().populate('userId', 'fullName email').sort({ createdAt: -1 });
        res.json(allFeedback);
    } catch (err) {
        console.error('Fetch All Feedback Error:', err);
        res.status(500).json({ message: 'Failed to fetch all feedback' });
    }
});

// Admin resolves feedback
app.patch('/api/feedback/:id/resolve', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const feedback = await Feedback.findByIdAndUpdate(req.params.id, { status: 'Resolved' }, { new: true });
        res.json(feedback);
    } catch (err) {
        console.error('Update Feedback Status Error:', err);
        res.status(500).json({ message: 'Failed to update feedback status' });
    }
});

// Catch-all
app.use('/api', (req, res) => res.status(404).json({ message: 'API Route Not Found' }));
app.use((req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => console.log(`🚀 Server running on http://localhost:${PORT}`));
