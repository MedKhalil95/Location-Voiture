// static/js/rent-notifications.js
class RentalNotificationSystem {
    constructor() {
        this.currentRentalId = null;
        this.pollingInterval = null;
        this.soundEnabled = true;
        this.init();
    }
    
    init() {
        console.log('🔔 Initializing rental notification system');
        
        // Check for rental_id in URL
        const urlParams = new URLSearchParams(window.location.search);
        this.currentRentalId = urlParams.get('rental_id');
        
        if (this.currentRentalId) {
            this.startPolling();
            this.showRentalStatus(this.currentRentalId);
        }
        
        // Listen for form submission
        this.setupFormListeners();
        
        // Check for existing rentals
        this.checkExistingRentals();
    }
    
    setupFormListeners() {
        const form = document.getElementById('rentalForm');
        if (!form) return;
        
        form.addEventListener('submit', (e) => {
            e.preventDefault();
            
            // Store form data before submission
            const formData = new FormData(form);
            this.formData = Object.fromEntries(formData.entries());
            
            // Show loading state
            this.showLoading('Submitting rental request...');
        });
    }
    
    async showRentalStatus(rentalId) {
        try {
            const response = await fetch(`/api/rental/${rentalId}`);
            if (!response.ok) throw new Error('Failed to load rental status');
            
            const rental = await response.json();
            this.displayRentalStatus(rental);
            
            // Check for status changes
            this.checkStatusChange(rental);
            
        } catch (error) {
            console.error('Error loading rental status:', error);
            this.showError('Failed to load rental status');
        }
    }
    
    displayRentalStatus(rental) {
        // Hide form, show status
        const form = document.getElementById('rentalForm');
        const statusSection = document.getElementById('rentalStatusSection') || this.createStatusSection();
        
        if (form) form.style.display = 'none';
        if (statusSection) statusSection.style.display = 'block';
        
        const hasAdminNotes = rental.admin_notes && rental.admin_notes.trim().length > 0;
        
        let statusHtml = `
            <div class="rental-status-card status-${rental.status}">
                <div class="status-header">
                    <h3><i class="fas fa-receipt"></i> Rental Request #${rental.id}</h3>
                    <span class="status-badge status-${rental.status}">
                        <i class="fas fa-${this.getStatusIcon(rental.status)}"></i>
                        ${rental.status.toUpperCase()}
                    </span>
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
                            <strong>Dates:</strong>
                            <span>${rental.start_date} to ${rental.end_date} (${rental.days} days)</span>
                        </div>
                    </div>
                    
                    <div class="status-item">
                        <i class="fas fa-dollar-sign"></i>
                        <div>
                            <strong>Total:</strong>
                            <span>$${rental.total_price}</span>
                        </div>
                    </div>
                    
                    <div class="status-item">
                        <i class="fas fa-map-marker-alt"></i>
                        <div>
                            <strong>Pickup:</strong>
                            <span>${rental.pickup_location}</span>
                        </div>
                    </div>
        `;
        
        if (hasAdminNotes) {
            statusHtml += `
                <div class="admin-message-box">
                    <h4><i class="fas fa-comment-alt"></i> Message from Admin</h4>
                    <div class="message-content">
                        ${rental.admin_notes}
                    </div>
                </div>
            `;
        }
        
        statusHtml += `
                </div>
                
                <div class="status-footer">
                    <div class="status-actions">
        `;
        
        if (rental.status === 'pending') {
            statusHtml += `
                <button class="btn btn-warning" onclick="this.parentElement.querySelector('.refreshing').style.display='inline'; setTimeout(() => location.reload(), 1000)">
                    <i class="fas fa-sync-alt"></i> Refresh Status
                    <span class="refreshing" style="display:none; margin-left:5px"><i class="fas fa-spinner fa-spin"></i></span>
                </button>
            `;
        }
        
        if (rental.can_cancel) {
            statusHtml += `
                <button class="btn btn-danger" onclick="if(confirm('Cancel this rental?')) { fetch('/api/rental/${rental.id}', {method: 'DELETE'}).then(() => location.reload()) }">
                    <i class="fas fa-times"></i> Cancel Request
                </button>
            `;
        }
        
        statusHtml += `
                        <a href="/my-rentals" class="btn btn-info">
                            <i class="fas fa-history"></i> View All Rentals
                        </a>
                        
                        <a href="/" class="btn btn-secondary">
                            <i class="fas fa-home"></i> Back to Home
                        </a>
                    </div>
                </div>
            </div>
        `;
        
        statusSection.innerHTML = statusHtml;
        
        // Add notification if just approved/rejected
        if (rental.status === 'approved' || rental.status === 'rejected') {
            this.showStatusNotification(rental);
        }
    }
    
