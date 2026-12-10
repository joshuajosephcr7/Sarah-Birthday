// Global Error Handler for CricketRack Frontend
(function() {
    // 1. Handle unhandled promise rejections (e.g. failed fetch)
    window.onunhandledrejection = function(event) {
        console.error('Unhandled Promise Rejection:', event.reason);
        
        // If it's a fetch error (likely server down)
        if (event.reason && (event.reason.message === 'Failed to fetch' || event.reason.name === 'TypeError')) {
            showGlobalError('Unable to connect to the server. Please ensure the backend is running on port 5000.');
        }
    };

    // 2. Helper to show a non-intrusive but clear error message
    function showGlobalError(message) {
        let errorDiv = document.getElementById('global-error-toast');
        if (!errorDiv) {
            errorDiv = document.createElement('div');
            errorDiv.id = 'global-error-toast';
            errorDiv.style.cssText = `
                position: fixed;
                bottom: 20px;
                right: 20px;
                background: #ef4444;
                color: white;
                padding: 1rem 1.5rem;
                border-radius: 12px;
                box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1);
                z-index: 9999;
                font-family: 'Outfit', sans-serif;
                font-size: 0.88rem;
                font-weight: 500;
                display: flex;
                align-items: center;
                gap: 0.75rem;
                animation: slideIn 0.3s ease-out;
            `;
            document.body.appendChild(errorDiv);
            
            // Add animation
            const style = document.createElement('style');
            style.textContent = `
                @keyframes slideIn {
                    from { transform: translateY(100px); opacity: 0; }
                    to { transform: translateY(0); opacity: 1; }
                }
            `;
            document.head.appendChild(style);
        }
        
        errorDiv.innerHTML = `<i class="fas fa-circle-exclamation"></i> <span>${message}</span>`;
        
        // Auto-hide after 10 seconds
        setTimeout(() => {
            if (errorDiv.parentNode) {
                errorDiv.style.opacity = '0';
                errorDiv.style.transform = 'translateY(20px)';
                errorDiv.style.transition = 'all 0.5s ease';
                setTimeout(() => errorDiv.remove(), 500);
            }
        }, 10000);
    }
})();
