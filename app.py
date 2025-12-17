# app.py
from flask import Flask, render_template, jsonify, request, redirect, session, url_for
from models import db, User, Car, Rental
from werkzeug.security import generate_password_hash, check_password_hash
from datetime import datetime, date as date_type, timedelta
import os

# Initialize Flask app
app = Flask(__name__)
app.config['SECRET_KEY'] = 'your-secret-key-here-change-this-in-production'
app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///car_rental.db'
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False

# Initialize database
db.init_app(app)

# Function to get image URL
def get_car_image_url(filename):
    """Generate URL for car image"""
    if not filename:
        return '/static/images/default-car.jpg'
    return f'/static/images/{filename}'

# Helper Functions
def is_admin():
    """Check if current user is admin"""
    return session.get('is_admin', False)

def is_logged_in():
    """Check if user is logged in"""
    return 'user_id' in session

def check_car_availability_for_date(car_id, check_date):
    """Check if car is available on a specific date"""
    # Check if there are any approved rentals for this car on this date
    overlapping_rentals = Rental.query.filter(
        Rental.car_id == car_id,
        Rental.status == 'approved',
        Rental.start_date <= check_date,
        Rental.end_date >= check_date
    ).first()
    
    return overlapping_rentals is None

def check_car_availability_for_period(car_id, start_date, end_date):
    """Check if car is available for a specific period"""
    # Check if there are any approved rentals for this car that overlap with the requested period
    overlapping_rentals = Rental.query.filter(
        Rental.car_id == car_id,
        Rental.status == 'approved',
        Rental.start_date <= end_date,
        Rental.end_date >= start_date
    ).first()
    
    return overlapping_rentals is None

def get_car_booked_dates(car_id):
    """Get all booked dates for a car (approved rentals only)"""
    booked_dates = []
    
    # Get all approved rentals for this car
    approved_rentals = Rental.query.filter(
        Rental.car_id == car_id,
        Rental.status == 'approved'
    ).all()
    
    for rental in approved_rentals:
        # Generate all dates in the rental period
        start = rental.start_date.date()
        end = rental.end_date.date()
        current = start
        
        while current <= end:
            booked_dates.append(current.strftime('%Y-%m-%d'))
            current += timedelta(days=1)
    
    return booked_dates

def is_car_available_today(car_id):
    """Check if car is available today"""
    today = date_type.today()
    return check_car_availability_for_date(car_id, today)

def get_next_available_date(car_id):
    """Get the next available date for a car (if currently booked)"""
    today = date_type.today()
    
    # Get all approved rentals for this car
    approved_rentals = Rental.query.filter(
        Rental.car_id == car_id,
        Rental.status == 'approved',
        Rental.end_date >= today
    ).order_by(Rental.end_date.asc()).all()
    
    if not approved_rentals:
        return None
    
    # Find the first gap in bookings
    current_date = today
    for rental in approved_rentals:
        if current_date < rental.start_date.date():
            return current_date.strftime('%Y-%m-%d')
        if current_date <= rental.end_date.date():
            current_date = rental.end_date.date() + timedelta(days=1)
    
    return current_date.strftime('%Y-%m-%d')

# Initialize database with sample data
def init_database():
    with app.app_context():
        db.create_all()
        
        # Add new cars if none exist
        if Car.query.count() == 0:
            sample_cars = [
                Car(name='Ford Focus', 
                    description='Compact and fuel-efficient sedan', 
                    price_per_day=45, 
                    image_filename='focus.jpg',
                    available=True),
                Car(name='Suzuki Celerio', 
                    description='Small and economical hatchback', 
                    price_per_day=35, 
                    image_filename='suzuki-celerio.jpg',
                    available=True),
                Car(name='Citroen C3', 
                    description='Comfortable French hatchback', 
                    price_per_day=55, 
                    image_filename='C3.jpg',
                    available=True),
                Car(name='Volkswagen Golf 7', 
                    description='Premium German hatchback', 
                    price_per_day=65, 
                    image_filename='golf7.jpg',
                    available=True),
            ]
            db.session.add_all(sample_cars)
        
        # Create admin user if none exists
        if User.query.filter_by(is_admin=True).count() == 0:
            admin = User(
                username='admin',
                email='admin@example.com',
                password=generate_password_hash('admin123'),
                is_admin=True
            )
            db.session.add(admin)
        
        # Create regular user for testing
        if User.query.filter_by(is_admin=False).count() == 0:
            user = User(
                username='user',
                email='user@example.com',
                password=generate_password_hash('user123'),
                is_admin=False
            )
            db.session.add(user)
        
        db.session.commit()
        print("✅ Database initialized with sample data!")

