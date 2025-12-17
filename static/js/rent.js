// static/js/rent.js - Complete updated version
let rentalManager;

function handleImageError(img) {
    console.warn('Image failed to load:', img.src);
    img.onerror = null;
    img.src = '/static/images/default-car.jpg';
}

// Price calculation function
function calculatePrice() {
    const startDate = document.getElementById('start_date')?.value;
    const endDate = document.getElementById('end_date')?.value;
    const dailyRate = parseFloat(document.querySelector('.price-value')?.textContent?.replace('tnd', '') || 0);
    
    if (startDate && endDate && dailyRate) {
        const start = new Date(startDate);
        const end = new Date(endDate);
        const days = Math.max(1, Math.ceil((end - start) / (1000 * 3600 * 24)) + 1);
        const totalPrice = days * dailyRate;
        
        const totalPriceElement = document.getElementById('totalPrice');
        const daysCountElement = document.getElementById('daysCount');
        
        if (totalPriceElement) {
            totalPriceElement.textContent = `tnd${totalPrice.toFixed(2)}`;
        }
        
        if (daysCountElement) {
            daysCountElement.textContent = `${days} day${days !== 1 ? 's' : ''}`;
        }
    }
}

// Phone input formatting
function setupPhoneInputFormatting() {
    const phoneInput = document.getElementById('customer_phone');
    const phoneHint = document.querySelector('.form-text[for="customer_phone"]');
    
    if (!phoneInput) return;
    
    phoneInput.addEventListener('input', function(e) {
        // Remove all non-digit characters
        let value = this.value.replace(/\D/g, '');
        
        // Limit to 8 digits
        if (value.length > 8) {
            value = value.substring(0, 8);
        }
        
        this.value = value;
        
        // Update hint text
        if (phoneHint) {
            const remaining = 8 - value.length;
            if (remaining > 0) {
                phoneHint.textContent = `${remaining} digit(s) remaining`;
                phoneHint.className = 'form-text text-warning';
            } else if (remaining === 0) {
                phoneHint.textContent = '✓ Phone number is valid (8 digits)';
                phoneHint.className = 'form-text text-success';
            } else {
                phoneHint.textContent = 'Enter exactly 8 digits (e.g., 12345678)';
                phoneHint.className = 'form-text';
            }
        }
        
        // Add visual feedback
        if (value.length === 8) {
            this.classList.add('is-valid');
            this.classList.remove('is-invalid');
        } else if (value.length > 0) {
            this.classList.add('is-invalid');
            this.classList.remove('is-valid');
        } else {
            this.classList.remove('is-valid', 'is-invalid');
        }
    });
    
    // Validate on blur
    phoneInput.addEventListener('blur', function() {
        if (this.value.length === 8) {
            this.classList.add('is-valid');
            this.classList.remove('is-invalid');
        } else if (this.value.length > 0) {
            this.classList.add('is-invalid');
            this.classList.remove('is-valid');
        }
    });
}

// Check car availability for selected dates
async function checkCarAvailability(startDate, endDate) {
    const carId = window.carId;
    if (!carId || !startDate || !endDate) return {available: true, conflicts: []};
    
    try {
        const response = await fetch(`/api/cars/${carId}/availability?start_date=${startDate}&end_date=${endDate}`);
        if (response.ok) {
            return await response.json();
        }
        return {available: true, conflicts: []};
    } catch (error) {
        console.error('Error checking availability:', error);
        return {available: true, conflicts: []};
    }
}

