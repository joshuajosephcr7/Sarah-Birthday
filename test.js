
        window.addEventListener('error', function(e) { alert('JS Error: ' + e.message + ' at line ' + e.lineno); });
        window.addEventListener('unhandledrejection', function(e) { alert('Promise Rejection: ' + (e.reason && e.reason.message ? e.reason.message : e.reason)); });

        const API_BASE = window.location.port === '5000' ? '' : 'http://localhost:5000';

        const user = JSON.parse(localStorage.getItem('user'));
        const token = localStorage.getItem('token');
        if (!user || user.role !== 'admin') window.location.href = 'login.html';

        // Session type mapping: booking sessionType -> display name for invoice
        const sessionDisplayMap = {
            'Net Session': 'Net Session (Batting/Bowling)',
            'Bowling Machine': 'Bowling Machine Session',
            'Stadium Match': 'Stadium Match (Full Pitch)',
            'Fielding Drill': 'Fielding Drills',
            'Cupping': 'Cupping (Physio)',
            'Recovery Therapy': 'Recovery Therapy (Physio)'
        };

        async function loadPayments() {
            try {
                const res = await fetch(`${API_BASE}/api/payments`, { headers: { 'Authorization': `Bearer ${token}` } });
                const data = await res.json();
                const table = document.getElementById('paymentTable');
                if (data.length === 0) {
                    table.innerHTML = '<tr><td colspan="8" style="text-align:center;color:var(--text-dim);padding:2rem;">No invoices yet.</td></tr>';
                    return;
                }
                table.innerHTML = data.map((p, i) => `<tr>
                    <td style="font-weight: 600;">${p.invoiceNumber}</td>
                    <td style="color: white; font-weight: 600;">${p.userId?.fullName || 'N/A'}</td>
                    <td style="color: white; font-weight: 700;">₹${p.amount.toLocaleString()}</td>
                    <td>${p.category}</td>
                    <td>${p.paymentMethod 
                        ? '<span class="badge badge-info">' + p.paymentMethod + '</span>' 
                        : '<span style="color:var(--text-dim);">—</span>'}</td>
                    <td>${new Date(p.date || p.createdAt).toLocaleDateString()}</td>
                    <td><span class="badge ${p.status === 'Completed' ? 'badge-success' : 'badge-warning'}">${p.status}</span></td>
                    <td>${p.status === 'Completed' 
                        ? '<button class="btn btn-outline receipt-btn" data-idx="' + i + '" style="padding:0.3rem 0.8rem;font-size:0.72rem;"><i class="fas fa-file-invoice"></i> Receipt</button>'
                        : '<span style="color:var(--text-dim);font-size:0.78rem;">Awaiting</span>'}</td>
                </tr>`).join('');
                
                // Attach receipt click handlers
                document.querySelectorAll('.receipt-btn').forEach(btn => {
                    const p = data[btn.dataset.idx];
                    btn.addEventListener('click', () => {
                        generateReceipt(p.invoiceNumber, p.userId?.fullName || 'N/A', p.amount, p.category, p.paymentMethod || 'N/A', new Date(p.date || p.createdAt).toLocaleDateString());
                    });
                });
            } catch (err) { console.error(err); }
        }

        function generateReceipt(invNo, studentName, amount, category, method, date) {
            const receiptHTML = `
                <html><head><title>Receipt - ${invNo}</title>
                <style>
                    body { font-family: 'Segoe UI', sans-serif; max-width: 600px; margin: 40px auto; padding: 40px; color: #1a1a2e; }
                    .header { text-align: center; border-bottom: 3px solid #3b82f6; padding-bottom: 20px; margin-bottom: 30px; }
                    .header h1 { color: #3b82f6; font-size: 28px; margin: 0; }
                    .header p { color: #666; margin: 5px 0 0; }
                    .receipt-info { display: flex; justify-content: space-between; margin-bottom: 30px; }
                    .receipt-info div { font-size: 14px; }
                    .receipt-info strong { display: block; font-size: 13px; color: #666; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 4px; }
                    table { width: 100%; border-collapse: collapse; margin: 20px 0; }
                    th { background: #3b82f6; color: white; padding: 12px; text-align: left; font-size: 13px; text-transform: uppercase; letter-spacing: 1px; }
                    td { padding: 12px; border-bottom: 1px solid #eee; font-size: 14px; }
                    .total { text-align: right; font-size: 22px; font-weight: 800; color: #10b981; margin: 20px 0; }
                    .footer { text-align: center; color: #999; font-size: 12px; margin-top: 40px; border-top: 1px solid #eee; padding-top: 20px; }
                    .stamp { display: inline-block; border: 3px solid #10b981; color: #10b981; padding: 8px 20px; border-radius: 8px; font-weight: 800; font-size: 16px; transform: rotate(-5deg); margin: 20px 0; }
                    @media print { body { margin: 0; } }
                </style></head><body>
                    <div class="header">
                        <h1>🏏 CricketRack Academy</h1>
                        <p>Official Payment Receipt</p>
                    </div>
                    <div class="receipt-info">
                        <div><strong>Invoice No</strong>${invNo}</div>
                        <div><strong>Date</strong>${date}</div>
                        <div><strong>Student</strong>${studentName}</div>
                    </div>
                    <table>
                        <thead><tr><th>Description</th><th>Payment Method</th><th>Amount</th></tr></thead>
                        <tbody><tr><td>${category}</td><td>${method}</td><td style="font-weight:700;">₹${Number(amount).toLocaleString()}</td></tr></tbody>
                    </table>
                    <div class="total">Total Paid: ₹${Number(amount).toLocaleString()}</div>
                    <div style="text-align:center;"><div class="stamp">✓ PAID</div></div>
                    <div class="footer">
                        <p>This is a computer-generated receipt. No signature required.</p>
                        <p>CricketRack Academy | contact@cricketrack.com</p>
                    </div>
                    