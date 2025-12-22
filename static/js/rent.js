// rent.js
document.addEventListener('DOMContentLoaded', function() {
    const rentalForm = document.getElementById('rentalForm');
    const rentMessage = document.getElementById('rentMessage');
    const startDateInput = document.getElementById('start_date');
    const endDateInput = document.getElementById('end_date');
    const dailyRate = parseFloat(document.querySelector('.price-value').textContent.replace('tnd', ''));
    
    // Check for prefilled dates from query parameters or default
    const urlParams = new URLSearchParams(window.location.search);
    const prefilledStartDate = urlParams.get('start_date');
    const prefilledEndDate = urlParams.get('end_date');
    
    // Set min date to today
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    
    const minDate = tomorrow.toISOString().split('T')[0];
    if (startDateInput) startDateInput.min = minDate;
    if (endDateInput) endDateInput.min = minDate;
    
    // Set default dates if not prefilled
    if (prefilledStartDate && prefilledEndDate) {
        // Use prefilled dates from search
        startDateInput.value = prefilledStartDate;
        endDateInput.value = prefilledEndDate;
    } else {
        // Default: tomorrow to day after tomorrow
        const dayAfterTomorrow = new Date(today);
        dayAfterTomorrow.setDate(dayAfterTomorrow.getDate() + 2);
        
        startDateInput.value = tomorrow.toISOString().split('T')[0];
        endDateInput.value = dayAfterTomorrow.toISOString().split('T')[0];
    }
    
    // Date change handlers
    if (startDateInput && endDateInput) {
        startDateInput.addEventListener('change', function() {
            endDateInput.min = this.value;
            if (endDateInput.value && new Date(endDateInput.value) < new Date(this.value)) {
                endDateInput.value = this.value;
            }
            updatePriceDisplay();
        });
        
        endDateInput.addEventListener('change', updatePriceDisplay);
    }
    
    // Initial price calculation
    updatePriceDisplay();
    
    // Update price display
    function updatePriceDisplay() {
        const startDate = startDateInput?.value;
        const endDate = endDateInput?.value;
        
        if (startDate && endDate && dailyRate) {
            const start = new Date(startDate);
            const end = new Date(endDate);
            
            if (start > end) {
                document.getElementById('daysCount').textContent = '0';
                document.getElementById('totalPrice').textContent = 'tnd0.00';
                return;
            }
            
            const days = Math.ceil((end - start) / (1000 * 60 * 60 * 24)) + 1;
            const totalPrice = days * dailyRate;
            
            document.getElementById('daysCount').textContent = days;
            document.getElementById('totalPrice').textContent = `tnd${totalPrice.toFixed(2)}`;
        }
    }
    
    // Form submission
    rentalForm.addEventListener('submit', async function(e) {
        e.preventDefault();
        
        const submitBtn = this.querySelector('button[type="submit"]');
        const originalText = submitBtn.innerHTML;
        
        // Get form data
        const formData = {
            car_id: document.getElementById('carId').value,
            start_date: document.getElementById('start_date').value,
            end_date: document.getElementById('end_date').value,
            pickup_location: document.getElementById('pickup_location').value,
            customer_name: document.getElementById('customer_name').value,
            customer_phone: document.getElementById('customer_phone').value,
            customer_address: document.getElementById('customer_address').value
        };
        
        // Validate dates
        const startDate = new Date(formData.start_date);
        const endDate = new Date(formData.end_date);
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        
        if (startDate < today) {
            showMessage('Start date cannot be in the past', 'error');
            return;
        }
        
        if (startDate > endDate) {
            showMessage('End date must be after start date', 'error');
            return;
        }
        
        // Validate phone number
        const phonePattern = /^\d{8}$/;
        if (!phonePattern.test(formData.customer_phone)) {
            showMessage('Phone number must be exactly 8 digits', 'error');
            return;
        }
        
        try {
            submitBtn.disabled = true;
            submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Processing...';
            
            const response = await fetch('/api/rent', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData)
            });
            
            const result = await response.json();
            
            if (result.success) {
                showMessage(result.message, 'success');
                rentalForm.reset();
                
                // Redirect to home page after 3 seconds
                setTimeout(() => {
                    window.location.href = '/';
                }, 3000);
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
});
