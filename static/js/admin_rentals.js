// static/js/admin-rentals.js
let currentRentalId = null;
let currentAction = null;
let currentCustomerPhone = null;

async function loadRequests() {
    try {
        document.getElementById('loadingRequests').style.display = 'block';
        
        const response = await fetch('/api/admin/pending-rentals');
        if (response.status === 403) {
            window.location.href = '/admin/login';
            return;
        }
        
        const requests = await response.json();
        displayRequests(requests);
        updateStats(requests);
        
    } catch (error) {
        console.error('Error:', error);
        document.getElementById('loadingRequests').innerHTML = `
            <div class="alert alert-error">
                <i class="fas fa-exclamation-triangle"></i>
                <p>Failed to load requests. Please try again.</p>
                <button onclick="loadRequests()" class="btn btn-info mt-20">
                    <i class="fas fa-sync-alt"></i> Retry
                </button>
            </div>
        `;
    } finally {
        document.getElementById('loadingRequests').style.display = 'none';
    }
}

function displayRequests(requests) {
    const container = document.getElementById('requestsContainer');
    const noRequests = document.getElementById('noRequests');
    
    if (!container) return;
    
    // Update pending count badge
    const pendingBadge = document.getElementById('pendingBadge');
    if (pendingBadge) {
        pendingBadge.textContent = requests.length;
        pendingBadge.className = `badge ${requests.length > 0 ? '' : 'badge-success'}`;
    }
    
    if (requests.length === 0) {
        if (noRequests) noRequests.style.display = 'block';
        container.innerHTML = '';
        return;
    }
    
    if (noRequests) noRequests.style.display = 'none';
    
    container.innerHTML = requests.map(request => `
        <div class="request-card" data-rental-id="${request.id}">
            <div class="request-header">
                <div class="request-id">
                    <i class="fas fa-hashtag"></i> Request #${request.id}
                </div>
                <div class="request-date">
                    <i class="far fa-clock"></i> ${request.created_at}
                </div>
            </div>
            
            <div class="request-body">
                <!-- Car Information -->
                <div class="request-section">
                    <h4><i class="fas fa-car"></i> Car Details</h4>
                    <div class="car-info-row">
                        <img src="${request.car_image}" alt="${request.car}" class="car-thumbnail"
                             onerror="this.src='/static/images/default-car.jpg'">
                        <div>
                            <h5>${request.car}</h5>
                            <p><i class="far fa-calendar"></i> ${request.start_date} to ${request.end_date} (${request.days} days)</p>
                            <p><i class="fas fa-dollar-sign"></i> Total: tnd${request.total_price}</p>
                        </div>
                    </div>
                </div>
                
                <!-- Customer Information -->
                <div class="request-section">
                    <h4><i class="fas fa-user"></i> Customer Information</h4>
                    <div class="customer-info">
                        <div class="info-item">
                            <i class="fas fa-user-circle"></i>
                            <div>
                                <strong>Name:</strong>
                                <span>${request.customer_name}</span>
                            </div>
                        </div>
                        <div class="info-item">
                            <i class="fas fa-phone"></i>
                            <div>
                                <strong>Phone:</strong>
                                <a href="tel:${request.customer_phone}" class="phone-link">
                                    ${request.customer_phone}
                                </a>
                            </div>
                        </div>
                        <div class="info-item">
                            <i class="fas fa-map-marker-alt"></i>
                            <div>
                                <strong>Pickup Location:</strong>
                                <span>${request.pickup_location}</span>
                            </div>
                        </div>
                        <div class="info-item">
                            <i class="fas fa-home"></i>
                            <div>
                                <strong>Address:</strong>
                                <span>${request.customer_address}</span>
                            </div>
                        </div>
                    </div>
                </div>
                
                <!-- User Account Info -->
                <div class="request-section">
                    <h4><i class="fas fa-user-tie"></i> Account Information</h4>
                    <div class="account-info">
                        <p><strong>Username:</strong> ${request.user}</p>
                        <p><strong>Email:</strong> ${request.user_email}</p>
                    </div>
                </div>
            </div>
            
            <div class="request-footer">
                <div class="footer-actions">
                    <button class="btn btn-info btn-sm" onclick="showCustomerDetails(${request.id})">
                        <i class="fas fa-eye"></i> View Details
                    </button>
                    <button class="btn btn-warning btn-sm" onclick="deleteRentalRequest(${request.id})">
                        <i class="fas fa-trash"></i> Delete
                    </button>
                    <div class="action-buttons">
                        <button class="btn btn-success" onclick="showActionModal(${request.id}, 'approved', '${request.customer_phone}')">
                            <i class="fas fa-check"></i> Approve
                        </button>
                        <button class="btn btn-danger" onclick="showActionModal(${request.id}, 'rejected', '${request.customer_phone}')">
                            <i class="fas fa-times"></i> Reject
                        </button>
                    </div>
                </div>
            </div>
        </div>
    `).join('');
}

async function deleteRentalRequest(rentalId) {
    if (!confirm('Are you sure you want to delete this rental request? This action cannot be undone.')) {
        return;
    }
    
    try {
        const response = await fetch(`/api/admin/rentals/${rentalId}`, {
            method: 'DELETE'
        });
        
        const result = await response.json();
        
        if (result.success) {
            showNotification('Rental request deleted successfully!', 'success');
            
            // Remove the request card with animation
            const card = document.querySelector(`.request-card[data-rental-id="${rentalId}"]`);
            if (card) {
                card.style.opacity = '0.5';
                setTimeout(() => card.remove(), 300);
            }
            
            // Reload requests after delay
            setTimeout(loadRequests, 500);
        } else {
            showNotification(result.error || 'Failed to delete rental request', 'error');
        }
    } catch (error) {
        console.error('Error:', error);
        showNotification('An error occurred while deleting the rental request', 'error');
    }
}

