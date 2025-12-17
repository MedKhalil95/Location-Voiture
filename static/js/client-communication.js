// ============================================
// CLIENT RENTAL STATUS MANAGEMENT
// ============================================

let currentRentalId = null;
let autoRefreshInterval = null;

class RentalStatusManager {
    constructor() {
        this.init();
    }

    init() {
        this.checkForExistingRental();
        this.setupEventListeners();
    }

    checkForExistingRental() {
        const urlParams = new URLSearchParams(window.location.search);
        const rentalId = urlParams.get('rental_id');
        
        if (rentalId) {
            this.showRentalStatus(rentalId);
            this.startAutoRefresh();
        }
    }

    setupEventListeners() {
        // Handle rental form submission
        const rentalForm = document.getElementById('rentalForm');
        if (rentalForm) {
            rentalForm.addEventListener('submit', (e) => this.handleRentalSubmit(e));
        }

        // Handle refresh button
        const refreshBtn = document.querySelector('.btn-refresh');
        if (refreshBtn) {
            refreshBtn.addEventListener('click', () => this.refreshStatus());
        }

        // Setup date validation
        this.setupDateValidation();
    }

    async handleRentalSubmit(e) {
        e.preventDefault();
        
        const form = e.target;
        const submitBtn = form.querySelector('button[type="submit"]');
        const originalText = submitBtn.innerHTML;
        
        try {
            // Disable form
            submitBtn.disabled = true;
            submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Processing...';
            
            // Get form data
            const formData = new FormData(form);
            const data = Object.fromEntries(formData.entries());
            
            // Add car ID if not in form
            if (!data.car_id && window.carId) {
                data.car_id = window.carId;
            }
            
            // Submit rental request
            const response = await fetch('/api/rent', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data)
            });
            
            const result = await response.json();
            
