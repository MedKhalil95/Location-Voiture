// static/js/my-rentals.js
async function loadMyRentals() {
    try {
        const response = await fetch('/api/user/rentals');
        if (!response.ok) throw new Error('Failed to load rentals');
        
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
                        <p>${rental.start_date} to ${rental.end_date}</p>
                        <p class="price">$${rental.total_price}</p>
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
                ${rental.status === 'approved' ? `
                    <button onclick="window.location.href='/rent/${rental.car_id}'" class="btn btn-primary">
                        <i class="fas fa-car"></i> Rent Again
                    </button>
                ` : ''}
            </div>
        </div>
    `).join('');
}

function viewRentalDetails(rentalId) {
    fetch(`/api/user/rental/${rentalId}`)
        .then(response => response.json())
        .then(rental => {
            window.location.href = `/rent/${rental.car_id}?rental_id=${rentalId}`;
        })
        .catch(error => {
            console.error('Error:', error);
            alert('Failed to load rental details');
        });
}

document.addEventListener('DOMContentLoaded', loadMyRentals);

// Auto-refresh every 30 seconds
setInterval(loadMyRentals, 30000);