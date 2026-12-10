const mongoose = require('mongoose');
const dotenv = require('dotenv');
const User = require('./models/User');
const Booking = require('./models/Booking');
const Performance = require('./models/Performance');
const Announcement = require('./models/Announcement');
const Payment = require('./models/Payment');
const Attendance = require('./models/Attendance');

dotenv.config();

async function seed() {
    try {
        await mongoose.connect(process.env.MONGODB_URI);
        console.log('✅ Connected to MongoDB');

        // Clear ALL existing data
        await User.deleteMany({});
        await Booking.deleteMany({});
        await Performance.deleteMany({});
        await Announcement.deleteMany({});
        await Payment.deleteMany({});
        await Attendance.deleteMany({});
        console.log('🗑️  Cleared all existing data');

        // Create Admin
        const admin = new User({
            fullName: 'joe',
            email: 'admin@cricketrack.com',
            password: 'admin123',
            role: 'admin',
            contactNumber: '+91 98000 10001'
        });
        await admin.save();
        console.log('👑 Admin created: admin@cricketrack.com / admin123');

        // Create Coach
        const coach = new User({
            fullName: 'Anil Sharma',
            email: 'coach@cricketrack.com',
            password: 'coach123',
            role: 'coach',
            contactNumber: '+91 98000 20002',
            playerRole: 'Coach'
        });
        await coach.save();
        console.log('🏏 Coach created: coach@cricketrack.com / coach123');

        // Create Student
        const student = new User({
            fullName: 'Arjun ',
            email: 'student@cricketrack.com',
            password: 'student123',
            role: 'student',
            contactNumber: '+91 98000 30003',
            playerRole: 'Batsman',
            experienceLevel: 'Intermediate',
            dob: new Date('2005-06-15'),
            assignedCoach: coach._id
        });
        await student.save();
        console.log('🎓 Student created: student@cricketrack.com / student123');

        console.log('\n═══════════════════════════════════════');
        console.log('  ✅ SEED COMPLETE — Login Credentials');
        console.log('═══════════════════════════════════════');
        console.log('  Admin:   admin@cricketrack.com   / admin123');
        console.log('  Coach:   coach@cricketrack.com   / coach123');
        console.log('  Student: student@cricketrack.com / student123');
        console.log('═══════════════════════════════════════\n');

        await mongoose.disconnect();
        process.exit(0);
    } catch (err) {
        console.error('❌ Seed failed:', err.message);
        process.exit(1);
    }
}

seed();