            if (result.success) {
                // Show success message
                this.showMessage('rentMessage', result.message, 'success');
                
                // Hide form and show status
                this.showRentalStatus(result.rental_id);
                
                // Update URL without reloading
                const newUrl = `${window.location.pathname}?rental_id=${result.rental_id}`;
                window.history.pushState({}, '', newUrl);
                
                // Start auto-refresh
                this.startAutoRefresh();
            } else {
                this.showMessage('rentMessage', result.error, 'error');
                submitBtn.disabled = false;
                submitBtn.innerHTML = originalText;
            }
        } catch (error) {
            console.error('Error submitting rental:', error);
            this.showMessage('rentMessage', 'Network error. Please try again.', 'error');
            submitBtn.disabled = false;
            submitBtn.innerHTML = originalText;
        }
    }

    async showRentalStatus(rentalId) {
        currentRentalId = rentalId;
        
        try {
            // Show loading state
            const statusSection = document.getElementById('rentalStatusSection');
            const rentalForm = document.getElementById('rentalForm');
            
            if (statusSection) statusSection.style.display = 'block';
            if (rentalForm) rentalForm.style.display = 'none';
            
            // Load rental details
            const rental = await this.fetchRentalDetails(rentalId);
            
            // Update UI
            this.updateRentalStatusUI(rental);
            
            // Load rental history
            await this.loadRentalHistory();
            
        } catch (error) {
            console.error('Error loading rental status:', error);
            this.showMessage('rentMessage', 'Failed to load rental status', 'error');
        }
    }

    async fetchRentalDetails(rentalId) {
        const response = await fetch(`/api/rental/${rentalId}`);
        if (!response.ok) throw new Error('Failed to fetch rental details');
        return await response.json();
    }

    updateRentalStatusUI(rental) {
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
                <button onclick="window.location.href='/'" class="btn-secondary">
                    <i class="fas fa-home"></i> Back to Home
                </button>
                ${rental.status === 'pending' ? `
                    <button onclick="rentalManager.refreshStatus()" class="btn-info">
                        <i class="fas fa-sync-alt"></i> Refresh Status
                    </button>
                ` : ''}
                <button onclick="window.location.href='/rent/${rental.car_id}'" class="btn-primary">
                    <i class="fas fa-plus"></i> Rent Another Car
                </button>
            </div>
        `;
    }

    async loadRentalHistory() {
        try {
            const response = await fetch('/api/my-rentals');
            if (!response.ok) throw new Error('Failed to load rental history');
            
            const rentals = await response.json();
            this.displayRentalHistory(rentals);
        } catch (error) {
            console.error('Error loading rental history:', error);
        }
    }

    displayRentalHistory(rentals) {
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
                    <p class="price">tnd${rental.total_price}</p>
                </div>
                ${rental.admin_notes ? '<i class="fas fa-comment has-message" title="Has admin message"></i>' : ''}
            </div>
        `).join('');
    }

    viewRental(rentalId) {
        window.location.href = `${window.location.pathname}?rental_id=${rentalId}`;
    }

    async refreshStatus() {
        if (!currentRentalId) return;
        
        try {
            const rental = await this.fetchRentalDetails(currentRentalId);
            this.updateRentalStatusUI(rental);
            this.showMessage('rentMessage', 'Status refreshed successfully', 'success');
        } catch (error) {
            console.error('Error refreshing status:', error);
            this.showMessage('rentMessage', 'Failed to refresh status', 'error');
        }
    }

    startAutoRefresh() {
        // Clear any existing interval
        if (autoRefreshInterval) {
            clearInterval(autoRefreshInterval);
        }
        
        // Refresh every 30 seconds for pending rentals
        autoRefreshInterval = setInterval(() => {
            if (currentRentalId) {
                this.refreshStatus();
            }
        }, 30000);
    }

    stopAutoRefresh() {
        if (autoRefreshInterval) {
            clearInterval(autoRefreshInterval);
            autoRefreshInterval = null;
        }
    }

    showMessage(elementId, message, type) {
        const element = document.getElementById(elementId);
        if (!element) return;

        const icon = type === 'success' ? 'check-circle' :
                    type === 'error' ? 'exclamation-circle' :
                    type === 'warning' ? 'exclamation-triangle' : 'info-circle';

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

    setupDateValidation() {
        const startDate = document.getElementById('start_date');
        const endDate = document.getElementById('end_date');
        const dailyRate = document.querySelector('.price-value')?.textContent?.replace('tnd', '') || 0;

        if (startDate && endDate) {
            // Set minimum dates
            const today = new Date().toISOString().split('T')[0];
            startDate.min = today;
            endDate.min = today;

            startDate.addEventListener('change', () => {
                endDate.min = startDate.value;
                if (endDate.value && endDate.value < startDate.value) {
                    endDate.value = startDate.value;
                }
                this.calculatePrice();
            });

            endDate.addEventListener('change', () => this.calculatePrice());
        }
    }

    calculatePrice() {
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
}

// ============================================
// ADMIN RENTAL MANAGEMENT
// ============================================

class AdminRentalManager {
    constructor() {
        this.currentRentalId = null;
        this.currentAction = null;
        this.init();
    }

    init() {
        this.loadPendingRequests();
        this.setupEventListeners();
        this.startAutoRefresh();
    }

    async loadPendingRequests() {
        try {
            this.showLoading(true);
            
            const response = await fetch('/api/admin/pending-rentals');
            if (response.status === 403) {
                window.location.href = '/admin/login';
                return;
            }
            
            const requests = await response.json();
            this.displayRequests(requests);
            this.updateStats(requests);
            
        } catch (error) {
            console.error('Error loading requests:', error);
            this.showError('Failed to load rental requests');
        } finally {
            this.showLoading(false);
        }
    }

    displayRequests(requests) {
        const container = document.getElementById('requestsContainer');
        const noRequests = document.getElementById('noRequests');
        
        if (!container) return;

        if (!requests || requests.length === 0) {
            container.innerHTML = '';
            if (noRequests) noRequests.style.display = 'block';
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
                        <button class="btn-info btn-sm" onclick="adminManager.showCustomerDetails(${request.id})">
                            <i class="fas fa-eye"></i> View Details
                        </button>
                        <div class="action-buttons">
                            <button class="btn-success" onclick="adminManager.showActionModal(${request.id}, 'approved', '${request.customer_phone}')">
                                <i class="fas fa-check"></i> Approve
                            </button>
                            <button class="btn-danger" onclick="adminManager.showActionModal(${request.id}, 'rejected', '${request.customer_phone}')">
                                <i class="fas fa-times"></i> Reject
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        `).join('');
    }

    updateStats(requests) {
        const pendingCount = requests.filter(r => r.status === 'pending').length;
        
        const pendingBadge = document.getElementById('pendingCount');
        if (pendingBadge) {
            pendingBadge.textContent = pendingCount;
            pendingBadge.className = `badge ${pendingCount > 0 ? '' : 'badge-success'}`;
        }
    }

    showActionModal(rentalId, action, customerPhone) {
        this.currentRentalId = rentalId;
        this.currentAction = action;
        
        const modal = document.getElementById('actionModal');
        if (!modal) {
            this.createActionModal();
        }
        
        const modalTitle = document.getElementById('modalTitle');
        const confirmBtn = document.getElementById('confirmBtn');
        const phoneDisplay = document.getElementById('customerPhoneDisplay');
        
        if (modalTitle) {
            modalTitle.textContent = action === 'approved' ? 'Approve Rental Request' : 'Reject Rental Request';
        }
        
        if (confirmBtn) {
            confirmBtn.textContent = action === 'approved' ? 'Approve Request' : 'Reject Request';
            confirmBtn.className = action === 'approved' ? 'btn btn-success' : 'btn btn-danger';
        }
        
        if (phoneDisplay) {
            phoneDisplay.textContent = customerPhone || 'Not available';
            phoneDisplay.innerHTML = `<a href="tel:${customerPhone}">${customerPhone || 'Not available'}</a>`;
        }
        
        // Clear notes
        const notesTextarea = document.getElementById('actionNotes');
        if (notesTextarea) notesTextarea.value = '';
        
        modal.style.display = 'flex';
    }

    async processRentalAction() {
        if (!this.currentRentalId || !this.currentAction) return;
        
        const notes = document.getElementById('actionNotes')?.value || '';
        
        try {
            const response = await fetch(`/api/admin/rentals/${this.currentRentalId}/status`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    status: this.currentAction,
                    notes: notes
                })
            });
            
            const result = await response.json();
            
            if (result.success) {
                this.showNotification(result.message, 'success');
                this.closeModal();
                
                // Remove the request card
                const card = document.querySelector(`.request-card[data-rental-id="${this.currentRentalId}"]`);
                if (card) {
                    card.style.opacity = '0.5';
                    setTimeout(() => card.remove(), 300);
                }
                
                // Reload requests
                await this.loadPendingRequests();
                
            } else {
                this.showNotification(result.error || 'Error processing request', 'error');
            }
        } catch (error) {
            console.error('Error processing rental action:', error);
            this.showNotification('An error occurred while processing the request', 'error');
        }
    }

    showCustomerDetails(rentalId) {
        const requestElement = document.querySelector(`.request-card[data-rental-id="${rentalId}"]`);
        if (!requestElement) return;

        const customerInfo = requestElement.querySelector('.customer-info')?.innerHTML;
        const carInfo = requestElement.querySelector('.car-info-row')?.innerHTML;
        
        const modalContent = `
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
                        <a href="tel:${this.getPhoneFromElement(requestElement)}" class="btn btn-primary">
                            <i class="fas fa-phone"></i> Call Now
                        </a>
                        <button class="btn btn-info" onclick="adminManager.sendSMS('${this.getPhoneFromElement(requestElement)}')">
                            <i class="fas fa-sms"></i> Send SMS
                        </button>
                    </div>
                </div>
            </div>
        `;
        
        this.showDetailsModal('Customer Details', modalContent);
    }

    getPhoneFromElement(element) {
        const phoneLink = element.querySelector('.phone-link');
        return phoneLink ? phoneLink.textContent : '';
    }

    showDetailsModal(title, content) {
        let modal = document.getElementById('detailsModal');
        if (!modal) {
            modal = document.createElement('div');
            modal.id = 'detailsModal';
            modal.className = 'modal';
            modal.innerHTML = `
                <div class="modal-content">
                    <div class="modal-header">
                        <h3>${title}</h3>
                        <button class="close-btn" onclick="adminManager.closeDetailsModal()">&times;</button>
                    </div>
                    <div class="modal-body" id="detailsModalBody"></div>
                    <div class="modal-actions">
                        <button class="btn btn-secondary" onclick="adminManager.closeDetailsModal()">Close</button>
                    </div>
                </div>
            `;
            document.body.appendChild(modal);
        }
        
        document.getElementById('detailsModalBody').innerHTML = content;
        modal.style.display = 'flex';
    }

    closeDetailsModal() {
        const modal = document.getElementById('detailsModal');
        if (modal) modal.style.display = 'none';
    }

    closeModal() {
        const modal = document.getElementById('actionModal');
        if (modal) modal.style.display = 'none';
        this.currentRentalId = null;
        this.currentAction = null;
    }

    sendSMS(phone) {
        const message = prompt('Enter SMS message to send:', 
            'Hello! This is CarRental. Regarding your rental request...');
        if (message) {
            alert(`SMS would be sent to ${phone}:\n\n${message}`);
            // In production, integrate with SMS API
        }
    }

    showLoading(show) {
        const loading = document.getElementById('loadingRequests');
        if (loading) loading.style.display = show ? 'block' : 'none';
    }

    showError(message) {
        const container = document.getElementById('requestsContainer');
        if (container) {
            container.innerHTML = `
                <div class="alert alert-error">
                    <i class="fas fa-exclamation-circle"></i>
                    <span>${message}</span>
                </div>
            `;
        }
    }

    showNotification(message, type) {
        // Create notification element
        const notification = document.createElement('div');
        notification.className = `alert alert-${type} notification`;
        notification.innerHTML = `
            <i class="fas fa-${type === 'success' ? 'check-circle' : 'exclamation-circle'}"></i>
            <span>${message}</span>
            <button class="close-btn" onclick="this.parentElement.remove()">&times;</button>
        `;
        
        // Style for notification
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

    startAutoRefresh() {
        // Refresh every 30 seconds
        setInterval(() => {
            this.loadPendingRequests();
        }, 30000);
    }

    setupEventListeners() {
        // Close modal when clicking outside
        document.addEventListener('click', (e) => {
            if (e.target.classList.contains('modal')) {
                this.closeModal();
                this.closeDetailsModal();
            }
        });

        // Escape key to close modals
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                this.closeModal();
                this.closeDetailsModal();
            }
        });
    }

    createActionModal() {
        const modalHTML = `
            <div class="modal" id="actionModal">
                <div class="modal-content">
                    <div class="modal-header">
                        <h3 id="modalTitle">Process Request</h3>
                        <button class="close-btn" onclick="adminManager.closeModal()">&times;</button>
                    </div>
                    <div class="modal-body">
                        <div class="form-group">
                            <label for="actionNotes"><i class="fas fa-sticky-note"></i> Admin Notes (optional):</label>
                            <textarea id="actionNotes" rows="4" 
                                      placeholder="Add any notes or instructions for this rental..." 
                                      class="form-control"></textarea>
                        </div>
                        <div class="form-group">
                            <label><i class="fas fa-phone"></i> Call Customer:</label>
                            <p id="customerPhoneDisplay" class="phone-number"></p>
                        </div>
                    </div>
                    <div class="modal-actions">
                        <button class="btn btn-secondary" onclick="adminManager.closeModal()">
                            <i class="fas fa-times"></i> Cancel
                        </button>
                        <button class="btn" id="confirmBtn" onclick="adminManager.processRentalAction()">
                            Process
                        </button>
                    </div>
                </div>
            </div>
        `;
        
        document.body.insertAdjacentHTML('beforeend', modalHTML);
    }
}

// ============================================
// INITIALIZATION
// ============================================

// Initialize client rental manager
let rentalManager;
if (document.getElementById('rentalForm') || document.getElementById('rentalStatusSection')) {
    rentalManager = new RentalStatusManager();
}

// Initialize admin rental manager
let adminManager;
if (document.getElementById('requestsContainer')) {
    adminManager = new AdminRentalManager();
}

// Global functions for HTML onclick handlers
function showActionModal(rentalId, action, phone) {
    if (adminManager) adminManager.showActionModal(rentalId, action, phone);
}

function processRentalAction() {
    if (adminManager) adminManager.processRentalAction();
}

function closeModal() {
    if (adminManager) adminManager.closeModal();
}

function showCustomerDetails(rentalId) {
    if (adminManager) adminManager.showCustomerDetails(rentalId);
}

function refreshRequests() {
    if (adminManager) adminManager.loadPendingRequests();
}

// Export for use in HTML
window.rentalManager = rentalManager;
window.adminManager = adminManager;