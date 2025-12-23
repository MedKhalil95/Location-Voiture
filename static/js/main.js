const API_BASE = '';

// Utility Functions
function showMessage(elementId, message, type = 'info') {
    const element = document.getElementById(elementId);
    if (element) {
        element.innerHTML = `
            <div class="alert alert-${type}">
                <i class="fas fa-${type === 'success' ? 'check-circle' : 
                                 type === 'error' ? 'exclamation-circle' : 
                                 'info-circle'}"></i>
                ${message}
            </div>
        `;
        element.style.display = 'block';
        
        if (type === 'success' || type === 'info') {
            setTimeout(() => {
                element.style.display = 'none';
                element.innerHTML = '';
            }, 5000);
        }
    }
}

function showLoading(elementId) {
    const element = document.getElementById(elementId);
    if (element) {
        element.innerHTML = '<div class="loading"><i class="fas fa-spinner fa-spin"></i> Loading...</div>';
        element.style.display = 'block';
    }
}

function hideLoading(elementId) {
    const element = document.getElementById(elementId);
    if (element) {
        element.style.display = 'none';
        element.innerHTML = '';
    }
}

// Car Management Functions
async function loadCars() {
    try {
        showLoading('loading');
        const response = await fetch('/api/cars');
        if (!response.ok) throw new Error('Network response was not ok');
        
        const cars = await response.json();
        displayCars(cars);
    } catch (error) {
        console.error('Error loading cars:', error);
        showMessage('carsContainer', 'Failed to load cars. Please try again later.', 'error');
    } finally {
        hideLoading('loading');
    }
}

function displayCars(cars) {
    const container = document.getElementById('carsContainer');
    if (!container) return;
    
    if (!cars || cars.length === 0) {
        container.innerHTML = `
            <div class="no-cars">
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
                <img src="${car.image_url || 'https://via.placeholder.com/600x400?text=Car+Image'}" 
                     alt="${car.name}" class="car-image" 
                     onerror="this.src='https://via.placeholder.com/600x400?text=Car+Image'">
                <div class="availability-badge ${car.available ? 'available' : 'unavailable'}">
                    ${car.available ? 'Available' : 'Unavailable'}
                </div>
            </div>
            <div class="car-info">
                <h3>${car.name}</h3>
                <p class="car-description">${car.description}</p>
                <div class="car-footer">
                    <div class="price">${car.price_per_day} DT<span class="price-label">/day</span></div>
                    ${car.available ? `
                        <a href="/rent/${car.id}" class="btn-rent">
                            <i class="fas fa-calendar-check"></i> Rent Now
                        </a>
                    ` : `
                        <button class="btn-disabled" disabled>
                            <i class="fas fa-times-circle"></i> Currently Unavailable
                        </button>
                    `}
                </div>
            </div>
        </div>
    `).join('');
}

// Authentication Functions
async function loginUser(data) {
    try {
        showLoading('loginMessage');
        const response = await fetch('/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });
        
        const result = await response.json();
        
        if (result.success) {
            showMessage('loginMessage', 'Login successful! Redirecting...', 'success');
            setTimeout(() => {
                if (result.is_admin) {
                    window.location.href = '/admin/dashboard';
                } else {
                    const nextUrl = new URLSearchParams(window.location.search).get('next') || '/';
                    window.location.href = nextUrl;
                }
            }, 1500);
        } else {
            showMessage('loginMessage', result.error, 'error');
        }
    } catch (error) {
        showMessage('loginMessage', 'An error occurred during login. Please try again.', 'error');
        console.error('Login error:', error);
    } finally {
        hideLoading('loginMessage');
    }
}

async function registerUser(data) {
    try {
        showLoading('registerMessage');
        const response = await fetch('/register', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });
        
        const result = await response.json();
        
        if (result.success) {
            showMessage('registerMessage', 'Registration successful! Redirecting...', 'success');
            setTimeout(() => {
                const nextUrl = new URLSearchParams(window.location.search).get('next') || '/';
                window.location.href = nextUrl;
            }, 1500);
        } else {
            showMessage('registerMessage', result.error, 'error');
        }
    } catch (error) {
        showMessage('registerMessage', 'An error occurred during registration. Please try again.', 'error');
        console.error('Registration error:', error);
    } finally {
        hideLoading('registerMessage');
    }
}

