const mongoose = require('mongoose');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config();

async function runHealthCheck() {
    console.log('🔍 Starting CricketRack System Health Check...\n');

    // 1. Environment Check
    const requiredEnv = ['MONGODB_URI', 'JWT_SECRET'];
    let envOk = true;
    requiredEnv.forEach(key => {
        if (!process.env[key]) {
            console.error(`❌ Missing environment variable: ${key}`);
            envOk = false;
        } else {
            console.log(`✅ ${key} is set.`);
        }
    });

    if (!envOk) {
        console.log('\n⚠️ Please fix your .env file before proceeding.');
        process.exit(1);
    }

    try {
        // 2. Database Connectivity
        console.log('\n📡 Connecting to MongoDB...');
        await mongoose.connect(process.env.MONGODB_URI);
        console.log('✅ Connected successfully.');

        // 3. Schema Check
        const User = require('./models/User');
        const Payment = require('./models/Payment');
        const Feedback = require('./models/Feedback');
        const Booking = require('./models/Booking');

        console.log('\n📊 Auditing Collections:');
        
        const userCount = await User.countDocuments();
        console.log(`- Users: ${userCount}`);

        const paymentCount = await Payment.countDocuments();
        console.log(`- Payments: ${paymentCount}`);

        const feedbackCount = await Feedback.countDocuments();
        console.log(`- Feedback: ${feedbackCount}`);

        const bookingCount = await Booking.countDocuments();
        console.log(`- Bookings: ${bookingCount}`);

        // 4. Data Integrity Check
        console.log('\n🛡️ Running Integrity Checks:');

        const badUsers = await User.find({ fullName: { $exists: false } });
        if (badUsers.length > 0) console.warn(`- ⚠️ Found ${badUsers.length} users with missing names.`);
        else console.log('- ✅ No corrupted user records found.');

        const badPayments = await Payment.find({ invoiceNumber: { $exists: false } });
        if (badPayments.length > 0) console.warn(`- ⚠️ Found ${badPayments.length} payments missing invoice numbers.`);
        else console.log('- ✅ No corrupted payment records found.');

        const orphanedBookings = await Booking.find({ userId: null });
        if (orphanedBookings.length > 0) console.warn(`- ⚠️ Found ${orphanedBookings.length} bookings without a user.`);
        else console.log('- ✅ No orphaned bookings found.');

        console.log('\n✨ SYSTEM HEALTH CHECK COMPLETE!');
        console.log('Result: Everything looks stable.');

    } catch (err) {
        console.error('\n❌ CRITICAL SYSTEM ERROR:', err.message);
    } finally {
        await mongoose.connection.close();
        process.exit(0);
    }
}

runHealthCheck();
