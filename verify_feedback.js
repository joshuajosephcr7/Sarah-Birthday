const API_BASE = 'http://127.0.0.1:5000';

async function verifyFeedbackFlow() {
    try {
        console.log('--- Phase 1: User Submission ---');
        // Admin login for setup
        const adminLogin = await fetch(`${API_BASE}/api/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: 'admin@cricketrack.com', password: 'admin123' })
        });
        const { token: adminToken } = await adminLogin.json();

        // Student login
        const studentLogin = await fetch(`${API_BASE}/api/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: 'student@cricketrack.com', password: 'student123' })
        });
        const { token: studentToken } = await studentLogin.json();

        // 1. Submit feedback
        const subRes = await fetch(`${API_BASE}/api/feedback`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${studentToken}` },
            body: JSON.stringify({
                category: 'Facility',
                subject: 'Broken Net',
                message: 'Net number 3 is torn.'
            })
        });
        const feedback = await subRes.json();
        console.log('Feedback submitted:', feedback.subject, 'Status:', feedback.status);

        // 2. Check history
        const histRes = await fetch(`${API_BASE}/api/feedback/my`, {
            headers: { 'Authorization': `Bearer ${studentToken}` }
        });
        const history = await histRes.json();
        console.log('User history count:', history.length);

        console.log('\n--- Phase 2: Admin Resolution ---');
        // 3. Admin view all
        const allRes = await fetch(`${API_BASE}/api/feedback`, {
            headers: { 'Authorization': `Bearer ${adminToken}` }
        });
        const all = await allRes.json();
        const myItem = all.find(f => f._id === feedback._id);
        console.log('Admin saw feedback:', !!myItem);

        // 4. Admin resolve
        const resolveRes = await fetch(`${API_BASE}/api/feedback/${feedback._id}/resolve`, {
            method: 'PATCH',
            headers: { 'Authorization': `Bearer ${adminToken}` }
        });
        const resolved = await resolveRes.json();
        console.log('Resolved status:', resolved.status);

        // 5. Final check for user
        const finalRes = await fetch(`${API_BASE}/api/feedback/my`, {
            headers: { 'Authorization': `Bearer ${studentToken}` }
        });
        const finalHistory = await finalRes.json();
        const finalItem = finalHistory.find(f => f._id === feedback._id);
        console.log('Final status for user:', finalItem.status);

        if (finalItem.status === 'Resolved') {
            console.log('\n✅ VERIFICATION SUCCESSFUL');
        } else {
            console.log('\n❌ VERIFICATION FAILED');
        }

    } catch (err) {
        console.error('Verification Error:', err.message);
    }
}

verifyFeedbackFlow();