    showStatusNotification(rental) {
        let message = '';
        let type = 'info';
        
        switch(rental.status) {
            case 'approved':
                message = `🎉 Your rental request has been approved!`;
                if (rental.admin_notes) {
                    message += `\n\nAdmin message: ${rental.admin_notes}`;
                }
                type = 'success';
                break;
                
            case 'rejected':
                message = `❌ Your rental request has been rejected.`;
                if (rental.admin_notes) {
                    message += `\n\nReason: ${rental.admin_notes}`;
                }
                type = 'error';
                break;
        }
        
        if (message) {
            this.showToast(message, type, 10000); // Show for 10 seconds
            this.playSound(type);
        }
    }
    
    checkStatusChange(rental) {
        const lastStatus = localStorage.getItem(`rental_${rental.id}_status`);
        const lastNotes = localStorage.getItem(`rental_${rental.id}_notes`);
        
        if (lastStatus && (lastStatus !== rental.status || lastNotes !== rental.admin_notes)) {
            // Status changed - show notification
            this.showStatusNotification(rental);
        }
        
        // Update localStorage
        localStorage.setItem(`rental_${rental.id}_status`, rental.status);
        localStorage.setItem(`rental_${rental.id}_notes`, rental.admin_notes || '');
    }
    
    startPolling() {
        if (this.pollingInterval) {
            clearInterval(this.pollingInterval);
        }
        
        this.pollingInterval = setInterval(() => {
            if (this.currentRentalId) {
                this.showRentalStatus(this.currentRentalId);
            }
        }, 15000); // Poll every 15 seconds
    }
    
    async checkExistingRentals() {
        try {
            const response = await fetch('/api/user/rentals');
            if (!response.ok) return;
            
            const rentals = await response.json();
            
            // Check for any rental that needs attention
            const recentRental = rentals.find(r => 
                r.status === 'approved' || r.status === 'rejected'
            );
            
            if (recentRental) {
                this.showRecentRentalNotification(recentRental);
            }
        } catch (error) {
            console.error('Error checking existing rentals:', error);
        }
    }
    
    showRecentRentalNotification(rental) {
        const notificationId = `rental-notification-${rental.id}`;
        
        // Check if we've already shown this notification
        if (localStorage.getItem(notificationId)) return;
        
        let message = '';
        let type = 'info';
        
        switch(rental.status) {
            case 'approved':
                message = `Your rental for ${rental.car} has been approved!`;
                type = 'success';
                break;
                
            case 'rejected':
                message = `Your rental for ${rental.car} was rejected.`;
                type = 'error';
                break;
        }
        
        if (message) {
            this.showToast(`${message} Click here to view details.`, type, 10000, () => {
                window.location.href = `/my-rentals`;
            });
            
            localStorage.setItem(notificationId, 'shown');
        }
    }
    