// Rental Functions
async function submitRental(data) {
    try {
        const submitBtn = document.getElementById('submitRentalBtn');
        if (submitBtn) {
            submitBtn.disabled = true;
            submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Processing...';
        }
        
        const response = await fetch('/api/rent', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });
        
        const result = await response.json();
        
        if (result.success) {
            showMessage('rentMessage', result.message, 'success');
            
            // Clear form
            const form = document.getElementById('rentalForm');
            if (form) form.reset();
            
            // Redirect to home page after 3 seconds
            setTimeout(() => {
                window.location.href = '/';
            }, 3000);
        } else {
            showMessage('rentMessage', result.error, 'error');
            if (submitBtn) {
                submitBtn.disabled = false;
                submitBtn.innerHTML = '<i class="fas fa-paper-plane"></i> Submit Rental Request';
            }
        }
    } catch (error) {
        showMessage('rentMessage', 'An error occurred. Please try again.', 'error');
        console.error('Rental submission error:', error);
        const submitBtn = document.getElementById('submitRentalBtn');
        if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.innerHTML = '<i class="fas fa-paper-plane"></i> Submit Rental Request';
        }
    }
}

// Setup Functions
function setupLogout() {
    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', function(e) {
            e.preventDefault();
            if (confirm('Are you sure you want to logout?')) {
                window.location.href = '/logout';
            }
        });
    }
}

function setupFormValidation(formId) {
    const form = document.getElementById(formId);
    if (!form) return;
    
    form.addEventListener('submit', function(e) {
        e.preventDefault();
        
        const requiredFields = form.querySelectorAll('[required]');
        let isValid = true;
        
        requiredFields.forEach(field => {
            if (!field.value.trim()) {
                field.style.borderColor = '#dc3545';
                isValid = false;
            } else {
                field.style.borderColor = '#e0e0e0';
            }
        });
        
        if (!isValid) {
            showMessage(`${formId}Message`, 'Please fill in all required fields.', 'error');
            return;
        }
        
        const formData = new FormData(form);
        const data = Object.fromEntries(formData.entries());
        
        // Call appropriate function based on form type
        if (formId === 'loginForm') {
            loginUser(data);
        } else if (formId === 'registerForm') {
            registerUser(data);
        } else if (formId === 'rentalForm') {
            // Add additional rental data
            const carId = document.getElementById('carId');
            if (carId) {
                data.car_id = carId.value;
            }
            submitRental(data);
        }
    });
}

// Date Calculations
function calculateRentalPrice(startDate, endDate, dailyRate) {
    if (!startDate || !endDate) return 0;
    
    const start = new Date(startDate);
    const end = new Date(endDate);
    
    if (start > end) return 0;
    
    const days = Math.ceil((end - start) / (1000 * 60 * 60 * 24)) + 1;
    return days * dailyRate;
}

function formatCurrency(amount) {
    return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD'
    }).format(amount);
}

// Initialize based on page
document.addEventListener('DOMContentLoaded', function() {
    // Setup logout button
    setupLogout();
    
    // Setup form validations
    ['loginForm', 'registerForm', 'rentalForm'].forEach(formId => {
        setupFormValidation(formId);
    });
    
    // Load cars on home page
    if (document.getElementById('carsContainer')) {
        loadCars();
    }
    
    // Setup date validation for rental form
    const startDateInput = document.getElementById('start_date');
    const endDateInput = document.getElementById('end_date');
    const dailyRate = document.querySelector('.price-value')?.textContent?.replace('$', '') || 0;
    
    if (startDateInput && endDateInput) {
        const today = new Date().toISOString().split('T')[0];
        startDateInput.min = today;
        endDateInput.min = today;
        
        startDateInput.addEventListener('change', function() {
            endDateInput.min = this.value;
            
            if (endDateInput.value && new Date(endDateInput.value) < new Date(this.value)) {
                endDateInput.value = this.value;
            }
            
            updatePriceDisplay();
        });
        
        endDateInput.addEventListener('change', updatePriceDisplay);
    }
    
    function updatePriceDisplay() {
        const startDate = startDateInput?.value;
        const endDate = endDateInput?.value;
        const rate = parseFloat(dailyRate);
        
        if (startDate && endDate && rate) {
            const price = calculateRentalPrice(startDate, endDate, rate);
            const days = Math.ceil((new Date(endDate) - new Date(startDate)) / (1000 * 60 * 60 * 24)) + 1;
            
            const totalPriceElement = document.getElementById('totalPrice');
            const daysCountElement = document.getElementById('daysCount');
            
            if (totalPriceElement) {
                totalPriceElement.textContent = formatCurrency(price);
            }
            
            if (daysCountElement) {
                daysCountElement.textContent = `${days} day${days !== 1 ? 's' : ''}`;
            }
        }
    }
});