# =================== PUBLIC ROUTES ===================
@app.route('/')
def index():
    """Public homepage - shows available cars only"""
    return render_template('index.html', today=date_type.today().strftime('%Y-%m-%d'))

@app.route('/api/cars')
def get_available_cars():
    """API to get all cars with real-time availability"""
    cars = Car.query.all()
    
    cars_data = []
    for car in cars:
        # Check if car is available TODAY
        available_today = is_car_available_today(car.id)
        
        # Get all booked dates for this car
        booked_dates = get_car_booked_dates(car.id)
        
        # Update car availability in database for today
        if car.available != available_today:
            car.available = available_today
            db.session.commit()
        
        # Get next available date
        next_available = get_next_available_date(car.id) if booked_dates else None
        
        cars_data.append({
            'id': car.id,
            'name': car.name,
            'description': car.description,
            'price_per_day': car.price_per_day,
            'image_url': get_car_image_url(car.image_filename),
            'available': available_today,  # Available TODAY
            'booked_dates': booked_dates,  # All booked dates
            'next_available_date': next_available
        })
    return jsonify(cars_data)

@app.route('/api/cars/<int:car_id>/availability')
def check_car_availability_api(car_id):
    """API to check car availability for specific dates"""
    start_date_str = request.args.get('start_date')
    end_date_str = request.args.get('end_date')
    
    if not start_date_str or not end_date_str:
        return jsonify({'error': 'Start date and end date are required'}), 400
    
    try:
        start_date = datetime.strptime(start_date_str, '%Y-%m-%d').date()
        end_date = datetime.strptime(end_date_str, '%Y-%m-%d').date()
        
        if start_date > end_date:
            return jsonify({'error': 'Start date must be before end date'}), 400
        
        # Check availability for the period
        is_available = check_car_availability_for_period(car_id, start_date, end_date)
        
        # Get booked dates that conflict
        booked_periods = []
        if not is_available:
            # Find which dates are booked
            approved_rentals = Rental.query.filter(
                Rental.car_id == car_id,
                Rental.status == 'approved',
                Rental.start_date <= end_date,
                Rental.end_date >= start_date
            ).all()
            
            for rental in approved_rentals:
                booked_start = max(rental.start_date.date(), start_date)
                booked_end = min(rental.end_date.date(), end_date)
                booked_periods.append({
                    'from': booked_start.strftime('%Y-%m-%d'),
                    'to': booked_end.strftime('%Y-%m-%d')
                })
        
        return jsonify({
            'car_id': car_id,
            'start_date': start_date_str,
            'end_date': end_date_str,
            'available': is_available,
            'booked_periods': booked_periods,
            'message': 'Car is available for these dates' if is_available else 'Car is booked for some or all of these dates'
        })
    except ValueError:
        return jsonify({'error': 'Invalid date format. Use YYYY-MM-DD.'}), 400

@app.route('/api/cars/<int:car_id>/booked-dates')
def get_car_booked_dates_api(car_id):
    """API to get all booked dates for a car"""
    booked_dates = get_car_booked_dates(car_id)
    
    return jsonify({
        'car_id': car_id,
        'booked_dates': booked_dates,
        'count': len(booked_dates)
    })

@app.route('/rent/<int:car_id>')
def rent_car_page(car_id):
    """Page to rent a specific car (requires login)"""
    if not is_logged_in():
        return redirect(f'/login?next=/rent/{car_id}')
    
    car = Car.query.get_or_404(car_id)
    
    # Check availability for today
    available_today = is_car_available_today(car.id)
    
    # Get booked dates
    booked_dates = get_car_booked_dates(car.id)
    
    # Get next available date
    next_available = get_next_available_date(car.id) if booked_dates else None
    
    # Create car dict with image URL
    car_dict = {
        'id': car.id,
        'name': car.name,
        'description': car.description,
        'price_per_day': car.price_per_day,
        'image_url': get_car_image_url(car.image_filename),
        'available': available_today,
        'booked_dates': booked_dates,
        'next_available_date': next_available
    }
    
    # Check for rental_id in query parameters
    rental_id = request.args.get('rental_id')
    
    return render_template('rent.html', car=car_dict, today=date_type.today().strftime('%Y-%m-%d'), rental_id=rental_id)