// ... (rest of the existing admin_rentals.js code remains the same)
function updateStats(requests) {
    document.getElementById('pendingCount').textContent = requests.length;
    document.getElementById('totalRequests').textContent = requests.length;
}

function showCustomerDetails(rentalId) {
    const requestElement = document.querySelector(`.request-card[data-rental-id="${rentalId}"]`);
    if (!requestElement) return;

    const customerInfo = requestElement.querySelector('.customer-info').innerHTML;
    const carInfo = requestElement.querySelector('.car-info-row').innerHTML;
    
    const phone = requestElement.querySelector('.phone-link')?.textContent || '';
    
    document.getElementById('detailsModalTitle').textContent = `Customer Details - Request #${rentalId}`;
    document.getElementById('detailsModalBody').innerHTML = `
        <div class="customer-details-modal">
            <div class="request-section">
                <h4><i class="fas fa-car"></i> Car Information</h4>
                ${carInfo}
            </div>
            <div class="request-section">
                <h4><i class="fas fa-user"></i> Customer Details</h4>
                ${customerInfo}
            </div>
            <div class="request-section">
                <h4><i class="fas fa-phone-alt"></i> Contact Customer</h4>
                <div class="d-flex gap-10">
                    <a href="tel:${phone}" class="btn btn-primary">
                        <i class="fas fa-phone"></i> Call Now
                    </a>
                    <button class="btn btn-info" onclick="sendSMS('${phone}')">
                        <i class="fas fa-sms"></i> Send SMS
                    </button>
                </div>
            </div>
        </div>
    `;
    
    document.getElementById('detailsModal').style.display = 'flex';
}

function closeDetailsModal() {
    document.getElementById('detailsModal').style.display = 'none';
}

function showActionModal(rentalId, action, phone) {
    currentRentalId = rentalId;
    currentAction = action;
    currentCustomerPhone = phone;
    
    const modal = document.getElementById('actionModal');
    document.getElementById('modalTitle').textContent = 
        action === 'approved' ? 'Approve Rental Request' : 'Reject Rental Request';
    document.getElementById('actionNotes').value = '';
    document.getElementById('customerPhoneDisplay').innerHTML = 
        phone ? `<a href="tel:${phone}">${phone}</a>` : 'Not available';
    
    const confirmBtn = document.getElementById('confirmBtn');
    confirmBtn.textContent = action === 'approved' ? 'Approve Request' : 'Reject Request';
    confirmBtn.className = action === 'approved' ? 'btn btn-success' : 'btn btn-danger';
    
    modal.style.display = 'flex';
}

function closeModal() {
    document.getElementById('actionModal').style.display = 'none';
    currentRentalId = null;
    currentAction = null;
    currentCustomerPhone = null;
}

async function processRentalAction() {
    if (!currentRentalId || !currentAction) return;
    
    const notes = document.getElementById('actionNotes').value;
    
    try {
        const response = await fetch(`/api/admin/rentals/${currentRentalId}/status`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ 
                status: currentAction, 
                notes: notes 
            })
        });
        
        const result = await response.json();
        
        if (result.success) {
            showNotification(result.message, 'success');
            closeModal();
            
            // Remove the request card with animation
            const card = document.querySelector(`.request-card[data-rental-id="${currentRentalId}"]`);
            if (card) {
                card.style.opacity = '0.5';
                setTimeout(() => card.remove(), 300);
            }
            
            // Reload requests after delay
            setTimeout(loadRequests, 500);
            
        } else {
            showNotification(result.error || 'Error processing request', 'error');
        }
    } catch (error) {
        console.error('Error:', error);
        showNotification('An error occurred while processing the request', 'error');
    }
}

function sendSMS(phone) {
    const message = prompt('Enter SMS message to send:', 
        'Hello! This is CarRental. Regarding your rental request...');
    if (message) {
        alert(`SMS would be sent to ${phone}:\n\n${message}`);
    }
}

function refreshRequests() {
    loadRequests();
    showNotification('Requests refreshed', 'info');
}

function showNotification(message, type) {
    const notification = document.createElement('div');
    notification.className = `alert alert-${type} notification`;
    notification.innerHTML = `
        <i class="fas fa-${type === 'success' ? 'check-circle' : 'exclamation-circle'}"></i>
        <span>${message}</span>
        <button class="close-btn" onclick="this.parentElement.remove()">&times;</button>
    `;
    
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        z-index: 3000;
        min-width: 300px;
        animation: slideIn 0.3s ease;
    `;
    
    document.body.appendChild(notification);
    
    // Auto-remove after 5 seconds
    setTimeout(() => {
        if (notification.parentNode) {
            notification.remove();
        }
    }, 5000);
}

// Load requests on page load
document.addEventListener('DOMContentLoaded', loadRequests);

// Auto-refresh every 30 seconds
setInterval(loadRequests, 30000);

// Close modals when clicking outside
window.onclick = function(event) {
    if (event.target.classList.contains('modal')) {
        closeModal();
        closeDetailsModal();
    }
};

// Close modals with Escape key
document.addEventListener('keydown', function(event) {
    if (event.key === 'Escape') {
        closeModal();
        closeDetailsModal();
    }
});