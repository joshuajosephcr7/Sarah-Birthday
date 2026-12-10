const API_BASE = 'http://127.0.0.1:5000';

async function test() {
    try {
        console.log('Logging in...');
        const loginRes = await fetch(`${API_BASE}/api/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                email: 'admin@cricketrack.com',
                password: 'admin123'
            })
        });
        const loginData = await loginRes.json();
        const token = loginData.token;
        console.log('Logged in, token received.');

        const usersRes = await fetch(`${API_BASE}/api/users`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const users = await usersRes.json();
        const student = users.find(u => u.role === 'student');
        if (!student) return console.error('No students found to test with.');

        console.log(`Testing with student: ${student.fullName} (${student._id})`);

        const paymentRes = await fetch(`${API_BASE}/api/payments`, {
            method: 'POST',
            headers: { 
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}` 
            },
            body: JSON.stringify({
                userId: student._id,
                amount: 5000,
                category: 'Cupping',
                dueDate: new Date().toISOString()
            })
        });

        const paymentData = await paymentRes.json();
        console.log('Payment Status:', paymentRes.status);
        console.log('Payment Data:', JSON.stringify(paymentData, null, 2));
    } catch (err) {
        console.error('Error:', err.message);
    }
}

test();