# app.py - Update the create_rental_request function
@app.route('/api/rent', methods=['POST'])
def create_rental_request():
    """Create a rental request (requires login)"""
    if not is_logged_in():
        return jsonify({'success': False, 'error': 'Please login first'}), 401
    
    data = request.get_json()
    
    try:
        # Validate required fields
        required_fields = ['car_id', 'start_date', 'end_date', 
                          'customer_name', 'customer_phone', 
                          'customer_address', 'pickup_location']
        
        # Check if car_id is present and valid
        if 'car_id' not in data or not data['car_id']:
            return jsonify({'success': False, 'error': 'Car ID is required'}), 400
        
        missing_fields = [field for field in required_fields if field not in data or not data[field]]
        if missing_fields:
            return jsonify({
                'success': False, 
                'error': f'Missing required fields: {", ".join(missing_fields)}'
            }), 400
        
        # Validate phone number - exactly 8 digits
        import re
        phone_pattern = re.compile(r'^\d{8}$')
        if not phone_pattern.match(str(data['customer_phone']).strip()):
            return jsonify({'success': False, 'error': 'Phone number must be exactly 8 digits'}), 400
        
        # Parse dates
        start_date = datetime.strptime(data['start_date'], '%Y-%m-%d')
        end_date = datetime.strptime(data['end_date'], '%Y-%m-%d')
        current_date = date_type.today()
        
        if start_date.date() < current_date:
            return jsonify({'success': False, 'error': 'Start date cannot be in the past'}), 400
        
        if start_date.date() > end_date.date():
            return jsonify({'success': False, 'error': 'End date must be after start date'}), 400
        
        days = (end_date.date() - start_date.date()).days + 1
        if days < 1:
            return jsonify({'success': False, 'error': 'Rental period must be at least 1 day'}), 400
        
        car = Car.query.get(int(data['car_id']))
        if not car:
            return jsonify({'success': False, 'error': 'Car not found'}), 400
        
        # Check if car is available for the requested dates
        is_available = check_car_availability_for_period(car.id, start_date.date(), end_date.date())
        
        if not is_available:
            # Get conflicting bookings
            conflicting_rentals = Rental.query.filter(
                Rental.car_id == car.id,
                Rental.status == 'approved',
                Rental.start_date <= end_date,
                Rental.end_date >= start_date
            ).all()
            
            conflict_dates = []
            for rental in conflicting_rentals:
                conflict_dates.append(f"{rental.start_date.strftime('%Y-%m-%d')} to {rental.end_date.strftime('%Y-%m-%d')}")
            
            return jsonify({
                'success': False, 
                'error': f'Car is not available for the selected dates. Conflicting bookings: {", ".join(conflict_dates)}'
            }), 400
        
        total_price = days * car.price_per_day
        
        rental = Rental(
            user_id=session['user_id'],
            car_id=int(data['car_id']),
            start_date=start_date,
            end_date=end_date,
            total_price=total_price,
            status='pending',
            customer_name=data['customer_name'],
            customer_phone=str(data['customer_phone']).strip(),  # Store cleaned phone number
            customer_address=data['customer_address'],
            pickup_location=data['pickup_location']
        )
        
        db.session.add(rental)
        db.session.commit()
        
        print(f"✅ Rental created: ID {rental.id} for user {session['user_id']}")
        
        return jsonify({
            'success': True, 
            'message': 'Rental request submitted successfully! Our team will contact you soon.',
            'rental_id': rental.id
        })
    except ValueError as e:
        return jsonify({'success': False, 'error': 'Invalid date format. Use YYYY-MM-DD.'}), 400
    except Exception as e:
        db.session.rollback()
        print(f"❌ Error creating rental: {str(e)}")
        return jsonify({'success': False, 'error': str(e)}), 500
# =================== USER RENTAL MANAGEMENT ===================
@app.route('/api/user/rentals')
def get_user_rentals():
    """API for users to view their rental requests"""
    if not is_logged_in():
        return jsonify({'success': False, 'error': 'Please login first'}), 401
    
    rentals = Rental.query.filter_by(user_id=session['user_id']).order_by(Rental.created_at.desc()).all()
    rentals_data = []
    
    for rental in rentals:
        rentals_data.append({
            'id': rental.id,
            'car': rental.car.name,
            'car_id': rental.car_id,
            'car_image': get_car_image_url(rental.car.image_filename),
            'start_date': rental.start_date.strftime('%Y-%m-%d'),
            'end_date': rental.end_date.strftime('%Y-%m-%d'),
            'total_price': rental.total_price,
            'status': rental.status,
            'created_at': rental.created_at.strftime('%Y-%m-%d %H:%M'),
            'admin_notes': rental.admin_notes,
            'customer_name': rental.customer_name,
            'customer_phone': rental.customer_phone,
            'pickup_location': rental.pickup_location,
            'days': (rental.end_date.date() - rental.start_date.date()).days + 1,
            'is_active': rental.start_date.date() <= date_type.today() <= rental.end_date.date(),
            'is_future': rental.start_date.date() > date_type.today(),
            'is_past': rental.end_date.date() < date_type.today()
        })
    
    return jsonify(rentals_data)

