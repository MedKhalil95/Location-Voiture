
function buildAdminPriceHtml(r) {
    const orig = Number(r.original_price ?? r.total_price ?? 0);
    const total = Number(r.total_price ?? 0);
    const rate = Number(r.discount_rate ?? 0);
    const hasDiscount = rate > 0 && orig > total;
    const badge = rate > 0
        ? `<span class="discount-badge">-${rate}%</span>`
        : `<span class="discount-badge rate-zero">0%</span>`;
    const priceLine = hasDiscount
        ? `<span class="price-old">${orig.toFixed(2)} DT</span> <strong class="price-new">${total.toFixed(2)} DT</strong> ${badge}`
        : `<strong>${total.toFixed(2)} DT</strong> ${badge}`;
    const overrideTag = r.admin_price_override != null
        ? `<span class="admin-override-tag">Admin price</span>`
        : '';
    return `
        <p><i class="fas fa-tag"></i> Total: <span class="price-stack">${priceLine}</span> ${overrideTag}</p>
        <div class="admin-final-price-box">
            <label for="final-price-${r.id}">Final Price (DT):</label>
            <input type="number" id="final-price-${r.id}" class="admin-final-price-input" min="0" step="0.5" value="${total.toFixed(2)}">
            <button type="button" class="btn btn-primary btn-sm" onclick="saveFinalRentalPrice(${r.id})">
                <i class="fas fa-check"></i> Save Price
            </button>
        </div>
    `;
}

async function saveFinalRentalPrice(rentalId) {
    const input = document.getElementById(`final-price-${rentalId}`);
    if (!input) return;
    const finalPrice = parseFloat(input.value);
    if (isNaN(finalPrice) || finalPrice < 0) {
        alert('Please enter a valid non-negative price.');
        return;
    }
    try {
        const res = await fetch(`/api/admin/rentals/${rentalId}/price`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ total_price: finalPrice })
        });
        const data = await res.json();
        if (data.success) {
            if (typeof showNotification === 'function') {
                showNotification(data.message, 'success');
            } else {
                alert(data.message);
            }
            if (typeof loadPendingRequests === 'function') loadPendingRequests();
            if (typeof loadAllRentals === 'function') loadAllRentals();
        } else {
            alert(data.error || 'Could not update price');
        }
    } catch (e) {
        alert('Network error updating final price');
    }
}

// static/js/admin-rental-requests.js
let currentRentalId = null;
let currentAction = null;
let currentCustomerPhone = null;

async function loadRequests() {
    try {
        console.log('🔍 Loading pending rental requests...');
        const loadingElement = document.getElementById('loadingRequests');
        if (loadingElement) loadingElement.style.display = 'block';
        
        const response = await fetch('/api/admin/pending-rentals');
        
        console.log(`📊 Response status: ${response.status}`);
        
        if (response.status === 403) {
            console.log('⚠️ Not authorized, redirecting to admin login');
            window.location.href = '/admin/login';
            return;
        }
        
        if (!response.ok) {
            const errorText = await response.text();
            console.error('❌ Server error:', errorText);
            throw new Error(`Failed to load requests: ${response.status}`);
        }
        
        const contentType = response.headers.get('content-type');
        if (!contentType || !contentType.includes('application/json')) {
            const text = await response.text();
            console.error('❌ Response is not JSON:', text.substring(0, 200));
            throw new Error('Server returned HTML instead of JSON. Check server logs.');
        }
        
        const requests = await response.json();
        console.log(`✅ Requests loaded: ${requests.length} pending rentals`);
        
        displayRequests(requests);
        updateStats(requests);
        
    } catch (error) {
        console.error('❌ Error loading requests:', error);
        
        const loadingElement = document.getElementById('loadingRequests');
        if (loadingElement) {
            loadingElement.innerHTML = `
                <div class="alert alert-error">
                    <i class="fas fa-exclamation-triangle"></i>
                    <div>
                        <p><strong>Failed to load rental requests</strong></p>
                        <p>${error.message}</p>
                        <div class="mt-20">
                            <button onclick="loadRequests()" class="btn btn-info">
                                <i class="fas fa-sync-alt"></i> Retry
                            </button>
                            <button onclick="checkAdminLogin()" class="btn btn-warning">
                                <i class="fas fa-sign-in-alt"></i> Check Admin Login
                            </button>
                        </div>
                    </div>
                </div>
            `;
        }
        
        showNotification(`Error: ${error.message}`, 'error');
    } finally {
        const loadingElement = document.getElementById('loadingRequests');
        if (loadingElement) loadingElement.style.display = 'none';
    }
}

function checkAdminLogin() {
    fetch('/api/admin/pending-rentals')
        .then(response => {
            if (response.status === 403) {
                alert('You are not logged in as admin. Redirecting to admin login page.');
                window.location.href = '/admin/login';
            } else {
                alert(`Server responded with status: ${response.status}. Check console for details.`);
            }
        })
        .catch(error => {
            alert(`Error: ${error.message}`);
        });
}

