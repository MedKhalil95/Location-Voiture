let currentRentalId = null;
let currentAction = null;

async function loadPendingRentals() {
    try {
        const response = await fetch('/api/admin/pending-rentals');
        
        if (response.status === 403) {
            window.location.href = '/';
            return;
        }
        
        const rentals = await response.json();
        displayRentalRequests(rentals);
        updateStats(rentals);
        
        // Update notification badge
        document.getElementById('pendingCount').textContent = rentals.length;
    } catch (error) {
        console.error('Error loading rental requests:', error);
    }
}

function displayRentalRequests(rentals) {
    const container = document.getElementById('requestsContainer');
    const loading = document.getElementById('loadingRequests');
    const noData = document.getElementById('noRequests');
    
    if (loading) loading.style.display = 'none';
    
    if (!rentals || rentals.length === 0) {
        container.innerHTML = '';
        noData.style.display = 'block';
        return;
    }
    
    noData.style.display = 'none';
    
    container.innerHTML = rentals.map(rental => `
        <div class="request-card" id="rental-${rental.id}">
            <div class="request-header">
                <div class="request-id">Request #${rental.id}</div>
                <div class="request-date">${rental.created_at}</div>
            </div>
            
            <div class="request-body">
                <div class="user-info">
                    <div class="user-avatar">
                        ${rental.user.charAt(0).toUpperCase()}
                    </div>
                    <div class="user-details">
                        <h4>${rental.user}</h4>
                        <div class="user-email">${rental.user_email}</div>
                    </div>
                </div>
                
                <div class="car-info">
                    <img src="${rental.car_image}" alt="${rental.car}" class="car-image-small">
                    <div class="car-details">
                        <h4>${rental.car}</h4>
                        <p>${rental.days} day${rental.days > 1 ? 's' : ''} rental</p>
                    </div>
                </div>
                
                <div class="rental-dates">
                    <div class="date-box">
                        <div class="date-label">Start Date</div>
                        <div class="date-value">${rental.start_date}</div>
                    </div>
                    <div class="date-box">
                        <div class="date-label">End Date</div>
                        <div class="date-value">${rental.end_date}</div>
                    </div>
                </div>
            </div>
            
            <div class="request-footer">
                <div class="price-tag">$${rental.total_price}</div>
                <div class="action-buttons">
                    <button class="btn-approve" onclick="showActionModal(${rental.id}, 'approved')">
                        <i class="fas fa-check"></i> Approve
                    </button>
                    <button class="btn-reject" onclick="showActionModal(${rental.id}, 'rejected')">
                        <i class="fas fa-times"></i> Reject
                    </button>
                </div>
            </div>
        </div>
    `).join('');
}

function updateStats(rentals) {
    // Count by status
    const pending = rentals.filter(r => r.status === 'pending').length;
    const approved = rentals.filter(r => r.status === 'approved').length;
    const rejected = rentals.filter(r => r.status === 'rejected').length;
    
    document.getElementById('pendingCount').textContent = pending;
    document.getElementById('approvedCount').textContent = approved;
    document.getElementById('rejectedCount').textContent = rejected;
}

function showActionModal(rentalId, action) {
    currentRentalId = rentalId;
    currentAction = action;
    
    const modal = document.getElementById('actionModal');
    if (!modal) {
        createModal();
    }
    
    document.getElementById('actionModal').style.display = 'flex';
    document.getElementById('modalTitle').textContent = 
        action === 'approved' ? 'Approve Rental Request' : 'Reject Rental Request';
    document.getElementById('actionNotes').value = '';
    document.getElementById('confirmBtn').textContent = 
        action === 'approved' ? 'Approve' : 'Reject';
    document.getElementById('confirmBtn').className = 
        action === 'approved' ? 'btn-approve' : 'btn-reject';
}

function createModal() {
    const modalHTML = `
        <div class="modal" id="actionModal">
            <div class="modal-content">
                <h3 id="modalTitle"></h3>
                <div class="form-group">
                    <label for="actionNotes">Notes (Optional):</label>
                    <textarea id="actionNotes" placeholder="Add any notes for the user..."></textarea>
                </div>
                <div class="modal-actions">
                    <button onclick="closeModal()" class="btn-cancel">Cancel</button>
                    <button onclick="processRentalAction()" class="btn-confirm" id="confirmBtn"></button>
                </div>
            </div>
        </div>
    `;
    
    document.body.insertAdjacentHTML('beforeend', modalHTML);
    
    // Add modal styles if not in CSS
    const style = document.createElement('style');
    style.textContent = `
        .btn-cancel {
            background: #6c757d;
            color: white;
            border: none;
            padding: 8px 15px;
            border-radius: 5px;
            cursor: pointer;
        }
        
        .btn-cancel:hover {
            background: #5a6268;
        }
    `;
    document.head.appendChild(style);
}

function closeModal() {
    document.getElementById('actionModal').style.display = 'none';
    currentRentalId = null;
    currentAction = null;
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
            alert(result.message);
            
            // Remove the request card
            const card = document.getElementById(`rental-${currentRentalId}`);
            if (card) {
                card.style.opacity = '0.5';
                setTimeout(() => card.remove(), 300);
            }
            
            closeModal();
            
            // Update stats
            loadPendingRentals();
        } else {
            alert('Error: ' + result.error);
        }
    } catch (error) {
        alert('An error occurred while processing the request');
        console.error('Error:', error);
    }
}

function refreshRequests() {
    const loading = document.getElementById('loadingRequests');
    if (loading) loading.style.display = 'block';
    
    loadPendingRentals();
}

// Close modal when clicking outside
document.addEventListener('click', function(event) {
    const modal = document.getElementById('actionModal');
    if (modal && event.target === modal) {
        closeModal();
    }
});