@app.route('/api/user/rental/<int:rental_id>')
def get_user_rental_details(rental_id):
    """Get specific rental details for user"""
    if not is_logged_in():
        return jsonify({'success': False, 'error': 'Please login first'}), 401
    
    rental = Rental.query.get_or_404(rental_id)
    
    # Check if rental belongs to user
    if rental.user_id != session['user_id']:
        return jsonify({'success': False, 'error': 'Unauthorized'}), 403
    
    return jsonify({
        'id': rental.id,
        'car': rental.car.name,
        'car_id': rental.car_id,
        'car_image': get_car_image_url(rental.car.image_filename),
        'start_date': rental.start_date.strftime('%Y-%m-%d'),
        'end_date': rental.end_date.strftime('%Y-%m-%d'),
        'total_price': rental.total_price,
        'status': rental.status,
        'admin_notes': rental.admin_notes,
        'customer_name': rental.customer_name,
        'customer_phone': rental.customer_phone,
        'pickup_location': rental.pickup_location,
        'created_at': rental.created_at.strftime('%Y-%m-%d %H:%M'),
        'days': (rental.end_date.date() - rental.start_date.date()).days + 1,
        'is_active': rental.start_date.date() <= date_type.today() <= rental.end_date.date(),
        'is_future': rental.start_date.date() > date_type.today(),
        'is_past': rental.end_date.date() < date_type.today()
    })

@app.route('/api/user/rentals/<int:rental_id>', methods=['DELETE'])
def user_cancel_rental(rental_id):
    """API for users to cancel their rental requests"""
    if not is_logged_in():
        return jsonify({'success': False, 'error': 'Please login first'}), 401
    
    rental = Rental.query.get_or_404(rental_id)
    
    # Check if rental belongs to user
    if rental.user_id != session['user_id']:
        return jsonify({'success': False, 'error': 'Unauthorized'}), 403
    
    # Check if rental can be cancelled
    if rental.status == 'cancelled':
        return jsonify({'success': False, 'error': 'Rental is already cancelled'}), 400
    
    if rental.status == 'rejected':
        return jsonify({'success': False, 'error': 'Rental was already rejected'}), 400
    
    try:
        # Mark as cancelled
        rental.status = 'cancelled'
        rental.admin_notes = rental.admin_notes + "\nCancelled by user" if rental.admin_notes else "Cancelled by user"
        
        db.session.commit()
        
        return jsonify({
            'success': True, 
            'message': 'Rental request cancelled successfully!'
        })
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'error': str(e)}), 500

@app.route('/api/rental/<int:rental_id>')
def get_rental_details(rental_id):
    """Get specific rental details (for both user and admin)"""
    if not is_logged_in():
        return jsonify({'success': False, 'error': 'Please login first'}), 401
    
    rental = Rental.query.get_or_404(rental_id)
    
    # Check if rental belongs to user or user is admin
    if rental.user_id != session['user_id'] and not is_admin():
        return jsonify({'success': False, 'error': 'Unauthorized'}), 403
    
    return jsonify({
        'id': rental.id,
        'car': rental.car.name,
        'car_id': rental.car_id,
        'car_image': get_car_image_url(rental.car.image_filename),
        'start_date': rental.start_date.strftime('%Y-%m-%d'),
        'end_date': rental.end_date.strftime('%Y-%m-%d'),
        'total_price': rental.total_price,
        'status': rental.status,
        'admin_notes': rental.admin_notes,
        'customer_name': rental.customer_name,
        'customer_phone': rental.customer_phone,
        'pickup_location': rental.pickup_location,
        'created_at': rental.created_at.strftime('%Y-%m-%d %H:%M'),
        'days': (rental.end_date.date() - rental.start_date.date()).days + 1,
        'is_active': rental.start_date.date() <= date_type.today() <= rental.end_date.date(),
        'is_future': rental.start_date.date() > date_type.today(),
        'is_past': rental.end_date.date() < date_type.today()
    })