function displayRequests(requests) {
    const container = document.getElementById('requestsContainer');
    const noRequests = document.getElementById('noRequests');
    
    if (!container) {
        console.error('❌ requestsContainer element not found');
        return;
    }
    
    // Update pending count badge
    const pendingBadge = document.getElementById('pendingBadge');
    if (pendingBadge) {
        pendingBadge.textContent = requests.length;
        pendingBadge.className = `badge ${requests.length > 0 ? 'badge-warning' : 'badge-success'}`;
    }
    
    if (!requests || requests.length === 0) {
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
                        <img src="${request.car_image || '/static/images/default-car.jpg'}" 
                             alt="${request.car}" 
                             class="car-thumbnail"
                             onerror="this.src='/static/images/default-car.jpg'">
                        <div>
                            <h5>${request.car}</h5>
                            <p><i class="far fa-calendar"></i> ${request.start_date} to ${request.end_date} (${request.days} days)</p>
                            ${buildAdminPriceHtml(request)}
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
                                ${request.customer_phone !== 'Not provided' ? `
                                    <a href="tel:${request.customer_phone}" class="phone-link">
                                        ${request.customer_phone}
                                    </a>
                                ` : '<span>Not provided</span>'}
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

function updateStats(requests) {
    const pendingCount = document.getElementById('pendingCount');
    const totalRequests = document.getElementById('totalRequests');
    
    if (pendingCount) {
        pendingCount.textContent = requests.length;
    }
    
    if (totalRequests) {
        // We'll need to fetch all rentals for total count
        // For now, just show pending count + 5 (placeholder)
        totalRequests.textContent = requests.length + 5;
    }
}

async function showCustomerDetails(rentalId) {
    try {
        const response = await fetch(`/api/rental/${rentalId}`);
        if (!response.ok) {
            throw new Error('Failed to load rental details');
        }
        
        const rental = await response.json();
        
        document.getElementById('detailsModalTitle').textContent = `Customer Details - Request #${rentalId}`;
        document.getElementById('detailsModalBody').innerHTML = `
            <div class="customer-details-modal">
                <div class="request-section">
                    <h4><i class="fas fa-car"></i> Car Information</h4>
                    <div class="car-info-row">
                        <img src="${rental.car_image || '/static/images/default-car.jpg'}" 
                             alt="${rental.car}" 
                             class="car-thumbnail">
                        <div>
                            <h5>${rental.car}</h5>
                            <p><i class="far fa-calendar"></i> ${rental.start_date} to ${rental.end_date} (${rental.days} days)</p>
                            ${buildAdminPriceHtml(rental)}
                        </div>
                    </div>
                </div>
                <div class="request-section">
                    <h4><i class="fas fa-user"></i> Customer Details</h4>
                    <div class="customer-info">
                        <div class="info-item">
                            <i class="fas fa-user-circle"></i>
                            <div>
                                <strong>Name:</strong>
                                <span>${rental.customer_name}</span>
                            </div>
                        </div>
                        <div class="info-item">
                            <i class="fas fa-phone"></i>
                            <div>
                                <strong>Phone:</strong>
                                <span>${rental.customer_phone}</span>
                            </div>
                        </div>
                        <div class="info-item">
                            <i class="fas fa-map-marker-alt"></i>
                            <div>
                                <strong>Pickup Location:</strong>
                                <span>${rental.pickup_location}</span>
                            </div>
                        </div>
                        <div class="info-item">
                            <i class="fas fa-home"></i>
                            <div>
                                <strong>Address:</strong>
                                <span>${rental.customer_address}</span>
                            </div>
                        </div>
                    </div>
                </div>
                ${rental.customer_phone && rental.customer_phone !== 'Not provided' ? `
                    <div class="request-section">
                        <h4><i class="fas fa-phone-alt"></i> Contact Customer</h4>
                        <div class="d-flex gap-10">
                            <a href="tel:${rental.customer_phone}" class="btn btn-primary">
                                <i class="fas fa-phone"></i> Call Now
                            </a>
                            <button class="btn btn-info" onclick="sendSMS('${rental.customer_phone}')">
                                <i class="fas fa-sms"></i> Send SMS
                            </button>
                        </div>
                    </div>
                ` : ''}
            </div>
        `;
        
        document.getElementById('detailsModal').style.display = 'flex';
    } catch (error) {
        console.error('Error:', error);
        showNotification('Failed to load customer details', 'error');
    }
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
        phone && phone !== 'Not provided' ? `<a href="tel:${phone}">${phone}</a>` : 'Not available';
    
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
    if (!currentRentalId || !currentAction) {
        showNotification('No rental selected', 'error');
        return;
    }
    
    const notes = document.getElementById('actionNotes').value || '';
    
    try {
        console.log(`📝 Processing rental ${currentRentalId} with action: ${currentAction}`);
        
        const response = await fetch(`/api/admin/rentals/${currentRentalId}/status`, {
            method: 'PUT',
            headers: { 
                'Content-Type': 'application/json',
                'Accept': 'application/json'
            },
            body: JSON.stringify({ 
                status: currentAction, 
                notes: notes 
            })
        });
        
        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`Server error: ${response.status} - ${errorText}`);
        }
        
        const result = await response.json();
        
        if (result.success) {
            showNotification(result.message, 'success');
            closeModal();
            
            // Remove the request card with animation
            const card = document.querySelector(`.request-card[data-rental-id="${currentRentalId}"]`);
            if (card) {
                card.style.opacity = '0.5';
                card.style.transform = 'scale(0.95)';
                setTimeout(() => card.remove(), 300);
            }
            
            // Update stats
            setTimeout(loadRequests, 500);
            
        } else {
            showNotification(result.error || 'Error processing request', 'error');
        }
    } catch (error) {
        console.error('❌ Error:', error);
        showNotification('An error occurred while processing the request: ' + error.message, 'error');
    }
}

function sendSMS(phone) {
    if (!phone || phone === 'Not provided') {
        alert('No phone number available');
        return;
    }
    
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
    // Remove existing notifications
    document.querySelectorAll('.notification').forEach(n => n.remove());
    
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
document.addEventListener('DOMContentLoaded', function() {
    console.log('📋 Admin rental requests page loaded');
    loadRequests();
});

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

// Export functions for use in other scripts
window.refreshRequests = refreshRequests;
window.showActionModal = showActionModal;
window.processRentalAction = processRentalAction;
window.closeModal = closeModal;
window.loadRequests = loadRequests;