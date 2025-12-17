async function loadRentals() {
    try {
        const response = await fetch('/api/admin/rentals');
        if (response.status === 403) {
            window.location.href = '/';
            return;
        }
        
        const rentals = await response.json();
        displayRentals(rentals);
    } catch (error) {
        console.error('Error loading rentals:', error);
    }
}

function displayRentals(rentals) {
    const loading = document.getElementById('loadingRentals');
    const tbody = document.getElementById('rentalsBody');
    
    if (loading) loading.style.display = 'none';
    
    tbody.innerHTML = rentals.map(rental => `
        <tr>
            <td>${rental.id}</td>
            <td>${rental.user}</td>
            <td>${rental.car}</td>
            <td>${rental.start_date} to ${rental.end_date}</td>
            <td>$${rental.total_price}</td>
            <td><span class="status-${rental.status}">${rental.status}</span></td>
            <td>${rental.created_at}</td>
            <td>
                ${rental.status === 'pending' ? `
                    <button onclick="updateRental(${rental.id}, 'approved')">Approve</button>
                    <button onclick="updateRental(${rental.id}, 'rejected')">Reject</button>
                ` : ''}
            </td>
        </tr>
    `).join('');
}

async function updateRental(rentalId, status) {
    const notes = prompt('Add notes (optional):') || '';
    
    try {
        const response = await fetch(`/api/admin/rentals/${rentalId}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status, notes })
        });
        
        const result = await response.json();
        
        if (result.success) {
            alert(`Rental ${status} successfully!`);
            loadRentals();
        } else {
            alert('Error updating rental');
        }
    } catch (error) {
        alert('An error occurred');
    }
}