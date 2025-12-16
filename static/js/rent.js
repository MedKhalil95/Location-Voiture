// static/js/rent.js
let rentalManager;

function handleImageError(img) {
    console.warn('Image failed to load:', img.src);
    img.onerror = null;
    img.src = '/static/images/default-car.jpg';
}

async function loadCars() {
    try {
        const response = await fetch('/api/cars');
        if (!response.ok) {
            throw new Error(`Failed to load cars: ${response.status}`);
        }
        
        const cars = await response.json();
        displayCars(cars);
        
    } catch (error) {
        console.error('Error loading cars:', error);
        const loading = document.getElementById('loading');
        if (loading) {
            loading.innerHTML = `
                <div class="alert alert-error">
                    <i class="fas fa-exclamation-triangle"></i>
                    <p>Failed to load cars. Please try again later.</p>
                    <button onclick="loadCars()" class="btn btn-info mt-20">
                        <i class="fas fa-sync-alt"></i> Retry
                    </button>
                </div>
            `;
        }
    }
}

function displayCars(cars) {
    const container = document.getElementById('carsContainer');
    const loading = document.getElementById('loading');
    
    if (loading) loading.style.display = 'none';
    
    if (!cars || cars.length === 0) {
        container.innerHTML = `
            <div class="no-data">
                <i class="fas fa-car-crash"></i>
                <h3>No Cars Available</h3>
                <p>There are no cars available for rent at the moment. Please check back later.</p>
            </div>
        `;
        return;
    }
    
    container.innerHTML = cars.map(car => `
        <div class="car-card">
            <div class="car-card-header">
                <img src="${car.image_url}" 
                     alt="${car.name}" 
                     class="car-image"
                     onerror="handleImageError(this)">
                <div class="availability-badge ${car.available ? 'available' : 'unavailable'}">
                    <i class="fas fa-${car.available ? 'check-circle' : 'times-circle'}"></i>
                    ${car.available ? 'Available' : 'Currently Rented'}
                </div>
            </div>
            <div class="car-info">
                <h3>${car.name}</h3>
                <p class="car-description">${car.description}</p>
                <div class="car-footer">
                    <div class="price">
                        $${car.price_per_day}
                        <span class="price-label">/day</span>
                    </div>
                    ${car.available ? `
                        <a href="/rent/${car.id}" class="btn btn-primary btn-rent">
                            <i class="fas fa-calendar-check"></i> Rent Now
                        </a>
                    ` : `
                        <button class="btn btn-disabled" disabled>
                            <i class="fas fa-times-circle"></i> Not Available
                        </button>
                    `}
                </div>
            </div>
        </div>
    `).join('');
}

// Price calculation function
function calculatePrice() {
    const startDate = document.getElementById('start_date')?.value;
    const endDate = document.getElementById('end_date')?.value;
    const dailyRate = parseFloat(document.querySelector('.price-value')?.textContent?.replace('$', '') || 0);
    
    if (startDate && endDate && dailyRate) {
        const start = new Date(startDate);
        const end = new Date(endDate);
        const days = Math.max(1, Math.ceil((end - start) / (1000 * 3600 * 24)) + 1);
        const totalPrice = days * dailyRate;
        
        const totalPriceElement = document.getElementById('totalPrice');
        const daysCountElement = document.getElementById('daysCount');
        
        if (totalPriceElement) {
            totalPriceElement.textContent = `$${totalPrice.toFixed(2)}`;
        }
        
        if (daysCountElement) {
            daysCountElement.textContent = `${days} day${days !== 1 ? 's' : ''}`;
        }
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
    
    // Initialize rental manager
    rentalManager = {
        rentalId: window.rentalId || null,
        
        init: function() {
            if (this.rentalId) {
                this.showRentalStatus(this.rentalId);
            }
            this.loadRentalHistory();
            this.setupFormSubmission();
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
                this.showMessage('rentMessage', 'Failed to load rental status', 'error');
            }
        },
        
        updateRentalStatusUI: function(rental) {
            const statusCard = document.getElementById('rentalStatusCard');
            if (!statusCard) return;

            const statusClass = `status-${rental.status}`;
            
            statusCard.innerHTML = `
                <div class="status-header ${statusClass}">
                    <h4><i class="fas fa-receipt"></i> Rental Request #${rental.id}</h4>
                    <span class="status-badge ${statusClass}">${rental.status.toUpperCase()}</span>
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
                        </div>
                    </div>
                    <div class="status-item">
                        <i class="fas fa-dollar-sign"></i>
                        <div>
                            <strong>Total Amount:</strong>
                            <span>$${rental.total_price}</span>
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
                if (!response.ok) throw new Error('Failed to load rental history');
                
                const rentals = await response.json();
                this.displayRentalHistory(rentals);
            } catch (error) {
                console.error('Error loading rental history:', error);
            }
        },
        
        displayRentalHistory: function(rentals) {
            const container = document.getElementById('myRentalsList');
            if (!container) return;

            if (!rentals || rentals.length === 0) {
                container.innerHTML = '<p class="text-center p-20">No rental history found.</p>';
                return;
            }

            container.innerHTML = rentals.map(rental => `
                <div class="rental-history-item" onclick="rentalManager.viewRental(${rental.id})">
                    <div class="rental-history-header">
                        <span class="rental-id">#${rental.id}</span>
                        <span class="status-badge status-${rental.status}">${rental.status}</span>
                    </div>
                    <div class="rental-history-body">
                        <p><strong>${rental.car}</strong></p>
                        <p><i class="far fa-calendar"></i> ${rental.start_date} to ${rental.end_date}</p>
                        <p class="price">$${rental.total_price}</p>
                    </div>
                    ${rental.admin_notes ? '<i class="fas fa-comment has-message" title="Has admin message"></i>' : ''}
                </div>
            `).join('');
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
                    this.showMessage('rentMessage', 'Network error. Please try again.', 'error');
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
    
    // Initial price calculation
    calculatePrice();
});