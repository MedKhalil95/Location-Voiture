// rent.js - Simplified version for the new rent page
document.addEventListener('DOMContentLoaded', function() {
    const rentalForm = document.getElementById('rentalForm');
    const rentMessage = document.getElementById('rentMessage');
    
    // Form submission handler
    rentalForm.addEventListener('submit', async function(e) {
        e.preventDefault();
        
        const submitBtn = document.getElementById('submitBtn');
        const originalText = submitBtn.innerHTML;
        
        // Collect all data
        const rentalData = {
            car_id: document.getElementById('carId').value,
            start_date: document.getElementById('startDate').value,
            end_date: document.getElementById('endDate').value,
            pickup_location: document.getElementById('pickupLocation').value,
            total_price: parseFloat(document.getElementById('totalPrice').value),
            customer_name: document.getElementById('customer_name').value,
            customer_phone: document.getElementById('customer_phone').value,
            customer_address: document.getElementById('customer_address').value
        };
        
        // Validate phone number
        const phonePattern = /^\d{8}$/;
        if (!phonePattern.test(rentalData.customer_phone)) {
            showMessage('Phone number must be exactly 8 digits', 'error');
            return;
        }
        
        // Validate all required fields
        const requiredFields = ['customer_name', 'customer_phone', 'customer_address'];
        const missingFields = requiredFields.filter(field => !rentalData[field]);
        
        if (missingFields.length > 0) {
            showMessage('Please fill in all required fields', 'error');
            return;
        }
        
        try {
            submitBtn.disabled = true;
            submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Processing...';
            
            const response = await fetch('/api/rent', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(rentalData)
            });
            
            const result = await response.json();
            
            if (result.success) {
                showMessage(result.message, 'success');
                
                // Show tracking information
                if (result.tracking_code) {
                    showMessage(`Your rental request has been submitted! Tracking Code: ${result.tracking_code}`, 'success');
                }
                
                // Clear form
                rentalForm.reset();
                
                // Redirect to home page after 5 seconds
                setTimeout(() => {
                    window.location.href = '/';
                }, 5000);
            } else {
                showMessage(result.error, 'error');
                submitBtn.disabled = false;
                submitBtn.innerHTML = originalText;
            }
        } catch (error) {
            showMessage('Network error. Please try again.', 'error');
            submitBtn.disabled = false;
            submitBtn.innerHTML = originalText;
        }
    });
    
    function showMessage(message, type) {
        const icon = type === 'success' ? 'check-circle' :
                    type === 'error' ? 'exclamation-circle' : 'info-circle';

        rentMessage.innerHTML = `
            <div class="alert alert-${type}">
                <i class="fas fa-${icon}"></i>
                <span>${message}</span>
            </div>
        `;
        rentMessage.style.display = 'block';
        
        // Auto-hide success messages after 5 seconds
        if (type === 'success') {
            setTimeout(() => {
                rentMessage.style.display = 'none';
            }, 5000);
        }
    }
    
    // Auto-focus on first input
    const firstInput = document.querySelector('input[type="text"]');
    if (firstInput) {
        firstInput.focus();
    }
});