    // UI Helper Methods
    showToast(message, type = 'info', duration = 5000, onClick = null) {
        const toast = document.createElement('div');
        toast.className = `toast toast-${type}`;
        toast.innerHTML = `
            <div class="toast-content">
                <i class="fas fa-${this.getToastIcon(type)}"></i>
                <span>${message}</span>
                <button class="toast-close" onclick="this.parentElement.parentElement.remove()">&times;</button>
            </div>
        `;
        
        toast.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            z-index: 9999;
            min-width: 300px;
            max-width: 400px;
            animation: toastSlideIn 0.3s ease;
            cursor: ${onClick ? 'pointer' : 'default'};
        `;
        
        if (onClick) {
            toast.addEventListener('click', onClick);
        }
        
        document.body.appendChild(toast);
        
        // Add toast styles if not present
        this.addToastStyles();
        
        // Auto-remove
        setTimeout(() => {
            if (toast.parentNode) {
                toast.remove();
            }
        }, duration);
    }
    
    showLoading(message) {
        // Create loading overlay
        let overlay = document.getElementById('loading-overlay');
        if (!overlay) {
            overlay = document.createElement('div');
            overlay.id = 'loading-overlay';
            overlay.innerHTML = `
                <div class="loading-content">
                    <i class="fas fa-spinner fa-spin"></i>
                    <p>${message}</p>
                </div>
            `;
            document.body.appendChild(overlay);
        }
        
        overlay.style.display = 'flex';
    }
    
    hideLoading() {
        const overlay = document.getElementById('loading-overlay');
        if (overlay) {
            overlay.style.display = 'none';
        }
    }
    
    showError(message) {
        this.showToast(message, 'error', 10000);
    }
    
    getStatusIcon(status) {
        switch(status) {
            case 'pending': return 'clock';
            case 'approved': return 'check-circle';
            case 'rejected': return 'times-circle';
            case 'completed': return 'check-double';
            case 'cancelled': return 'ban';
            default: return 'info-circle';
        }
    }
    
    getToastIcon(type) {
        switch(type) {
            case 'success': return 'check-circle';
            case 'error': return 'exclamation-circle';
            case 'warning': return 'exclamation-triangle';
            default: return 'info-circle';
        }
    }
    
    playSound(type) {
        if (!this.soundEnabled) return;
        
        try {
            // Simple beep sounds
            const audioContext = new (window.AudioContext || window.webkitAudioContext)();
            const oscillator = audioContext.createOscillator();
            const gainNode = audioContext.createGain();
            
            oscillator.connect(gainNode);
            gainNode.connect(audioContext.destination);
            
            oscillator.frequency.value = type === 'success' ? 800 : 400;
            oscillator.type = 'sine';
            
            gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5);
            
            oscillator.start(audioContext.currentTime);
            oscillator.stop(audioContext.currentTime + 0.5);
        } catch (e) {
            // Audio not supported
        }
    }
    
    createStatusSection() {
        const container = document.querySelector('.container');
        if (!container) return null;
        
        const statusSection = document.createElement('div');
        statusSection.id = 'rentalStatusSection';
        statusSection.style.display = 'none';
        container.appendChild(statusSection);
        
        return statusSection;
    }
    
    addToastStyles() {
        if (!document.getElementById('toast-styles')) {
            const style = document.createElement('style');
            style.id = 'toast-styles';
            style.textContent = `
                .toast {
                    background: white;
                    border-radius: 8px;
                    box-shadow: 0 5px 20px rgba(0,0,0,0.2);
                    overflow: hidden;
                    border-left: 4px solid #007bff;
                }
                
                .toast-success {
                    border-left-color: #28a745;
                    background: linear-gradient(to right, #d4edda, white);
                }
                
                .toast-error {
                    border-left-color: #dc3545;
                    background: linear-gradient(to right, #f8d7da, white);
                }
                
                .toast-warning {
                    border-left-color: #ffc107;
                    background: linear-gradient(to right, #fff3cd, white);
                }
                
                .toast-info {
                    border-left-color: #17a2b8;
                    background: linear-gradient(to right, #d1ecf1, white);
                }
                
                .toast-content {
                    padding: 15px 20px;
                    display: flex;
                    align-items: flex-start;
                    gap: 15px;
                }
                
                .toast-content i {
                    font-size: 1.2em;
                    margin-top: 2px;
                }
                
                .toast-content span {
                    flex: 1;
                    line-height: 1.5;
                }
                
                .toast-close {
                    background: none;
                    border: none;
                    font-size: 1.5em;
                    cursor: pointer;
                    color: #6c757d;
                    padding: 0;
                    line-height: 1;
                }
                
                .toast-close:hover {
                    color: #343a40;
                }
                
                @keyframes toastSlideIn {
                    from {
                        transform: translateX(100%);
                        opacity: 0;
                    }
                    to {
                        transform: translateX(0);
                        opacity: 1;
                    }
                }
                
                #loading-overlay {
                    position: fixed;
                    top: 0;
                    left: 0;
                    width: 100%;
                    height: 100%;
                    background: rgba(0,0,0,0.7);
                    z-index: 9999;
                    display: none;
                    align-items: center;
                    justify-content: center;
                }
                
                .loading-content {
                    background: white;
                    padding: 30px;
                    border-radius: 10px;
                    text-align: center;
                    box-shadow: 0 10px 30px rgba(0,0,0,0.3);
                }
                
                .loading-content i {
                    font-size: 3em;
                    color: #007bff;
                    margin-bottom: 15px;
                }
                
                .loading-content p {
                    margin: 0;
                    color: #343a40;
                    font-size: 1.1em;
                }
                
                .rental-status-card {
                    background: white;
                    border-radius: 10px;
                    box-shadow: 0 5px 20px rgba(0,0,0,0.1);
                    overflow: hidden;
                    margin: 20px 0;
                }
                
                .status-header {
                    padding: 20px;
                    background: #f8f9fa;
                    border-bottom: 1px solid #e0e0e0;
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                }
                
                .status-header h3 {
                    margin: 0;
                    color: #343a40;
                }
                
                .status-body {
                    padding: 20px;
                }
                
                .status-item {
                    display: flex;
                    align-items: center;
                    gap: 15px;
                    margin-bottom: 15px;
                    padding-bottom: 15px;
                    border-bottom: 1px solid #f0f0f0;
                }
                
                .status-item:last-child {
                    border-bottom: none;
                    margin-bottom: 0;
                    padding-bottom: 0;
                }
                
                .status-item i {
                    color: #007bff;
                    font-size: 1.2em;
                    width: 24px;
                    text-align: center;
                }
                
                .status-item strong {
                    display: block;
                    color: #495057;
                    font-size: 0.9em;
                }
                
                .status-item span {
                    color: #343a40;
                    font-size: 1em;
                }
                
                .admin-message-box {
                    margin-top: 20px;
                    padding: 20px;
                    background: #f8f9fa;
                    border-radius: 8px;
                    border-left: 4px solid #007bff;
                }
                
                .admin-message-box h4 {
                    margin: 0 0 10px 0;
                    color: #343a40;
                }
                
                .message-content {
                    color: #495057;
                    line-height: 1.5;
                    font-style: italic;
                }
                
                .status-footer {
                    padding: 20px;
                    background: #f8f9fa;
                    border-top: 1px solid #e0e0e0;
                }
                
                .status-actions {
                    display: flex;
                    gap: 10px;
                    flex-wrap: wrap;
                }
                
                .btn {
                    padding: 10px 20px;
                    border: none;
                    border-radius: 6px;
                    font-weight: 600;
                    cursor: pointer;
                    transition: all 0.2s;
                    display: inline-flex;
                    align-items: center;
                    gap: 8px;
                    text-decoration: none;
                    font-size: 0.95em;
                }
                
                .btn-success {
                    background: #28a745;
                    color: white;
                }
                
                .btn-danger {
                    background: #dc3545;
                    color: white;
                }
                
                .btn-info {
                    background: #17a2b8;
                    color: white;
                }
                
                .btn-secondary {
                    background: #6c757d;
                    color: white;
                }
                
                .btn-warning {
                    background: #ffc107;
                    color: #212529;
                }
                
                .btn:hover {
                    transform: translateY(-2px);
                    box-shadow: 0 3px 10px rgba(0,0,0,0.2);
                }
            `;
            document.head.appendChild(style);
        }
    }
}

// Initialize the notification system when page loads
document.addEventListener('DOMContentLoaded', () => {
    window.rentalNotifications = new RentalNotificationSystem();
});