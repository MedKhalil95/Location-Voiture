// static/js/my-rentals.js
async function loadMyRentals() {
    try {
        const loading = document.getElementById('loading');
        if (loading) loading.style.display = 'block';
        
        const response = await fetch('/api/user/rentals');
        
        if (response.status === 401) {
            window.location.href = '/login?next=/my-rentals';
            return;
        }
        
        if (!response.ok) {
            throw new Error(`Failed to load rentals: ${response.status}`);
        }
        
        const rentals = await response.json();
        displayRentals(rentals);
        
    } catch (error) {
        console.error('Error:', error);
        const loading = document.getElementById('loading');
        if (loading) {
            loading.innerHTML = `
                <div class="alert alert-error">
                    <i class="fas fa-exclamation-triangle"></i>
                    <p>Failed to load rentals. Please try again.</p>
                    <button onclick="loadMyRentals()" class="btn btn-info mt-20">
                        <i class="fas fa-sync-alt"></i> Retry
                    </button>
                </div>
            `;
        }
    }
}

function displayRentals(rentals) {
    const loading = document.getElementById('loading');
    const container = document.getElementById('rentalsContainer');
    const noRentals = document.getElementById('noRentals');
    
    if (loading) loading.style.display = 'none';
    
    if (!rentals || rentals.length === 0) {
        if (noRentals) noRentals.style.display = 'block';
        if (container) container.innerHTML = '';
        return;
    }
    
    if (noRentals) noRentals.style.display = 'none';
    
    container.innerHTML = rentals.map(rental => `
        <div class="rental-card status-${rental.status}">
            <div class="rental-header">
                <div class="rental-id">Rental #${rental.id}</div>
                <div class="rental-date">${rental.created_at}</div>
            </div>
            
            <div class="rental-body">
                <div class="car-info">
                    <img src="${rental.car_image}" alt="${rental.car}" class="car-thumb" 
                         onerror="this.src='/static/images/default-car.jpg'">
                    <div>
                        <h4>${rental.car}</h4>
                        <p>${rental.start_date} to ${rental.end_date} (${rental.days} days)</p>
                        <p class="price">${rental.total_price} DT</p>
                    </div>
                </div>
                
                <div class="status-display">
                    <span class="status-badge status-${rental.status}">
                        ${rental.status.toUpperCase()}
                    </span>
                    ${rental.admin_notes ? `
                        <div class="admin-message">
                            <strong><i class="fas fa-comment-alt"></i> Admin Note:</strong>
                            <p>${rental.admin_notes}</p>
                        </div>
                    ` : ''}
                </div>
            </div>
            
            <div class="rental-footer">
                <button onclick="viewRentalDetails(${rental.id})" class="btn btn-info">
                    <i class="fas fa-eye"></i> View Details
                </button>
                ${(rental.status === 'pending' || rental.status === 'approved') ? `
                    <button onclick="cancelRental(${rental.id})" class="btn btn-danger">
                        <i class="fas fa-times"></i> Cancel Rental
                    </button>
                ` : ''}
                ${rental.status === 'approved' ? `
                    <button onclick="window.location.href='/'"class="btn btn-primary">
                        <i class="fas fa-car"></i> Rent Again
                    </button>
                ` : ''}
            </div>
        </div>
    `).join('');
}

function viewRentalDetails(rentalId) {
    fetch(`/api/user/rental/${rentalId}`)
        .then(response => {
            if (!response.ok) {
                throw new Error('Failed to load rental details');
            }
            return response.json();
        })
        .then(rental => {
            window.location.href = `/rent/${rental.car_id}?rental_id=${rentalId}`;
        })
        .catch(error => {
            console.error('Error:', error);
            alert('Failed to load rental details');
        });
}

async function cancelRental(rentalId) {
    if (!confirm('Are you sure you want to cancel this rental request?')) {
        return;
    }
    
    try {
        const response = await fetch(`/api/user/rentals/${rentalId}`, {
            method: 'DELETE'
        });
        
        const result = await response.json();
        
        if (result.success) {
            alert('Rental cancelled successfully!');
            loadMyRentals(); // Reload the list
        } else {
            alert(result.error || 'Failed to cancel rental');
        }
    } catch (error) {
        console.error('Error:', error);
        alert('An error occurred while cancelling the rental');
    }
};
// static/js/my-rentals.js
// static/js/my-rentals.js
async function loadMyRentals() {
    try {
        const loading = document.getElementById('loading');
        if (loading) {
            loading.style.display = 'block';
            loading.innerHTML = `
                <i class="fas fa-spinner fa-spin"></i>
                <p>Loading your rentals...</p>
            `;
        }
        
        console.log('Loading rentals from /api/user/rentals');
        const response = await fetch('/api/user/rentals');
        
        if (response.status === 401) {
            console.log('User not authenticated, redirecting to login');
            window.location.href = '/login?next=/my-rentals';
            return;
        }
        
        if (!response.ok) {
            const errorText = await response.text();
            console.error('Server response:', response.status, errorText);
            throw new Error(`Failed to load rentals: ${response.status} ${errorText}`);
        }
        
        const rentals = await response.json();
        console.log('Received rentals data:', rentals);
        
        displayRentals(rentals);
        
    } catch (error) {
        console.error('Error loading rentals:', error);
        const loading = document.getElementById('loading');
        const container = document.getElementById('rentalsContainer');
        
        if (loading) {
            loading.style.display = 'none';
        }
        
        if (container) {
            container.innerHTML = `
                <div class="alert alert-error">
                    <i class="fas fa-exclamation-triangle"></i>
                    <h3>Error Loading Rentals</h3>
                    <p>${error.message || 'Failed to load rentals. Please try again.'}</p>
                    <button onclick="loadMyRentals()" class="btn btn-info mt-20">
                        <i class="fas fa-sync-alt"></i> Retry
                    </button>
                </div>
            `;
        }
    }
}