@app.route('/my-rentals')
def my_rentals_page():
    """Page for users to view their rental history"""
    if not is_logged_in():
        return redirect('/login?next=/my-rentals')
    return render_template('my_rentals.html')

# =================== AUTH ROUTES ===================
@app.route('/login', methods=['GET', 'POST'])
def login():
    """Login page for users"""
    if request.method == 'POST':
        try:
            data = request.get_json()
            user = User.query.filter_by(email=data['email']).first()
            
            if user and check_password_hash(user.password, data['password']):
                session['user_id'] = user.id
                session['username'] = user.username
                session['is_admin'] = user.is_admin
                
                return jsonify({
                    'success': True, 
                    'is_admin': user.is_admin,
                    'username': user.username,
                    'message': 'Login successful!'
                })
            
            return jsonify({'success': False, 'error': 'Invalid email or password'}), 401
        except Exception as e:
            return jsonify({'success': False, 'error': str(e)}), 400
    
    return render_template('login.html')

@app.route('/register', methods=['GET', 'POST'])
def register():
    """Registration page for new users"""
    if request.method == 'POST':
        try:
            data = request.get_json()
            
            if User.query.filter_by(email=data['email']).first():
                return jsonify({'success': False, 'error': 'Email already exists'}), 400
            
            if User.query.filter_by(username=data['username']).first():
                return jsonify({'success': False, 'error': 'Username already exists'}), 400
            
            if data['password'] != data.get('confirmPassword', ''):
                return jsonify({'success': False, 'error': 'Passwords do not match'}), 400
            
            user = User(
                username=data['username'],
                email=data['email'],
                password=generate_password_hash(data['password']),
                is_admin=False
            )
            
            db.session.add(user)
            db.session.commit()
            
            # Auto login after registration
            session['user_id'] = user.id
            session['username'] = user.username
            session['is_admin'] = False
            
            return jsonify({'success': True, 'message': 'Registration successful!'})
        except Exception as e:
            db.session.rollback()
            return jsonify({'success': False, 'error': str(e)}), 400
    
    return render_template('register.html')

@app.route('/logout')
def logout():
    """Logout user"""
    session.clear()
    return redirect('/')

# =================== ADMIN ROUTES ===================
@app.route('/admin/login', methods=['GET', 'POST'])
def admin_login():
    """Admin login page (separate from user login)"""
    if request.method == 'POST':
        try:
            data = request.get_json()
            user = User.query.filter_by(email=data['email']).first()
            
            if user and check_password_hash(user.password, data['password']) and user.is_admin:
                session['user_id'] = user.id
                session['username'] = user.username
                session['is_admin'] = True
                
                return jsonify({'success': True, 'message': 'Admin login successful!'})
            
            return jsonify({'success': False, 'error': 'Invalid admin credentials'}), 401
        except Exception as e:
            return jsonify({'success': False, 'error': str(e)}), 400
    
    return render_template('admin_login.html')

@app.route('/admin/dashboard')
def admin_dashboard():
    """Admin dashboard - requires admin login"""
    if not is_admin():
        return redirect('/admin/login')
    return render_template('admin_dashboard.html')

@app.route('/admin/rental-requests')
def admin_rental_requests():
    """Admin page to view and manage rental requests"""
    if not is_admin():
        return redirect('/admin/login')
    return render_template('admin_rental_requests.html')

# =================== ADMIN APIs ===================
@app.route('/api/admin/pending-rentals')
def get_pending_rentals_admin():
    """API to get pending rental requests for admin"""
    if not is_admin():
        return jsonify({'success': False, 'error': 'Admin access required'}), 403
    
    rentals = Rental.query.filter_by(status='pending').order_by(Rental.created_at.desc()).all()
    rentals_data = []
    
    for rental in rentals:
        rentals_data.append({
            'id': rental.id,
            'user': rental.user.username,
            'user_email': rental.user.email,
            'car': rental.car.name,
            'car_id': rental.car_id,
            'car_image': get_car_image_url(rental.car.image_filename),
            'start_date': rental.start_date.strftime('%Y-%m-%d'),
            'end_date': rental.end_date.strftime('%Y-%m-%d'),
            'total_price': rental.total_price,
            'status': rental.status,
            'created_at': rental.created_at.strftime('%Y-%m-%d %H:%M'),
            'days': (rental.end_date.date() - rental.start_date.date()).days + 1,
            # Customer information
            'customer_name': rental.customer_name,
            'customer_phone': rental.customer_phone,
            'customer_address': rental.customer_address,
            'pickup_location': rental.pickup_location,
            'is_future': rental.start_date.date() > date_type.today(),
            'is_active': rental.start_date.date() <= date_type.today() <= rental.end_date.date(),
            'is_past': rental.end_date.date() < date_type.today()
        })
    
    return jsonify(rentals_data)

