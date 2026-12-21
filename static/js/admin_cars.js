
        // Mobile menu toggle
        document.getElementById('mobileMenuBtn').addEventListener('click', function() {
            const mobileNav = document.getElementById('mobileNav');
            mobileNav.classList.toggle('active');
            this.innerHTML = mobileNav.classList.contains('active') ? 
                '<i class="fas fa-times"></i>' : 
                '<i class="fas fa-bars"></i>';
        });

        // Close mobile menu when clicking outside
        document.addEventListener('click', function(event) {
            const mobileNav = document.getElementById('mobileNav');
            const mobileMenuBtn = document.getElementById('mobileMenuBtn');
            
            if (mobileNav.classList.contains('active') && 
                !mobileNav.contains(event.target) && 
                !mobileMenuBtn.contains(event.target)) {
                mobileNav.classList.remove('active');
                mobileMenuBtn.innerHTML = '<i class="fas fa-bars"></i>';
            }
        });

        let currentCarId = null;
        let selectedFile = null;
        let currentImageUrl = null;
        
        function isMobileDevice() {
            return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
        }
        
        function openCamera() {
            const fileInput = document.getElementById('carImageFile');
            if (isMobileDevice()) {
                fileInput.setAttribute('capture', 'environment');
            }
            fileInput.click();
        }
        
        function openGallery() {
            const fileInput = document.getElementById('carImageFile');
            fileInput.removeAttribute('capture');
            fileInput.click();
        }
        
        function openFileBrowser() {
            const fileInput = document.getElementById('carImageFile');
            fileInput.removeAttribute('capture');
            fileInput.click();
        }
        
        document.getElementById('carImageFile').addEventListener('change', function(event) {
            const file = event.target.files[0];
            if (file) {
                if (file.size > 16 * 1024 * 1024) {
                    showNotification('File size must be less than 16MB', 'error');
                    this.value = '';
                    return;
                }
                
                const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
                if (!allowedTypes.includes(file.type)) {
                    showNotification('Please select a valid image file (JPG, PNG, GIF, WebP)', 'error');
                    this.value = '';
                    return;
                }
                
                selectedFile = file;
                const preview = document.getElementById('imagePreview');
                const previewImage = document.getElementById('previewImage');
                
                const reader = new FileReader();
                reader.onload = function(e) {
                    previewImage.src = e.target.result;
                    preview.style.display = 'block';
                };
                reader.readAsDataURL(file);
            }
        });
        
        function removeImage() {
            selectedFile = null;
            document.getElementById('carImageFile').value = '';
            document.getElementById('imagePreview').style.display = 'none';
        }
        
        async function loadCars() {
            try {
                document.getElementById('loadingCars').style.display = 'block';
                document.getElementById('noCars').style.display = 'none';
                
                const response = await fetch('/api/admin/cars');
                
                if (response.status === 403) {
                    window.location.href = '/login';
                    return;
                }
                
                if (!response.ok) {
                    throw new Error(`Failed to load cars: ${response.status}`);
                }
                
                const cars = await response.json();
                displayCars(cars);
                updateLastUpdated();
                
            } catch (error) {
                console.error('Error loading cars:', error);
                showNotification('Failed to load cars. Please try again.', 'error');
            } finally {
                document.getElementById('loadingCars').style.display = 'none';
            }
        }
        
        function displayCars(cars) {
            const tbody = document.getElementById('carsTableBody');
            const cardView = document.getElementById('carsCardView');
            const noCars = document.getElementById('noCars');
            
            if (!cars || cars.length === 0) {
                tbody.innerHTML = '';
                cardView.innerHTML = '';
                noCars.style.display = 'block';
                return;
            }
            
            noCars.style.display = 'none';
            
            // Update table view with FIXED layout
            tbody.innerHTML = cars.map(car => `
                <tr data-car-id="${car.id}">
                    <td><strong>#${car.id}</strong></td>
                    <td>
                        <img src="${car.image_url}" alt="${car.name}" 
                             class="car-image-small"
                             onerror="this.src='/static/images/default-car.jpg'">
                    </td>
                    <td>
                        <strong>${car.name}</strong>
                    </td>
                    <td class="description-cell">
                        <div class="description-text" title="${car.description}">
                            ${car.description}
                        </div>
                    </td>
                    <td class="price-cell">
                        <div class="price-input-container">
                            <input type="number" 
                                   class="price-input" 
                                   value="${car.price_per_day}" 
                                   min="1" 
                                   step="0.01"
                                   onchange="updateCarPrice(${car.id}, this.value)"
                                   id="price-${car.id}">
                            <span class="price-suffix">DT</span>
                        </div>
                    </td>
                    <td>
                        <span class="availability-badge ${car.available ? 'available-badge' : 'unavailable-badge'}">
                            ${car.available ? 'Available' : 'Disabled'}
                        </span>
                        ${car.is_booked_today ? `<div class="booked-today-pill">Booked today</div>` : ''}
                    </td>
                    <td>
                        <div style="min-width: 120px;">
                            ${car.booked_dates?.length > 0 ? 
                                `<div style="color: #e74c3c; font-weight: 500; margin-bottom: 5px;">
                                    ${car.booked_dates.length} booked
                                </div>` : 
                                '<div style="color: #27ae60; font-weight: 500;">No bookings</div>'}
                            ${car.next_available_date ? 
                                `<div class="text-muted" style="font-size: 0.85em;">
                                    Next: ${car.next_available_date}
                                </div>` : ''}
                        </div>
                    </td>
                    <td>
                        <div class="admin-actions-group">
                            <span class="admin-tiers-inline" title="Format: days:percent (e.g. 5:5,10:10,15:15)">
                                <span>d:</span>
                                <input type="text" class="admin-tiers-input" id="tiers-${car.id}"
                                       value="${car.discount_tiers_str || '5:5,10:10,15:15'}"
                                       onchange="updateCarTiers(${car.id}, this.value)">
                                <button type="button" class="admin-tier-save-btn" onclick="updateCarTiers(${car.id}, document.getElementById('tiers-${car.id}').value)">OK</button>
                            </span>
                            <button class="btn btn-info btn-sm" onclick="editCar(${car.id})" title="Edit">
                                <i class="fas fa-edit"></i>
                            </button>
                            <button class="btn btn-warning btn-sm" onclick="toggleAvailability(${car.id}, ${!car.available})"
                                    title="${car.available ? 'Disable car' : 'Enable car'}">
                                <i class="fas ${car.available ? 'fa-ban' : 'fa-check'}"></i>
                            </button>
                            <button class="btn btn-danger btn-sm" onclick="deleteCar(${car.id})" title="Delete">
                                <i class="fas fa-trash"></i>
                            </button>
                        </div>
                    </td>
                </tr>
            `).join('');
            
            // Update card view for mobile
            cardView.innerHTML = cars.map(car => `
                <div class="car-card">
                    <div class="car-card-header">
                        <img src="${car.image_url}" alt="${car.name}" 
                             class="car-image-medium"
                             onerror="this.src='/static/images/default-car.jpg'">
                        <div class="car-card-info">
                            <h3>${car.name}</h3>
                            <span class="availability-badge ${car.available ? 'available-badge' : 'unavailable-badge'}">
                                ${car.available ? 'Available' : 'Unavailable'}
                            </span>
                        </div>
                    </div>
                    
                    <div class="car-card-body">
                        <div class="car-card-field">
                            <label>Description</label>
                            <div class="value" style="font-size: 0.9em; line-height: 1.4;">
                                ${car.description}
                            </div>
                        </div>
                        
                        <div class="car-card-field">
                            <label>Price/Day (DT)</label>
                            <div class="value">
                                <div class="price-input-container">
                                    <input type="number" 
                                           class="price-input" 
                                           value="${car.price_per_day}" 
                                           min="1" 
                                           step="0.01"
                                           onchange="updateCarPrice(${car.id}, this.value)"
                                           id="mobile-price-${car.id}"
                                           style="width: 100px;">
                                    <span class="price-suffix">DT</span>
                                </div>
                            </div>
                        </div>
                        
                        <div class="car-card-field">
                            <label>Bookings</label>
                            <div class="value">
                                ${car.booked_dates?.length > 0 ? 
                                    `<span style="color: #e74c3c; font-weight: 500;">${car.booked_dates.length} booked</span>` : 
                                    '<span style="color: #27ae60;">No bookings</span>'}
                            </div>
                        </div>
                        
                        <div class="car-card-field">
                            <label>Next Available</label>
                            <div class="value">
                                ${car.next_available_date || 'Now'}
                            </div>
                        </div>
                    </div>
                    
                    <div class="car-card-actions">
                        <span class="admin-tiers-inline" title="Format: days:percent (e.g. 5:5,10:10,15:15)">
                            <span>d:</span>
                            <input type="text" class="admin-tiers-input" id="mobile-tiers-${car.id}"
                                   value="${car.discount_tiers_str || '5:5,10:10,15:15'}">
                            <button type="button" class="admin-tier-save-btn" onclick="updateCarTiers(${car.id}, document.getElementById('mobile-tiers-${car.id}').value)">Save</button>
                        </span>
                        <button class="btn btn-info btn-sm" onclick="editCar(${car.id})">
                            <i class="fas fa-edit"></i> Edit
                        </button>
                        <button class="btn btn-warning btn-sm" onclick="toggleAvailability(${car.id}, ${!car.available})">
                            <i class="fas ${car.available ? 'fa-ban' : 'fa-check'}"></i>
                            ${car.available ? 'Disable' : 'Enable'}
                        </button>
                        <button class="btn btn-danger btn-sm" onclick="deleteCar(${car.id})">
                            <i class="fas fa-trash"></i> Delete
                        </button>
                    </div>
                </div>
            `).join('');
        }
        
        function updateLastUpdated() {
            const now = new Date();
            const timeString = now.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'});
            document.getElementById('lastUpdated').textContent = `Last updated: ${timeString}`;
        }
        
        async function updateCarPrice(carId, newPrice) {
            if (!newPrice || parseFloat(newPrice) <= 0) {
                showNotification('Price must be greater than 0', 'error');
                loadCars(); // Reload to reset value
                return;
            }
            
            try {
                const response = await fetch(`/api/admin/cars/${carId}`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ price_per_day: parseFloat(newPrice) })
                });
                
                const result = await response.json();
                
                if (result.success) {
                    showNotification(`Price updated to ${newPrice} DT`, 'success');
                    // Highlight the updated row
                    const row = document.querySelector(`tr[data-car-id="${carId}"]`);
                    if (row) {
                        row.style.backgroundColor = '#d4edda';
                        setTimeout(() => {
                            row.style.backgroundColor = '';
                        }, 1000);
                    }
                } else {
                    showNotification(result.error || 'Failed to update price', 'error');
                    loadCars();
                }
            } catch (error) {
                showNotification('An error occurred while updating price', 'error');
                loadCars();
            }
        }
        
        async function toggleAvailability(carId, newStatus) {
            const statusText = newStatus ? 'available' : 'unavailable';
            
            if (!confirm(`Are you sure you want to mark this car as ${statusText}?`)) {
                return;
            }
            
            try {
                const response = await fetch(`/api/admin/cars/${carId}`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ available: newStatus })
                });
                
                const result = await response.json();
                
                if (result.success) {
                    showNotification(`Car marked as ${statusText} successfully!`, 'success');
                    loadCars();
                } else {
                    showNotification(result.error || 'Failed to update availability', 'error');
                }
            } catch (error) {
                showNotification('An error occurred while updating availability', 'error');
            }
        }
        
        function showAddCarModal() {
            currentCarId = null;
            selectedFile = null;
            currentImageUrl = null;
            
            document.getElementById('modalTitle').textContent = 'Add New Car';
            document.getElementById('carForm').reset();
            document.getElementById('carId').value = '';
            document.getElementById('carAvailable').checked = true;
            setTierEditorRows([{days: 5, rate: 5}, {days: 10, rate: 10}, {days: 15, rate: 15}]);
            document.getElementById('imagePreview').style.display = 'none';
            document.getElementById('carModal').style.display = 'flex';
            
            // Reset file input
            document.getElementById('carImageFile').value = '';
            document.getElementById('carImageFile').removeAttribute('capture');
        }
        
        async function editCar(carId) {
            try {
                const response = await fetch('/api/admin/cars');
                const cars = await response.json();
                const car = cars.find(c => c.id === carId);
                
                if (car) {
                    currentCarId = carId;
                    currentImageUrl = car.image_url;
                    
                    document.getElementById('modalTitle').textContent = 'Edit Car';
                    document.getElementById('carId').value = carId;
                    document.getElementById('carName').value = car.name;
                    document.getElementById('carDescription').value = car.description;
                    document.getElementById('carPrice').value = car.price_per_day;
                    document.getElementById('carAvailable').checked = car.available;
                    setTierEditorRows(Array.isArray(car.discount_tiers) && car.discount_tiers.length ? car.discount_tiers : [{days: 5, rate: 5}, {days: 10, rate: 10}, {days: 15, rate: 15}]);
                    
                    // Show current image if exists
                    if (car.image_url && car.image_url !== '/static/images/default-car.jpg') {
                        document.getElementById('previewImage').src = car.image_url;
                        document.getElementById('imagePreview').style.display = 'block';
                    } else {
                        document.getElementById('imagePreview').style.display = 'none';
                    }
                    
                    document.getElementById('carModal').style.display = 'flex';
                }
            } catch (error) {
                showNotification('Failed to load car details', 'error');
            }
        }
        
        function closeCarModal() {
            document.getElementById('carModal').style.display = 'none';
            currentCarId = null;
            selectedFile = null;
            currentImageUrl = null;
            
            // Reset file input
            document.getElementById('carImageFile').value = '';
            document.getElementById('carImageFile').removeAttribute('capture');
        }
        
        async function saveCar(event) {
            event.preventDefault();
            
            const carData = new FormData();
            carData.append('name', document.getElementById('carName').value.trim());
            carData.append('description', document.getElementById('carDescription').value.trim());
            carData.append('price_per_day', document.getElementById('carPrice').value);
            carData.append('available', document.getElementById('carAvailable').checked);
            carData.append('discount_tiers', collectTierEditorString());
            
            if (selectedFile) {
                carData.append('image', selectedFile);
            }
            
            // Validation
            const name = carData.get('name');
            const description = carData.get('description');
            const price = carData.get('price_per_day');
            
            if (!name) {
                showNotification('Car name is required', 'error');
                return;
            }
            
            if (!description) {
                showNotification('Description is required', 'error');
                return;
            }
            
            if (!price) {
                showNotification('Price per day is required', 'error');
                return;
            }
            
            const priceNum = parseFloat(price);
            if (isNaN(priceNum) || priceNum <= 0) {
                showNotification('Price must be greater than 0', 'error');
                return;
            }
            
            const saveBtn = document.getElementById('saveCarBtn');
            const originalText = saveBtn.innerHTML;
            saveBtn.disabled = true;
            saveBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Saving...';
            
            try {
                const url = currentCarId ? 
                    `/api/admin/cars/${currentCarId}` : 
                    '/api/admin/cars';
                
                const method = currentCarId ? 'PUT' : 'POST';
                
                const response = await fetch(url, {
                    method: method,
                    body: carData
                });
                
                const result = await response.json();
                
                if (result.success) {
                    showNotification(result.message, 'success');
                    closeCarModal();
                    loadCars();
                } else {
                    showNotification(result.error || 'Failed to save car', 'error');
                }
            } catch (error) {
                console.error('Save error:', error);
                showNotification('An error occurred while saving car: ' + error.message, 'error');
            } finally {
                saveBtn.disabled = false;
                saveBtn.innerHTML = originalText;
            }
        }
        
        async function deleteCar(carId) {
            if (!confirm('Are you sure you want to delete this car? This action cannot be undone.')) {
                return;
            }
            
            try {
                const response = await fetch(`/api/admin/cars/${carId}`, {
                    method: 'DELETE'
                });
                
                const result = await response.json();
                
                if (result.success) {
                    showNotification('Car deleted successfully!', 'success');
                    loadCars();
                } else {
                    showNotification(result.error || 'Failed to delete car', 'error');
                }
            } catch (error) {
                showNotification('An error occurred while deleting car', 'error');
            }
        }
        
        function showNotification(message, type) {
            // Remove existing notifications
            document.querySelectorAll('.notification').forEach(n => n.remove());
            
            const notification = document.createElement('div');
            notification.className = `notification ${type}`;
            notification.innerHTML = `
                <i class="fas fa-${type === 'success' ? 'check-circle' : 'exclamation-circle'}"></i>
                <span>${message}</span>
                <button class="close-btn" onclick="this.parentElement.remove()" style="margin-left: auto; background: none; border: none; color: inherit; cursor: pointer;">&times;</button>
            `;
            
            document.body.appendChild(notification);
            
            setTimeout(() => {
                if (notification.parentNode) {
                    notification.remove();
                }
            }, 5000);
        }
        
        // Initialize
        document.addEventListener('DOMContentLoaded', function() {
            loadCars();
            document.getElementById('carForm').addEventListener('submit', saveCar);
            
            // Auto-refresh every 30 seconds
            setInterval(loadCars, 30000);
        });
    
        function setTierEditorRows(tiers) {
            const container = document.getElementById('tierEditor');
            if (!container) return;
            container.innerHTML = '';
            (tiers || []).forEach(t => addTierRow(t.days, t.rate));
            updateDiscountPreview();
        }

        function addTierRow(daysVal = '', rateVal = '') {
            const container = document.getElementById('tierEditor');
            if (!container) return;
            const row = document.createElement('div');
            row.className = 'tier-row';
            row.innerHTML = `
                <input type="number" class="tier-days" min="1" step="1" value="${daysVal}" placeholder="5" oninput="updateDiscountPreview()">
                <span class="tier-label">d →</span>
                <input type="number" class="tier-rate" min="0" max="100" step="0.5" value="${rateVal}" placeholder="5" oninput="updateDiscountPreview()">
                <span class="tier-label">%</span>
                <button type="button" class="btn btn-danger btn-sm" onclick="this.parentElement.remove(); updateDiscountPreview();">
                    <i class="fas fa-times"></i>
                </button>
            `;
            container.appendChild(row);
        }

        function collectTierEditorList() {
            const rows = document.querySelectorAll('#tierEditor .tier-row');
            const list = [];
            rows.forEach(r => {
                const d = parseInt(r.querySelector('.tier-days')?.value, 10);
                const rt = parseFloat(r.querySelector('.tier-rate')?.value);
                if (!isNaN(d) && d >= 1 && !isNaN(rt) && rt >= 0 && rt <= 100) {
                    list.push({ days: d, rate: rt });
                }
            });
            return list.sort((a, b) => a.days - b.days);
        }

        function collectTierEditorString() {
            return collectTierEditorList().map(t => `${t.days}:${t.rate}`).join(',');
        }

        function updateDiscountPreview() {
            const box = document.getElementById('discountPreviewBox');
            if (!box) return;
            const price = parseFloat(document.getElementById('carPrice')?.value) || 0;
            const tiers = collectTierEditorList();
            if (price <= 0 || tiers.length === 0) {
                box.innerHTML = 'Enter a daily price and at least one tier (e.g. 5d → 5%, 10d → 10%, 15d → 15%).';
                return;
            }
            box.innerHTML = tiers.map(t => {
                const orig = price * t.days;
                const finalP = orig * (1 - t.rate / 100);
                return `<strong>${t.days}d:</strong> <span class="price-old">${orig.toFixed(0)} DT</span> → <strong class="price-new">${finalP.toFixed(0)} DT</strong> (-${t.rate}%)`;
            }).join(' &nbsp;·&nbsp; ');
        }

        async function updateCarTiers(carId, rawStr) {
            if (!rawStr || !rawStr.trim()) {
                showNotification('Enter tiers like 5:5,10:10,15:15', 'error');
                return;
            }
            try {
                const response = await fetch(`/api/admin/cars/${carId}`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ discount_tiers: rawStr.trim() })
                });
                const result = await response.json();
                if (result.success) {
                    showNotification(`Discount tiers saved (${result.car?.discount_tiers_str || rawStr})`, 'success');
                    loadCars();
                } else {
                    showNotification(result.error || 'Failed to update discount tiers', 'error');
                }
            } catch (error) {
                showNotification('Error updating discount tiers', 'error');
            }
        }