function displayRentals(rentals) {
    const loading = document.getElementById('loading');
    const container = document.getElementById('rentalsContainer');
    const noRentals = document.getElementById('noRentals');
    
    if (loading) {
        loading.style.display = 'none';
    }
    
    console.log('Displaying rentals:', rentals);
    
    if (!rentals || rentals.length === 0) {
        console.log('No rentals found, showing empty state');
        if (noRentals) {
            noRentals.style.display = 'block';
        }
        if (container) {
            container.innerHTML = '';
        }
        return;
    }
    
    if (noRentals) {
        noRentals.style.display = 'none';
    }
    
    container.innerHTML = rentals.map(rental => {
        // Extract car_id from the rental object
        const carId = rental.car_id || (rental.car && rental.car.id) || '';
        
        return `
        <div class="rental-card status-${rental.status}">
            <div class="rental-header">
                <div class="rental-id">Rental #${rental.id}</div>
                <div class="rental-date">${rental.created_at}</div>
            </div>
            
            <div class="rental-body">
                <div class="car-info">
                    <img src="${rental.car_image || '/static/images/default-car.jpg'}" 
                         alt="${rental.car}" 
                         class="car-thumb" 
                         onerror="this.src='/static/images/default-car.jpg'">
                    <div>
                        <h4>${rental.car}</h4>
                        <p><i class="far fa-calendar"></i> ${rental.start_date} to ${rental.end_date} (${rental.days || 1} days)</p>
                        <p class="price">${rental.total_price || 0} DT</p>
                    </div>
                </div>
                
                <div class="status-display">
                    <span class="status-badge status-${rental.status}">
                        ${rental.status ? rental.status.toUpperCase() : 'UNKNOWN'}
                    </span>
                    ${rental.admin_notes ? `
                        <div class="admin-message">
                            <strong><i class="fas fa-comment-alt"></i> Admin Note:</strong>
                            <p>${rental.admin_notes}</p>
                        </div>
                    ` : ''}
                </div>
            </div>
            
            <div class="rental-footer">
                <button onclick="viewRentalDetails(${rental.id})" class="btn btn-info">
                    <i class="fas fa-eye"></i> View Details
                </button>
                ${(rental.status === 'pending' || rental.status === 'approved') ? `
                    <button onclick="cancelRental(${rental.id})" class="btn btn-danger">
                        <i class="fas fa-times"></i> Cancel Rental
                    </button>
                ` : ''}
                ${rental.status === 'approved' ? `
                    <button onclick="goToHomePage()" class="btn btn-primary">
                        <i class="fas fa-car"></i> Rent Again
                    </button>
                ` : ''}
            </div>
        </div>
        `;
    }).join('');
}

function goToHomePage() {
    console.log('Going to home page');
    window.location.href = '/';
}

async function viewRentalDetails(rentalId) {
    try {
        console.log('Viewing rental details for ID:', rentalId);
        const response = await fetch(`/api/rental/${rentalId}`);
        
        if (!response.ok) {
            throw new Error('Failed to load rental details');
        }
        
        const rental = await response.json();
        
        if (rental.success === false) {
            throw new Error(rental.error || 'Failed to load rental details');
        }
        
        window.location.href = `/rent/${rental.car_id}?rental_id=${rentalId}`;
    } catch (error) {
        console.error('Error:', error);
        alert('Failed to load rental details: ' + error.message);
    }
}

async function cancelRental(rentalId) {
    if (!confirm('Are you sure you want to cancel this rental request?')) {
        return;
    }
    
    try {
        console.log('Canceling rental ID:', rentalId);
        const response = await fetch(`/api/user/rentals/${rentalId}`, {
            method: 'DELETE'
        });
        
        const result = await response.json();
        
        if (result.success) {
            alert('Rental cancelled successfully!');
            loadMyRentals(); // Reload the list
        } else {
            alert(result.error || 'Failed to cancel rental');
        }
    } catch (error) {
        console.error('Error:', error);
        alert('An error occurred while cancelling the rental: ' + error.message);
    }
}

// Initialize when page loads
document.addEventListener('DOMContentLoaded', function() {
    console.log('My Rentals page loaded');
    loadMyRentals();
    
    // Auto-refresh every 30 seconds
    setInterval(loadMyRentals, 30000);
});