// Initialize rental page
document.addEventListener('DOMContentLoaded', function() {
    // Set today's date in YYYY-MM-DD format
    const today = new Date().toISOString().split('T')[0];
    const startDateInput = document.getElementById('start_date');
    const endDateInput = document.getElementById('end_date');
    
    if (startDateInput && endDateInput) {
        startDateInput.min = today;
        endDateInput.min = today;
        
        startDateInput.addEventListener('change', function() {
            endDateInput.min = this.value;
            if (endDateInput.value && endDateInput.value < this.value) {
                endDateInput.value = this.value;
            }
            calculatePrice();
        });
        
        endDateInput.addEventListener('change', calculatePrice);
    }
    
    // Setup phone input formatting
    setupPhoneInputFormatting();
    
    // Initialize rental manager
    rentalManager = {
        rentalId: window.rentalId || null,
        
        init: function() {
            if (this.rentalId) {
                this.showRentalStatus(this.rentalId);
            }
            this.loadRentalHistory();
            this.setupFormSubmission();
            
            // Initial price calculation
            calculatePrice();
        },
        
        async showRentalStatus(rentalId) {
            try {
                // Show status section, hide form
                const statusSection = document.getElementById('rentalStatusSection');
                const rentalForm = document.getElementById('rentalForm');
                
                if (statusSection) statusSection.style.display = 'block';
                if (rentalForm) rentalForm.style.display = 'none';
                
                // Load rental details
                const response = await fetch(`/api/rental/${rentalId}`);
                if (!response.ok) throw new Error('Failed to load rental details');
                
                const rental = await response.json();
                this.updateRentalStatusUI(rental);
                
            } catch (error) {
                console.error('Error loading rental status:', error);
                this.showMessage('rentMessage', 'Failed to load rental status. Please try again.', 'error');
            }
        },
        
        updateRentalStatusUI: function(rental) {
            const statusCard = document.getElementById('rentalStatusCard');
            if (!statusCard) return;

            const statusClass = `status-${rental.status}`;
            const today = new Date();
            const startDate = new Date(rental.start_date);
            const endDate = new Date(rental.end_date);
            
            // Determine rental status text
            let statusText = rental.status.toUpperCase();
            if (rental.status === 'approved') {
                if (today < startDate) {
                    statusText = 'APPROVED (Future Rental)';
                } else if (today > endDate) {
                    statusText = 'APPROVED (Completed)';
                } else {
                    statusText = 'APPROVED (Active)';
                }
            }
            
            statusCard.innerHTML = `
                <div class="status-header ${statusClass}">
                    <h4><i class="fas fa-receipt"></i> Rental Request #${rental.id}</h4>
                    <span class="status-badge ${statusClass}">${statusText}</span>
                </div>
                <div class="status-body">
                    <div class="status-item">
                        <i class="fas fa-car"></i>
                        <div>
                            <strong>Car:</strong>
                            <span>${rental.car}</span>
                        </div>
                    </div>
                    <div class="status-item">
                        <i class="fas fa-calendar-alt"></i>
                        <div>
                            <strong>Rental Period:</strong>
                            <span>${rental.start_date} to ${rental.end_date} (${rental.days} days)</span>
                            ${today < startDate ? '<br><small class="text-info">⏳ Future rental - car is still available until ' + rental.start_date + '</small>' : ''}
                            ${today > endDate ? '<br><small class="text-success">✅ Rental completed</small>' : ''}
                            ${today >= startDate && today <= endDate ? '<br><small class="text-warning">🚗 Currently active rental</small>' : ''}
                        </div>
                    </div>
                    <div class="status-item">
                        <i class="fas fa-dollar-sign"></i>
                        <div>
                            <strong>Total Amount:</strong>
                            <span>tnd${rental.total_price}</span>
                        </div>
                    </div>
                    <div class="status-item">
                        <i class="fas fa-phone"></i>
                        <div>
                            <strong>Phone Number:</strong>
                            <span>${rental.customer_phone}</span>
                        </div>
                    </div>
                    <div class="status-item">
                        <i class="fas fa-map-marker-alt"></i>
                        <div>
                            <strong>Pickup Location:</strong>
                            <span>${rental.pickup_location}</span>
                        </div>
                    </div>
                    ${rental.admin_notes ? `
                        <div class="admin-notes">
                            <h5><i class="fas fa-comment-alt"></i> Admin Message</h5>
                            <p>${rental.admin_notes}</p>
                        </div>
                    ` : ''}
                </div>
                <div class="status-footer">
                    <button onclick="window.location.href='/'" class="btn btn-secondary">
                        <i class="fas fa-home"></i> Back to Home
                    </button>
                    ${(rental.status === 'pending' || rental.status === 'approved') ? `
                        <button onclick="rentalManager.cancelRental()" class="btn btn-danger">
                            <i class="fas fa-times"></i> Cancel Rental
                        </button>
                    ` : ''}
                    ${rental.status === 'pending' ? `
                        <button onclick="rentalManager.refreshStatus()" class="btn btn-info">
                            <i class="fas fa-sync-alt"></i> Refresh Status
                        </button>
                    ` : ''}
                    <button onclick="window.location.href='/rent/${rental.car_id}'" class="btn btn-primary">
                        <i class="fas fa-plus"></i> Rent Another Car
                    </button>
                </div>
            `;
        },
        
        async loadRentalHistory() {
            try {
                const response = await fetch('/api/user/rentals');
                if (!response.ok) {
                    if (response.status === 401) {
                        // Not logged in - redirect to login
                        window.location.href = '/login?next=' + encodeURIComponent(window.location.pathname);
                        return;
                    }
                    throw new Error('Failed to load rental history');
                }
                
                const rentals = await response.json();
                this.displayRentalHistory(rentals);
            } catch (error) {
                console.error('Error loading rental history:', error);
                this.displayRentalHistory([]);
            }
        },
        
        displayRentalHistory: function(rentals) {
            const container = document.getElementById('myRentalsList');
            if (!container) return;

            if (!rentals || rentals.length === 0) {
                container.innerHTML = '<p class="text-center p-20">No rental history found.</p>';
                return;
            }

            container.innerHTML = rentals.map(rental => {
                const today = new Date();
                const startDate = new Date(rental.start_date);
                const endDate = new Date(rental.end_date);
                
                let statusBadge = rental.status.toUpperCase();
                if (rental.status === 'approved') {
                    if (today < startDate) {
                        statusBadge = 'APPROVED (Future)';
                    } else if (today > endDate) {
                        statusBadge = 'APPROVED (Completed)';
                    } else {
                        statusBadge = 'APPROVED (Active)';
                    }
                }
                
                return `
                <div class="rental-history-item" onclick="rentalManager.viewRental(${rental.id})">
                    <div class="rental-history-header">
                        <span class="rental-id">#${rental.id}</span>
                        <span class="status-badge status-${rental.status}">${statusBadge}</span>
                    </div>
                    <div class="rental-history-body">
                        <p><strong>${rental.car}</strong></p>
                        <p><i class="far fa-calendar"></i> ${rental.start_date} to ${rental.end_date}</p>
                        <p><i class="fas fa-phone"></i> ${rental.customer_phone}</p>
                        <p class="price">tnd${rental.total_price}</p>
                    </div>
                    ${rental.admin_notes ? '<i class="fas fa-comment has-message" title="Has admin message"></i>' : ''}
                </div>
                `;
            }).join('');
        },
        
        viewRental: function(rentalId) {
            window.location.href = `/rent/${window.carId}?rental_id=${rentalId}`;
        },
        
        refreshStatus: function() {
            if (this.rentalId) {
                this.showRentalStatus(this.rentalId);
                this.showMessage('rentMessage', 'Status refreshed', 'success');
            }
        },
        
        async cancelRental() {
            if (!this.rentalId) return;
            
            if (!confirm('Are you sure you want to cancel this rental request?')) {
                return;
            }
            
            try {
                const response = await fetch(`/api/user/rentals/${this.rentalId}`, {
                    method: 'DELETE'
                });
                
                const result = await response.json();
                
                if (result.success) {
                    this.showMessage('rentMessage', 'Rental cancelled successfully!', 'success');
                    
                    // Update the status display
                    setTimeout(() => {
                        this.showRentalStatus(this.rentalId);
                    }, 1000);
                    
                } else {
                    this.showMessage('rentMessage', result.error || 'Failed to cancel rental', 'error');
                }
            } catch (error) {
                console.error('Error:', error);
                this.showMessage('rentMessage', 'An error occurred while cancelling the rental', 'error');
            }
        },
        
        setupFormSubmission: function() {
            const form = document.getElementById('rentalForm');
            if (!form) return;
            
            form.addEventListener('submit', async (e) => {
                e.preventDefault();
                
                const submitBtn = document.getElementById('submitBtn');
                const originalText = submitBtn.innerHTML;
                
                try {
                    // Disable form
                    submitBtn.disabled = true;
                    submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Processing...';
                    
                    // Get form data
                    const formData = new FormData(form);
                    const data = Object.fromEntries(formData.entries());
                    
                    // Add car ID from the page
                    const carId = document.getElementById('carId');
                    if (carId) {
                        data.car_id = carId.value;
                    }
                    
                    console.log('Submitting rental data:', data);
                    
                    // Validate dates
                    const startDate = new Date(data.start_date);
                    const endDate = new Date(data.end_date);
                    const today = new Date();
                    today.setHours(0, 0, 0, 0);
                    
                    if (startDate < today) {
                        throw new Error('Start date cannot be in the past');
                    }
                    
                    if (startDate > endDate) {
                        throw new Error('End date must be after start date');
                    }
                    
                    // Validate phone number - EXACTLY 8 digits
                    if (data.customer_phone) {
                        const phoneDigits = data.customer_phone.replace(/\D/g, '');
                        if (phoneDigits.length !== 8) {
                            throw new Error('Please enter exactly 8 digits for phone number');
                        }
                        // Update data with cleaned phone number
                        data.customer_phone = phoneDigits;
                    }
                    
                    // Check car availability for selected dates
                    const availabilityResult = await checkCarAvailability(data.start_date, data.end_date);
                    if (!availabilityResult.available) {
                        let errorMsg = 'Car is not available for the selected dates.';
                        if (availabilityResult.booked_periods && availabilityResult.booked_periods.length > 0) {
                            const conflicts = availabilityResult.booked_periods.map(p => `${p.from} to ${p.to}`).join(', ');
                            errorMsg += ` Conflicting bookings: ${conflicts}`;
                        }
                        throw new Error(errorMsg);
                    }
                    
                    // Submit rental request
                    const response = await fetch('/api/rent', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify(data)
                    });
                    
                    const result = await response.json();
                    
                    if (result.success) {
                        this.showMessage('rentMessage', result.message, 'success');
                        this.rentalId = result.rental_id;
                        await this.showRentalStatus(this.rentalId);
                        
                        // Update URL without reloading
                        const newUrl = `${window.location.pathname}?rental_id=${this.rentalId}`;
                        window.history.pushState({}, '', newUrl);
                        
                    } else {
                        this.showMessage('rentMessage', result.error, 'error');
                        submitBtn.disabled = false;
                        submitBtn.innerHTML = originalText;
                    }
                } catch (error) {
                    console.error('Error:', error);
                    this.showMessage('rentMessage', error.message || 'Network error. Please try again.', 'error');
                    submitBtn.disabled = false;
                    submitBtn.innerHTML = originalText;
                }
            });
        },
        
        showMessage: function(elementId, message, type) {
            const element = document.getElementById(elementId);
            if (!element) return;

            const icon = type === 'success' ? 'check-circle' :
                        type === 'error' ? 'exclamation-circle' : 'info-circle';

            element.innerHTML = `
                <div class="alert alert-${type}">
                    <i class="fas fa-${icon}"></i>
                    <span>${message}</span>
                </div>
            `;
            element.style.display = 'block';

            // Auto-hide success messages after 5 seconds
            if (type === 'success') {
                setTimeout(() => {
                    element.style.display = 'none';
                    element.innerHTML = '';
                }, 5000);
            }
        }
    };
    
    // Initialize
    rentalManager.init();
});