@app.route('/api/admin/all-rentals')
def get_all_rentals_admin():
    """API to get all rental requests for admin"""
    if not is_admin():
        return jsonify({'success': False, 'error': 'Admin access required'}), 403
    
    rentals = Rental.query.order_by(Rental.created_at.desc()).all()
    rentals_data = []
    
    for rental in rentals:
        rentals_data.append({
            'id': rental.id,
            'user': rental.user.username,
            'car': rental.car.name,
            'car_id': rental.car_id,
            'start_date': rental.start_date.strftime('%Y-%m-%d'),
            'end_date': rental.end_date.strftime('%Y-%m-%d'),
            'total_price': rental.total_price,
            'status': rental.status,
            'created_at': rental.created_at.strftime('%Y-%m-%d %H:%M'),
            'customer_name': rental.customer_name,
            'customer_phone': rental.customer_phone,
            'pickup_location': rental.pickup_location,
            'admin_notes': rental.admin_notes,
            'is_future': rental.start_date.date() > date_type.today(),
            'is_active': rental.start_date.date() <= date_type.today() <= rental.end_date.date(),
            'is_past': rental.end_date.date() < date_type.today()
        })
    
    return jsonify(rentals_data)

@app.route('/api/admin/rentals/<int:rental_id>/status', methods=['PUT'])
def update_rental_status_admin(rental_id):
    """API to approve/reject/cancel rental requests"""
    if not is_admin():
        return jsonify({'success': False, 'error': 'Admin access required'}), 403
    
    rental = Rental.query.get_or_404(rental_id)
    data = request.get_json()
    
    if 'status' not in data:
        return jsonify({'success': False, 'error': 'Status is required'}), 400
    
    try:
        old_status = rental.status
        new_status = data['status']
        
        # Validate status transition
        valid_statuses = ['approved', 'rejected', 'cancelled']
        if new_status not in valid_statuses:
            return jsonify({'success': False, 'error': f'Invalid status. Must be one of: {", ".join(valid_statuses)}'}), 400
        
        rental.status = new_status
        
        # Add notes if provided
        if 'notes' in data:
            if rental.admin_notes:
                rental.admin_notes += f"\n{data['notes']}"
            else:
                rental.admin_notes = data['notes']
        
        db.session.commit()
        
        return jsonify({
            'success': True, 
            'message': f'Rental request {new_status} successfully!',
            'rental_id': rental.id,
            'car_id': rental.car_id
        })
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'error': str(e)}), 500

@app.route('/api/admin/rentals/<int:rental_id>', methods=['DELETE'])
def delete_rental_admin(rental_id):
    """API to delete a rental request (for cancellations)"""
    if not is_admin():
        return jsonify({'success': False, 'error': 'Admin access required'}), 403
    
    rental = Rental.query.get_or_404(rental_id)
    
    try:
        db.session.delete(rental)
        db.session.commit()
        
        return jsonify({
            'success': True, 
            'message': 'Rental request deleted successfully!'
        })
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'error': str(e)}), 500

# =================== ERROR HANDLERS ===================
@app.errorhandler(404)
def not_found_error(error):
    return jsonify({'success': False, 'error': 'Not found'}), 404

@app.errorhandler(500)
def internal_error(error):
    db.session.rollback()
    return jsonify({'success': False, 'error': 'Internal server error'}), 500

@app.errorhandler(403)
def forbidden_error(error):
    return jsonify({'success': False, 'error': 'Forbidden'}), 403

# =================== MAIN ===================
if __name__ == '__main__':
    # Create necessary directories
    os.makedirs('static/images', exist_ok=True)
    os.makedirs('templates', exist_ok=True)
    os.makedirs('static/js', exist_ok=True)
    
    # Initialize database
    init_database()
    
    print("🚗 Starting Car Rental Application...")
    print("🌐 Server will run at: http://localhost:5000")
    print("🔑 Admin login: admin@example.com / admin123")
    print("👤 User login: user@example.com / user123")
    print("📅 Car availability is now properly date-based!")
    
    app.run(debug=True, port=5000, host='0.0.0.0')