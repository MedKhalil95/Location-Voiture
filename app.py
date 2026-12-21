# app.py
import os
from flask import Flask, render_template, jsonify, request, redirect, session, url_for, flash
from flask_migrate import Migrate
from models import db, User, Car, Rental
from werkzeug.security import generate_password_hash, check_password_hash
from datetime import datetime, date as date_type, timedelta
import logging
from werkzeug.utils import secure_filename
from sqlalchemy import inspect, text
import re

# Initialize Flask app
app = Flask(__name__)
app.config['SECRET_KEY'] = os.environ.get('SECRET_KEY', os.urandom(24))
# Database configuration
database_url = os.environ.get('DATABASE_URL', 'sqlite:///car_rental.db')

# Fix PostgreSQL URL format for SQLAlchemy
if database_url and database_url.startswith('postgres://'):
    database_url = database_url.replace('postgres://', 'postgresql://', 1)

app.config['SQLALCHEMY_DATABASE_URI'] = database_url
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False

# Initialize database and migration
db.init_app(app)
migrate = Migrate(app, db)

# Enable logging
logging.basicConfig(level=logging.DEBUG)
app.config['UPLOAD_FOLDER'] = 'static/images'
app.config['MAX_CONTENT_LENGTH'] = 16 * 1024 * 1024  # 16MB max file size
app.config['ALLOWED_EXTENSIONS'] = {'png', 'jpg', 'jpeg', 'gif', 'webp' , 'jfif' , 'bmp', 'tiff', 'svg', 'heic', 'avif', 'apng', 'raw', 'ico', 'pdf', 'eps'}

def _parse_bool(value, default=True):
    if value is None:
        return default
    if isinstance(value, bool):
        return value
    if isinstance(value, (int, float)):
        return bool(value)
    return str(value).strip().lower() in ('true', '1', 'yes', 'on')

def ensure_schema_columns():
    """Safely add new columns to existing SQLite/PostgreSQL databases."""
    try:
        inspector = inspect(db.engine)
        table_names = inspector.get_table_names()

        if 'car' in table_names:
            car_cols = {c['name'] for c in inspector.get_columns('car')}
            if 'discount_rate' not in car_cols:
                db.session.execute(text("ALTER TABLE car ADD COLUMN discount_rate FLOAT NOT NULL DEFAULT 5.0"))
            if 'discount_min_days' not in car_cols:
                db.session.execute(text("ALTER TABLE car ADD COLUMN discount_min_days INTEGER NOT NULL DEFAULT 5"))

        if 'rental' in table_names:
            rental_cols = {c['name'] for c in inspector.get_columns('rental')}
            if 'original_price' not in rental_cols:
                db.session.execute(text("ALTER TABLE rental ADD COLUMN original_price FLOAT"))
            if 'discount_rate' not in rental_cols:
                db.session.execute(text("ALTER TABLE rental ADD COLUMN discount_rate FLOAT NOT NULL DEFAULT 0.0"))
            if 'admin_price_override' not in rental_cols:
                db.session.execute(text("ALTER TABLE rental ADD COLUMN admin_price_override FLOAT"))

        db.session.commit()
    except Exception as e:
        db.session.rollback()
        print(f"Schema check warning: {e}")

# Initialize database on startup
def initialize_app():
    """Initialize the application - create tables and default data"""
    with app.app_context():
        try:
            # Create tables
            db.create_all()
            ensure_schema_columns()
            print("✅ Database tables created/checked")
            
            # Create admin if doesn't exist
            admin = User.query.filter_by(email='admin@example.com').first()
            if not admin:
                admin = User(
                    username='admin',
                    email='admin@example.com',
                    password=generate_password_hash('admin123'),
                    is_admin=True,
                    is_active=True
                )
                db.session.add(admin)
                print("✅ Admin user created")
            
            # Check if cars exist
            if Car.query.count() == 0:
                sample_cars = [
                    Car(name='Ford Focus', 
                        description='Compact and fuel-efficient sedan', 
                        price_per_day=100.0, 
                        image_filename='focus.jpg',
                        available=True),
                    Car(name='Suzuki Celerio', 
                        description='Small and economical hatchback', 
                        price_per_day=80.0, 
                        image_filename='suzuki-celerio.jpg',
                        available=True),
                    Car(name='Citroen C3', 
                        description='Comfortable French hatchback', 
                        price_per_day=80.0, 
                        image_filename='C3.jpg',
                        available=True),
                    Car(name='Volkswagen Golf 7', 
                        description='Premium German hatchback', 
                        price_per_day=100.0, 
                        image_filename='golf7.jpg',
                        available=True),
                    Car(name='Peugeot 208',
                        description='Stylish and efficient hatchback', 
                        price_per_day=120.0, 
                        image_filename='peugeot208.jpg',
                        available=True),
                    Car(name='Hyundai i10',
                        description='Compact and economical hatchback', 
                        price_per_day=100.0, 
                        image_filename='hyundai-i10.jpg',
                        available=True)
                ]
                db.session.add_all(sample_cars)
                print("✅ Sample cars created")
            
            db.session.commit()
            print("✅ Database initialization complete!")
            
        except Exception as e:
            print(f"❌ Error initializing database: {e}")
            db.session.rollback()
def allowed_file(filename):
    return '.' in filename and \
           filename.rsplit('.', 1)[1].lower() in app.config['ALLOWED_EXTENSIONS']

def save_uploaded_file(file):
    if file and allowed_file(file.filename):
        # Generate unique filename
        timestamp = datetime.now().strftime('%Y%m%d_%H%M%S')
        original_name = secure_filename(file.filename)
        filename = f"{timestamp}_{original_name}"
        
        # Save file
        file_path = os.path.join(app.config['UPLOAD_FOLDER'], filename)
        file.save(file_path)
        return filename
    return None
# Function to get image URL
def get_car_image_url(filename):
    """Generate URL for car image with fallback"""
    if not filename:
        return url_for('static', filename='images/default-car.jpg')
    
    # Check if file exists locally
    image_path = os.path.join(app.config['UPLOAD_FOLDER'], filename)
    
    if os.path.exists(image_path):
        return url_for('static', filename=f'images/{filename}')
    else:
        # Return default image if file doesn't exist
        return url_for('static', filename='images/default-car.jpg')
# Helper Functions
def is_admin():
    """Check if current user is admin"""
    return session.get('is_admin', False)

def is_logged_in():
    """Check if user is logged in"""
    return 'user_id' in session

def check_car_availability_for_date(car_id, check_date):
    """Check if car is available on a specific date"""
    try:
        overlapping_rentals = Rental.query.filter(
            Rental.car_id == car_id,
            Rental.status == 'approved',
            Rental.start_date <= check_date,
            Rental.end_date >= check_date
        ).first()
        
        return overlapping_rentals is None
    except Exception as e:
        print(f"Error checking availability: {e}")
        return True

def check_car_availability_for_period(car_id, start_date, end_date):
    """Check if car is available for a specific period"""
    try:
        overlapping_rentals = Rental.query.filter(
            Rental.car_id == car_id,
            Rental.status == 'approved',
            Rental.start_date <= end_date,
            Rental.end_date >= start_date
        ).first()
        
        return overlapping_rentals is None
    except Exception as e:
        print(f"Error checking period availability: {e}")
        return True

def get_car_booked_dates(car_id):
    """Get all booked dates for a car (approved rentals only)"""
    try:
        booked_dates = []
        approved_rentals = Rental.query.filter(
            Rental.car_id == car_id,
            Rental.status == 'approved'
        ).all()
        
        for rental in approved_rentals:
            if rental.start_date and rental.end_date:
                start = rental.start_date.date()
                end = rental.end_date.date()
                current = start
                
                while current <= end:
                    booked_dates.append(current.strftime('%Y-%m-%d'))
                    current += timedelta(days=1)
        
        return booked_dates
    except Exception as e:
        print(f"Error getting booked dates: {e}")
        return []

def is_car_available_today(car_id):
    """Check if car is available today"""
    try:
        today = date_type.today()
        return check_car_availability_for_date(car_id, today)
    except Exception as e:
        print(f"Error checking today availability: {e}")
        return True

def get_next_available_date(car_id):
    """Get the next available date for a car (if currently booked)"""
    try:
        today = date_type.today()
        approved_rentals = Rental.query.filter(
            Rental.car_id == car_id,
            Rental.status == 'approved',
            Rental.end_date >= today
        ).order_by(Rental.end_date.asc()).all()
        
        if not approved_rentals:
            return None
        
        current_date = today
        for rental in approved_rentals:
            if current_date < rental.start_date.date():
                return current_date.strftime('%Y-%m-%d')
            if current_date <= rental.end_date.date():
                current_date = rental.end_date.date() + timedelta(days=1)
        
        return current_date.strftime('%Y-%m-%d')
    except Exception as e:
        print(f"Error getting next available date: {e}")
        return None

# Initialize database
def init_database():
    with app.app_context():
        try:
            # Only create tables if they don't exist
            db.create_all()
            print("✅ Database tables checked/created")
            
            # Check if admin exists
            admin = User.query.filter_by(email='admin@example.com').first()
            if not admin:
                admin = User(
                    username='admin',
                    email='admin@example.com',
                    password=generate_password_hash('admin123'),
                    is_admin=True,
                    is_active=True
                )
                db.session.add(admin)
                print("✅ Admin user created")
            
            # Check if cars exist
            if Car.query.count() == 0:
                sample_cars = [
                    Car(name='Ford Focus', 
                        description='Compact and fuel-efficient sedan', 
                        price_per_day=100.0, 
                        image_filename='focus.jpg',
                        available=True),
                    Car(name='Suzuki Celerio', 
                        description='Small and economical hatchback', 
                        price_per_day=80.0, 
                        image_filename='suzuki-celerio.jpg',
                        available=True),
                    Car(name='Citroen C3', 
                        description='Comfortable French hatchback', 
                        price_per_day=80.0, 
                        image_filename='C3.jpg',
                        available=True),
                    Car(name='Volkswagen Golf 7', 
                        description='Premium German hatchback', 
                        price_per_day=100.0, 
                        image_filename='golf7.jpg',
                        available=True),
                    Car(name='Peugeot 208',
                        description='Stylish and efficient hatchback', 
                        price_per_day=120.0, 
                        image_filename='peugeot208.jpg',
                        available=True),
                    Car(name='Hyundai i10',
                        description='Compact and economical hatchback', 
                        price_per_day=100.0, 
                        image_filename='hyundai-i10.jpg',
                        available=True)
                ]
                db.session.add_all(sample_cars)
                print("✅ Sample cars created")
            
            db.session.commit()
            print("✅ Database initialization complete!")
            
        except Exception as e:
            print(f"❌ Error initializing database: {e}")
            db.session.rollback()
   
            # =================== PUBLIC ROUTES ===================
@app.before_request
def initialize_on_first_request():
    if not hasattr(app, 'db_initialized'):
        initialize_app()
        app.db_initialized = True    
@app.route('/')
def index():
    """Public homepage - shows available cars only"""
    return render_template('index.html', today=date_type.today().strftime('%Y-%m-%d'))

@app.route('/api/cars')
def get_available_cars():
    """API to get all cars with real-time availability"""
    try:
        cars = Car.query.all()
        cars_data = []
        
        for car in cars:
            try:
                available_today = is_car_available_today(car.id)
                booked_dates = get_car_booked_dates(car.id)
                next_available = get_next_available_date(car.id) if booked_dates else None
                
                is_enabled = bool(car.available)
                cars_data.append({
                    'id': car.id,
                    'name': car.name,
                    'description': car.description,
                    'price_per_day': float(car.price_per_day),
                    'discount_rate': float(car.discount_rate if car.discount_rate is not None else 5.0),
                    'discount_min_days': int(car.discount_min_days if car.discount_min_days is not None else 5),
                    'image_url': get_car_image_url(car.image_filename),
                    'available': is_enabled and available_today,
                    'car_available': is_enabled,
                    'is_disabled': not is_enabled,
                    'is_booked_today': not available_today,
                    'booked_dates': booked_dates,
                    'next_available_date': next_available if is_enabled else None
                })
            except Exception as e:
                print(f"Error processing car {car.id}: {e}")
                # Add car with minimal data
                cars_data.append({
                    'id': car.id,
                    'name': car.name,
                    'description': car.description,
                    'price_per_day': car.price_per_day,
                    'image_url': get_car_image_url(car.image_filename),
                    'available': bool(car.available),
                    'car_available': bool(car.available),
                    'is_disabled': not bool(car.available),
                    'is_booked_today': False,
                    'discount_rate': float(car.discount_rate if car.discount_rate is not None else 5.0),
                    'discount_min_days': int(car.discount_min_days if car.discount_min_days is not None else 5),
                    'booked_dates': [],
                    'next_available_date': None
                })
        
        return jsonify(cars_data)
    except Exception as e:
        print(f"Error in get_available_cars: {e}")
        # Return empty array instead of error
        return jsonify([])

@app.route('/api/cars/<int:car_id>/availability')
def check_car_availability_api(car_id):
    """API to check car availability for specific dates"""
    try:
        start_date_str = request.args.get('start_date')
        end_date_str = request.args.get('end_date')
        
        if not start_date_str or not end_date_str:
            return jsonify({'error': 'Start date and end date are required'}), 400
        
        start_date = datetime.strptime(start_date_str, '%Y-%m-%d').date()
        end_date = datetime.strptime(end_date_str, '%Y-%m-%d').date()
        
        if start_date > end_date:
            return jsonify({'error': 'Start date must be before end date'}), 400
        
        car = Car.query.get_or_404(car_id)
        if not car.available:
            return jsonify({
                'car_id': car_id,
                'start_date': start_date_str,
                'end_date': end_date_str,
                'available': False,
                'is_disabled': True,
                'booked_periods': [],
                'message': 'This car is currently disabled and unavailable.'
            })
        is_available = check_car_availability_for_period(car_id, start_date, end_date)
        
        booked_periods = []
        if not is_available:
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
    except Exception as e:
        print(f"Error in check_car_availability_api: {e}")
        return jsonify({'error': str(e)}), 500
    
@app.route('/api/cars/<int:car_id>/booked-dates')
def get_car_booked_dates_api(car_id):
    """API to get booked dates for a specific car"""
    Car.query.get_or_404(car_id)
    return jsonify({'car_id': car_id, 'booked_dates': get_car_booked_dates(car_id)})

@app.route('/rent/<int:car_id>')
def rent_car_page(car_id):
    """Page to rent a specific car with pre-selected dates and location"""
    car = Car.query.get_or_404(car_id)

    if not car.available:
        flash('This car is currently unavailable for rental.')
        return redirect('/')

    # Get dates and pickup location from query parameters
    start_date_param = request.args.get('start_date')
    end_date_param = request.args.get('end_date')
    pickup_location_param = request.args.get('pickup_location')

    # Validate required parameters
    if not start_date_param or not end_date_param or not pickup_location_param:
        flash('Please select rental dates and pickup location first')
        return redirect('/')

    try:
        start_date = datetime.strptime(start_date_param, '%Y-%m-%d').date()
        end_date = datetime.strptime(end_date_param, '%Y-%m-%d').date()

        if start_date < date_type.today():
            flash('Start date cannot be in the past')
            return redirect('/')

        if start_date > end_date:
            flash('End date must be after start date')
            return redirect('/')

        # Calculate days and discounted price
        days = (end_date - start_date).days + 1
        pricing = car.calculate_price(days)

        car_dict = {
            'id': car.id,
            'name': car.name,
            'description': car.description,
            'price_per_day': float(car.price_per_day),
            'discount_rate': float(car.discount_rate if car.discount_rate is not None else 5.0),
            'discount_min_days': int(car.discount_min_days if car.discount_min_days is not None else 5),
            'image_url': get_car_image_url(car.image_filename),
        }

        return render_template('rent.html',
                              car=car_dict,
                              start_date=start_date_param,
                              end_date=end_date_param,
                              pickup_location=pickup_location_param,
                              days=days,
                              original_price=f"{pricing['original_price']:.2f}",
                              discount_rate=pricing['discount_rate'],
                              has_discount=pricing['has_discount'],
                              savings=f"{pricing['savings']:.2f}",
                              total_price=f"{pricing['final_price']:.2f}")
        
    except Exception as e:
        print(f"Error in rent_car_page: {e}")
        flash('Invalid rental parameters')
        return redirect('/')
@app.route('/api/rent', methods=['POST'])
def create_rental_request():
    """Create a rental request (NO login required)"""
    try:
        data = request.get_json()
        
        required_fields = ['car_id', 'start_date', 'end_date', 
                          'customer_name', 'customer_phone', 
                          'customer_address', 'pickup_location']
        
        if 'car_id' not in data or not data['car_id']:
            return jsonify({'success': False, 'error': 'Car ID is required'}), 400
        
        missing_fields = [field for field in required_fields if field not in data or not data[field]]
        if missing_fields:
            return jsonify({
                'success': False, 
                'error': f'Missing required fields: {", ".join(missing_fields)}'
            }), 400
        
        # Validate phone number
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
        if not car.available:
            return jsonify({'success': False, 'error': 'This car is currently disabled and unavailable.'}), 400
        
        # Check availability
        is_available = check_car_availability_for_period(car.id, start_date.date(), end_date.date())
        
        if not is_available:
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
        
        pricing = car.calculate_price(days)
        
        # Create rental without user_id (guest rental)
        rental = Rental(
            user_id=None,  # Guest rental
            car_id=int(data['car_id']),
            start_date=start_date,
            end_date=end_date,
            original_price=pricing['original_price'],
            discount_rate=pricing['discount_rate'],
            total_price=pricing['final_price'],
            status='pending',
            customer_name=data['customer_name'],
            customer_phone=str(data['customer_phone']).strip(),
            customer_address=data['customer_address'],
            pickup_location=data['pickup_location']
        )
        
        db.session.add(rental)
        db.session.commit()
        
        print(f"✅ Guest rental created: ID {rental.id} for car {car.name}")
        
        return jsonify({
            'success': True, 
            'message': 'Rental request submitted successfully! Our team will contact you soon.',
            'rental_id': rental.id,
            'tracking_code': f"RENT-{rental.id:06d}"  # Generate tracking code
        })
    except Exception as e:
        db.session.rollback()
        print(f"❌ Error creating rental: {str(e)}")
        return jsonify({'success': False, 'error': str(e)}), 500

# =================== RENTAL STATUS CHECK ===================
# =================== RENTAL STATUS CHECK BY PHONE ===================
@app.route('/check-rental')
def check_rental_page():
    """Page to check rental status by phone only"""
    return render_template('check_rental.html')

@app.route('/api/check-rental-by-phone', methods=['POST'])
def check_rental_by_phone():
    """API to check all rentals by phone number"""
    try:
        data = request.get_json()
        
        if 'phone' not in data or not data['phone']:
            return jsonify({'success': False, 'error': 'Phone number is required'}), 400
        
        # Clean phone number
        phone = str(data['phone']).strip().replace(' ', '').replace('-', '')
        
        # Validate phone format
        if not phone.isdigit() or len(phone) != 8:
            return jsonify({'success': False, 'error': 'Phone number must be exactly 8 digits'}), 400
        
        # Find all rentals for this phone number
        rentals = Rental.query.filter(
            Rental.customer_phone.like(f'%{phone}%')
        ).order_by(Rental.created_at.desc()).all()
        
        if not rentals:
            return jsonify({
                'success': True,
                'message': 'No rentals found for this phone number',
                'rentals': []
            })
        
        rentals_data = []
        for rental in rentals:
            car = Car.query.get(rental.car_id)
            
            rentals_data.append({
                'id': rental.id,
                'tracking_code': f"RENT-{rental.id:06d}",
                'car_name': car.name if car else 'Unknown Car',
                'car_image': get_car_image_url(car.image_filename) if car else '/static/images/default-car.jpg',
                'start_date': rental.start_date.strftime('%Y-%m-%d'),
                'end_date': rental.end_date.strftime('%Y-%m-%d'),
                'total_price': float(rental.total_price),
                'original_price': float(rental.original_price) if rental.original_price is not None else float(rental.total_price),
                'discount_rate': float(rental.discount_rate or 0.0),
                'admin_price_override': float(rental.admin_price_override) if rental.admin_price_override is not None else None,
                'status': rental.status,
                'status_display': rental.status.capitalize(),
                'created_at': rental.created_at.strftime('%Y-%m-%d %H:%M'),
                'customer_name': rental.customer_name,
                'customer_phone': rental.customer_phone,
                'pickup_location': rental.pickup_location,
                'admin_notes': rental.admin_notes,
                'days': rental.days,
                'is_approved': rental.status == 'approved',
                'is_pending': rental.status == 'pending',
                'is_rejected': rental.status == 'rejected',
                'is_completed': rental.status == 'completed',
                'is_cancelled': rental.status == 'cancelled'
            })
        
        return jsonify({
            'success': True,
            'message': f'Found {len(rentals)} rental(s)',
            'rentals': rentals_data
        })
        
    except Exception as e:
        print(f"❌ Error checking rental by phone: {str(e)}")
        return jsonify({'success': False, 'error': str(e)}), 500

@app.route('/api/get-rental-details', methods=['POST'])
def get_rental_details():
    """API to get detailed information for a specific rental"""
    try:
        data = request.get_json()
        
        if 'rental_id' not in data or not data['rental_id']:
            return jsonify({'success': False, 'error': 'Rental ID is required'}), 400
        
        if 'phone' not in data or not data['phone']:
            return jsonify({'success': False, 'error': 'Phone number is required'}), 400
        
        # Clean inputs
        rental_id = int(data['rental_id'])
        phone = str(data['phone']).strip().replace(' ', '').replace('-', '')
        
        # Find rental
        rental = Rental.query.get(rental_id)
        
        if not rental:
            return jsonify({'success': False, 'error': 'Rental not found'}), 404
        
        # Verify phone number matches
        rental_phone = str(rental.customer_phone).strip().replace(' ', '').replace('-', '')
        
        if rental_phone != phone:
            return jsonify({'success': False, 'error': 'Phone number does not match this rental'}), 403
        
        # Get car info
        car = Car.query.get(rental.car_id)
        
        rental_data = {
            'id': rental.id,
            'tracking_code': f"RENT-{rental.id:06d}",
            'car_name': car.name if car else 'Unknown Car',
            'car_image': get_car_image_url(car.image_filename) if car else '/static/images/default-car.jpg',
            'start_date': rental.start_date.strftime('%Y-%m-%d'),
            'end_date': rental.end_date.strftime('%Y-%m-%d'),
            'total_price': float(rental.total_price),
            'original_price': float(rental.original_price) if rental.original_price is not None else float(rental.total_price),
            'discount_rate': float(rental.discount_rate or 0.0),
            'admin_price_override': float(rental.admin_price_override) if rental.admin_price_override is not None else None,
            'status': rental.status,
            'status_display': rental.status.capitalize(),
            'created_at': rental.created_at.strftime('%Y-%m-%d %H:%M'),
            'customer_name': rental.customer_name,
            'customer_phone': rental.customer_phone,
            'customer_address': rental.customer_address,
            'pickup_location': rental.pickup_location,
            'admin_notes': rental.admin_notes or "No notes from admin yet.",
            'days': rental.days,
            'is_approved': rental.status == 'approved',
            'is_pending': rental.status == 'pending',
            'is_rejected': rental.status == 'rejected',
            'is_completed': rental.status == 'completed',
            'is_cancelled': rental.status == 'cancelled'
        }
        
        return jsonify({
            'success': True,
            'message': 'Rental details retrieved',
            'rental': rental_data
        })
        
    except Exception as e:
        print(f"❌ Error getting rental details: {str(e)}")
        return jsonify({'success': False, 'error': str(e)}), 500
# =================== AUTH ROUTES (Admin Only) ===================
@app.route('/login', methods=['GET', 'POST'])
def login():
    """Login page - ONLY for admin access"""
    # If user is already logged in as admin, redirect to admin dashboard
    if is_admin():
        return redirect('/admin/dashboard')
    
    if request.method == 'POST':
        try:
            data = request.get_json()
            user = User.query.filter_by(email=data['email']).first()
            
            if user and check_password_hash(user.password, data['password']) and user.is_admin:
                session['user_id'] = user.id
                session['username'] = user.username
                session['is_admin'] = user.is_admin
                
                # Update last login
                user.last_login = datetime.utcnow()
                db.session.commit()
                
                return jsonify({
                    'success': True, 
                    'is_admin': user.is_admin,
                    'username': user.username,
                    'message': 'Admin login successful!'
                })
            
            return jsonify({'success': False, 'error': 'Invalid admin credentials'}), 401
        except Exception as e:
            return jsonify({'success': False, 'error': str(e)}), 400
    
    return render_template('login.html')

@app.route('/register')
def register():
    """Register page - redirects to homepage (users don't need to register)"""
    return redirect('/')

@app.route('/logout')
def logout():
    """Logout user (only for admin)"""
    session.clear()
    return redirect('/')

# =================== ADMIN ROUTES ===================
@app.route('/admin/dashboard')
def admin_dashboard():
    """Admin dashboard - requires admin login"""
    if not is_admin():
        return redirect('/login')
    return render_template('admin_dashboard.html')

@app.route('/admin/rental-requests')
def admin_rental_requests():
    """Admin page to view and manage rental requests"""
    if not is_admin():
        return redirect('/login')
    return render_template('admin_rental_requests.html')

@app.route('/admin/cars')
def admin_cars_page():
    """Admin page to manage cars"""
    if not is_admin():
        return redirect('/login')
    return render_template('admin_cars.html')

@app.route('/admin/users')
def admin_users_page():
    """Admin page to manage users"""
    if not is_admin():
        return redirect('/login')
    return render_template('admin_users.html')


@app.route('/admin/active-rentals')
def admin_active_rentals_page():
    """Admin page to view and manage active rentals"""
    if not is_admin():
        return redirect('/login')
    return render_template('admin_active_rentals.html')

# =================== ADMIN APIs ===================
@app.route('/api/admin/pending-rentals')
def get_pending_rentals_admin():
    """API to get pending rental requests for admin"""
    if not is_admin():
        return jsonify({'success': False, 'error': 'Admin access required'}), 403
    
    try:
        rentals = Rental.query.filter_by(status='pending').order_by(Rental.created_at.desc()).all()
        rentals_data = []
        
        for rental in rentals:
            user_name = rental.user.username if rental.user else "Guest"
            user_email = rental.user.email if rental.user else "N/A (Guest)"
            
            rentals_data.append({
                'id': rental.id,
                'tracking_code': f"RENT-{rental.id:06d}",
                'user': user_name,
                'user_email': user_email,
                'car': rental.car.name,
                'car_id': rental.car_id,
                'car_image': get_car_image_url(rental.car.image_filename),
                'start_date': rental.start_date.strftime('%Y-%m-%d'),
                'end_date': rental.end_date.strftime('%Y-%m-%d'),
                'total_price': float(rental.total_price),
                'original_price': float(rental.original_price) if rental.original_price is not None else float(rental.total_price),
                'discount_rate': float(rental.discount_rate or 0.0),
                'admin_price_override': float(rental.admin_price_override) if rental.admin_price_override is not None else None,
                'status': rental.status,
                'created_at': rental.created_at.strftime('%Y-%m-%d %H:%M'),
                'days': rental.days,
                'customer_name': rental.customer_name,
                'customer_phone': rental.customer_phone,
                'customer_address': rental.customer_address,
                'pickup_location': rental.pickup_location,
                'is_future': rental.start_date.date() > date_type.today(),
                'is_active': rental.start_date.date() <= date_type.today() <= rental.end_date.date(),
                'is_past': rental.end_date.date() < date_type.today(),
                'is_guest': rental.user_id is None
            })
        
        return jsonify(rentals_data)
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/admin/all-rentals')
def get_all_rentals_admin():
    """API to get all rental requests for admin"""
    if not is_admin():
        return jsonify({'success': False, 'error': 'Admin access required'}), 403
    
    try:
        rentals = Rental.query.order_by(Rental.created_at.desc()).all()
        rentals_data = []
        
        for rental in rentals:
            user_name = rental.user.username if rental.user else "Guest"
            
            rentals_data.append({
                'id': rental.id,
                'tracking_code': f"RENT-{rental.id:06d}",
                'user': user_name,
                'car': rental.car.name,
                'car_id': rental.car_id,
                'start_date': rental.start_date.strftime('%Y-%m-%d'),
                'end_date': rental.end_date.strftime('%Y-%m-%d'),
                'total_price': float(rental.total_price),
                'original_price': float(rental.original_price) if rental.original_price is not None else float(rental.total_price),
                'discount_rate': float(rental.discount_rate or 0.0),
                'admin_price_override': float(rental.admin_price_override) if rental.admin_price_override is not None else None,
                'status': rental.status,
                'created_at': rental.created_at.strftime('%Y-%m-%d %H:%M'),
                'customer_name': rental.customer_name,
                'customer_phone': rental.customer_phone,
                'pickup_location': rental.pickup_location,
                'admin_notes': rental.admin_notes,
                'days': rental.days,
                'is_future': rental.start_date.date() > date_type.today(),
                'is_active': rental.start_date.date() <= date_type.today() <= rental.end_date.date(),
                'is_past': rental.end_date.date() < date_type.today(),
                'is_guest': rental.user_id is None
            })
        
        return jsonify(rentals_data)
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/admin/cars')
def get_all_cars_admin():
    """API to get all cars for admin management"""
    if not is_admin():
        return jsonify({'success': False, 'error': 'Admin access required'}), 403
    
    try:
        cars = Car.query.order_by(Car.id).all()
        cars_data = []
        
        for car in cars:
            available_today = is_car_available_today(car.id)
            booked_dates = get_car_booked_dates(car.id)
            next_available = get_next_available_date(car.id) if booked_dates else None
            
            cars_data.append({
                'id': car.id,
                'name': car.name,
                'description': car.description,
                'price_per_day': float(car.price_per_day),
                'discount_rate': float(car.discount_rate if car.discount_rate is not None else 5.0),
                'discount_min_days': int(car.discount_min_days if car.discount_min_days is not None else 5),
                'image_url': get_car_image_url(car.image_filename),
                'available': bool(car.available),
                'is_booked_today': not available_today,
                'booked_dates': booked_dates,
                'next_available_date': next_available,
                'image_filename': car.image_filename,
                'created_at': car.created_at.strftime('%Y-%m-%d %H:%M') if car.created_at else 'N/A'
            })
        
        return jsonify(cars_data)
    except Exception as e:
        print(f"Error in get_all_cars_admin: {e}")
        return jsonify({'error': str(e)}), 500

@app.route('/api/admin/cars/<int:car_id>', methods=['PUT'])
def update_car_admin(car_id):
    """API to update car information with optional file upload"""
    if not is_admin():
        return jsonify({'success': False, 'error': 'Admin access required'}), 403
    
    try:
        car = Car.query.get_or_404(car_id)
        
        # Debug print
        print(f"🔍 Debug - Updating car {car_id}")
        print(f"  Content-Type: {request.content_type}")
        print(f"  Has files: {bool(request.files)}")
        print(f"  Form data: {request.form}")
        
        # Check if request contains files (multipart/form-data)
        if 'multipart/form-data' in request.content_type:
            image_file = request.files.get('image')
            if image_file:
                print(f"  Image file received: {image_file.filename}")
                # Delete old image if exists
                if car.image_filename:
                    old_image_path = os.path.join(app.config['UPLOAD_FOLDER'], car.image_filename)
                    if os.path.exists(old_image_path):
                        os.remove(old_image_path)
                
                # Save new image
                car.image_filename = save_uploaded_file(image_file)
                print(f"  New image saved: {car.image_filename}")
            
            # Get other form data
            if 'name' in request.form:
                car.name = request.form.get('name')
                print(f"  Name updated: {car.name}")
            
            if 'description' in request.form:
                car.description = request.form.get('description')
                print(f"  Description updated")
            
            if 'price_per_day' in request.form:
                try:
                    new_price = float(request.form.get('price_per_day'))
                    if new_price <= 0:
                        return jsonify({'success': False, 'error': 'Price must be greater than 0'}), 400
                    car.price_per_day = new_price
                    print(f"  Price updated: {car.price_per_day}")
                except ValueError:
                    return jsonify({'success': False, 'error': 'Invalid price format'}), 400
            
            if 'discount_rate' in request.form:
                try:
                    rate = float(request.form.get('discount_rate'))
                    if rate < 0 or rate > 100:
                        return jsonify({'success': False, 'error': 'Discount rate must be between 0 and 100'}), 400
                    car.discount_rate = rate
                except ValueError:
                    return jsonify({'success': False, 'error': 'Invalid discount rate'}), 400

            if 'discount_min_days' in request.form:
                try:
                    car.discount_min_days = max(1, int(request.form.get('discount_min_days')))
                except ValueError:
                    return jsonify({'success': False, 'error': 'Invalid minimum days'}), 400

            if 'available' in request.form:
                car.available = _parse_bool(request.form.get('available'), car.available)
                print(f"  Available updated: {car.available}")
        else:
            # JSON request for backward compatibility
            data = request.get_json()
            if 'name' in data:
                car.name = data['name']
            if 'description' in data:
                car.description = data['description']
            if 'price_per_day' in data:
                try:
                    new_price = float(data['price_per_day'])
                    if new_price <= 0:
                        return jsonify({'success': False, 'error': 'Price must be greater than 0'}), 400
                    car.price_per_day = new_price
                except ValueError:
                    return jsonify({'success': False, 'error': 'Invalid price format'}), 400
            if 'discount_rate' in data:
                try:
                    rate = float(data['discount_rate'])
                    if rate < 0 or rate > 100:
                        return jsonify({'success': False, 'error': 'Discount rate must be between 0 and 100'}), 400
                    car.discount_rate = rate
                except (ValueError, TypeError):
                    return jsonify({'success': False, 'error': 'Invalid discount rate'}), 400
            if 'discount_min_days' in data:
                try:
                    car.discount_min_days = max(1, int(data['discount_min_days']))
                except (ValueError, TypeError):
                    return jsonify({'success': False, 'error': 'Invalid minimum days'}), 400
            if 'available' in data:
                car.available = _parse_bool(data['available'], car.available)
        
        db.session.commit()
        print(f"✅ Car {car_id} updated successfully")
        
        return jsonify({
            'success': True, 
            'message': 'Car updated successfully!',
            'car': {
                'id': car.id,
                'name': car.name,
                'description': car.description,
                'price_per_day': float(car.price_per_day),
                'discount_rate': float(car.discount_rate if car.discount_rate is not None else 5.0),
                'discount_min_days': int(car.discount_min_days if car.discount_min_days is not None else 5),
                'available': bool(car.available),
                'image_url': get_car_image_url(car.image_filename)
            }
        })
    except Exception as e:
        db.session.rollback()
        print(f"❌ Error updating car: {str(e)}")
        return jsonify({'success': False, 'error': str(e)}), 500
@app.route('/api/admin/cars/<int:car_id>', methods=['DELETE'])
def delete_car_admin(car_id):
    """API to delete a car"""
    if not is_admin():
        return jsonify({'success': False, 'error': 'Admin access required'}), 403
    
    try:
        car = Car.query.get_or_404(car_id)
        
        # Check if car has active rentals
        active_rentals = Rental.query.filter(
            Rental.car_id == car_id,
            Rental.status.in_(['pending', 'approved'])
        ).count()
        
        if active_rentals > 0:
            return jsonify({
                'success': False, 
                'error': f'Cannot delete car with {active_rentals} active rental(s).'
            }), 400
        
        db.session.delete(car)
        db.session.commit()
        
        return jsonify({
            'success': True, 
            'message': 'Car deleted successfully!'
        })
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'error': str(e)}), 500

@app.route('/api/admin/cars', methods=['POST'])
def add_car_admin():
    """API to add a new car with file upload"""
    if not is_admin():
        return jsonify({'success': False, 'error': 'Admin access required'}), 403
    
    try:
        # Check if request is multipart/form-data (file upload)
        if request.files:
            image_file = request.files.get('image')
            image_filename = save_uploaded_file(image_file) if image_file else None
            
            # Get other form data - fix the field names
            name = request.form.get('name')
            description = request.form.get('description')
            price_per_day = request.form.get('price_per_day')
            discount_rate = request.form.get('discount_rate', '5')
            discount_min_days = request.form.get('discount_min_days', '5')
            available = _parse_bool(request.form.get('available'), True)
        else:
            # Fallback to JSON for backward compatibility
            data = request.get_json()
            name = data.get('name')
            description = data.get('description')
            price_per_day = data.get('price_per_day')
            discount_rate = data.get('discount_rate', 5)
            discount_min_days = data.get('discount_min_days', 5)
            available = _parse_bool(data.get('available'), True)
            image_filename = data.get('image_filename')
        
        # Debug print
        print(f"🔍 Debug - Received data:")
        print(f"  Name: {name}")
        print(f"  Description: {description}")
        print(f"  Price: {price_per_day}")
        print(f"  Available: {available}")
        print(f"  Image filename: {image_filename}")
        
        # Validation - use correct variable names
        if not name:
            return jsonify({'success': False, 'error': 'Car name is required'}), 400
        if not description:
            return jsonify({'success': False, 'error': 'Description is required'}), 400
        if not price_per_day:
            return jsonify({'success': False, 'error': 'Price per day is required'}), 400
        
        try:
            price = float(price_per_day)
            if price <= 0:
                return jsonify({'success': False, 'error': 'Price must be greater than 0'}), 400
        except ValueError:
            return jsonify({'success': False, 'error': 'Invalid price format'}), 400
        
        try:
            rate_num = max(0.0, min(100.0, float(discount_rate)))
        except (ValueError, TypeError):
            rate_num = 5.0
        try:
            min_days_num = max(1, int(discount_min_days))
        except (ValueError, TypeError):
            min_days_num = 5

        car = Car(
            name=name,
            description=description,
            price_per_day=price,
            discount_rate=rate_num,
            discount_min_days=min_days_num,
            image_filename=image_filename,
            available=available
        )
        
        db.session.add(car)
        db.session.commit()
        
        print(f"✅ Car added successfully: {car.name} (ID: {car.id})")
        
        return jsonify({
            'success': True, 
            'message': 'Car added successfully!',
            'car': {
                'id': car.id,
                'name': car.name,
                'description': car.description,
                'price_per_day': float(car.price_per_day),
                'discount_rate': float(car.discount_rate if car.discount_rate is not None else 5.0),
                'discount_min_days': int(car.discount_min_days if car.discount_min_days is not None else 5),
                'available': bool(car.available),
                'image_url': get_car_image_url(car.image_filename)
            }
        })
    except Exception as e:
        db.session.rollback()
        print(f"❌ Error adding car: {str(e)}")
        return jsonify({'success': False, 'error': str(e)}), 500
    
@app.route('/api/admin/rentals/<int:rental_id>/price', methods=['PUT'])
def update_rental_price_admin(rental_id):
    """Allow admin to choose/override the final rental price."""
    if not is_admin():
        return jsonify({'success': False, 'error': 'Admin access required'}), 403
    try:
        rental = Rental.query.get_or_404(rental_id)
        data = request.get_json() or {}
        if 'total_price' not in data:
            return jsonify({'success': False, 'error': 'Final price is required'}), 400
        try:
            final_price = round(float(data['total_price']), 2)
        except (ValueError, TypeError):
            return jsonify({'success': False, 'error': 'Invalid price format'}), 400
        if final_price < 0:
            return jsonify({'success': False, 'error': 'Price cannot be negative'}), 400

        if rental.original_price is None:
            rental.original_price = rental.total_price

        rental.total_price = final_price
        rental.admin_price_override = final_price

        if 'discount_rate' in data and data['discount_rate'] not in (None, ''):
            try:
                rental.discount_rate = max(0.0, min(100.0, float(data['discount_rate'])))
            except (ValueError, TypeError):
                pass
        elif rental.original_price and rental.original_price > 0:
            if final_price < rental.original_price:
                rental.discount_rate = round((1.0 - (final_price / rental.original_price)) * 100.0, 2)
            else:
                rental.discount_rate = 0.0

        note = (data.get('notes') or '').strip()
        ts = datetime.utcnow().strftime('%Y-%m-%d %H:%M')
        price_note = f"[{ts}] Final price set to {final_price:.2f} DT" + (f" ({note})" if note else "")
        rental.admin_notes = f"{rental.admin_notes}\n{price_note}" if rental.admin_notes else price_note

        db.session.commit()
        return jsonify({
            'success': True,
            'message': f'Final rental price updated to {final_price:.2f} DT',
            'rental': {
                'id': rental.id,
                'original_price': float(rental.original_price),
                'discount_rate': float(rental.discount_rate or 0.0),
                'total_price': float(rental.total_price),
                'admin_price_override': float(rental.admin_price_override)
            }
        })
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'error': str(e)}), 500

@app.route('/api/admin/rentals/<int:rental_id>/status', methods=['PUT'])
def update_rental_status_admin(rental_id):
    """API to approve/reject rental requests"""
    if not is_admin():
        return jsonify({'success': False, 'error': 'Admin access required'}), 403
    
    try:
        rental = Rental.query.get_or_404(rental_id)
        data = request.get_json()
        
        if 'status' not in data:
            return jsonify({'success': False, 'error': 'Status is required'}), 400
        
        valid_statuses = ['approved', 'rejected', 'cancelled', 'completed']
        if data['status'] not in valid_statuses:
            return jsonify({'success': False, 'error': f'Invalid status. Must be one of: {", ".join(valid_statuses)}'}), 400
        
        old_status = rental.status
        rental.status = data['status']
        
        # If rejecting an approved rental, the car becomes available again immediately
        if old_status == 'approved' and data['status'] in ['rejected', 'cancelled']:
            # The car becomes available again
            # No need to manually update anything since availability is checked dynamically
            
            # Log this action
            print(f"Car {rental.car_id} is now available again after rental {rental_id} was {data['status']}")
        
        if 'notes' in data and data['notes']:
            if rental.admin_notes:
                rental.admin_notes += f"\n[{datetime.utcnow().strftime('%Y-%m-%d %H:%M')}] {data['notes']}"
            else:
                rental.admin_notes = f"[{datetime.utcnow().strftime('%Y-%m-%d %H:%M')}] {data['notes']}"
        
        db.session.commit()
        
        return jsonify({
            'success': True, 
            'message': f'Rental request {data["status"]} successfully!',
            'rental_id': rental.id,
            'tracking_code': f"RENT-{rental.id:06d}"
        })
    except Exception as e:
        db.session.rollback()
        print(f"Error updating rental status: {str(e)}")
        return jsonify({'success': False, 'error': str(e)}), 500

@app.route('/api/admin/active-rentals')
def get_active_rentals_admin():
    """API to get all active (approved) rentals"""
    if not is_admin():
        return jsonify({'success': False, 'error': 'Admin access required'}), 403
    
    try:
        # Get all approved rentals that are currently active or in the future
        today = date_type.today()
        active_rentals = Rental.query.filter(
            Rental.status == 'approved',
            Rental.end_date >= today
        ).order_by(Rental.start_date.asc()).all()
        
        rentals_data = []
        
        for rental in active_rentals:
            car = Car.query.get(rental.car_id)
            user_name = rental.user.username if rental.user else "Guest"
            
            rentals_data.append({
                'id': rental.id,
                'tracking_code': f"RENT-{rental.id:06d}",
                'car_id': rental.car_id,
                'car_name': car.name if car else 'Unknown Car',
                'car_image': get_car_image_url(car.image_filename) if car else '/static/images/default-car.jpg',
                'customer_name': rental.customer_name,
                'customer_phone': rental.customer_phone,
                'start_date': rental.start_date.strftime('%Y-%m-%d'),
                'end_date': rental.end_date.strftime('%Y-%m-%d'),
                'total_price': float(rental.total_price),
                'original_price': float(rental.original_price) if rental.original_price is not None else float(rental.total_price),
                'discount_rate': float(rental.discount_rate or 0.0),
                'admin_price_override': float(rental.admin_price_override) if rental.admin_price_override is not None else None,
                'days': rental.days,
                'pickup_location': rental.pickup_location,
                'created_at': rental.created_at.strftime('%Y-%m-%d %H:%M'),
                'is_active': rental.start_date.date() <= today <= rental.end_date.date(),
                'is_future': rental.start_date.date() > today,
                'can_reject': True,  # All active rentals can be rejected
                'status': rental.status,
                'admin_notes': rental.admin_notes
            })
        
        return jsonify(rentals_data)
    except Exception as e:
        print(f"Error getting active rentals: {str(e)}")
        return jsonify({'error': str(e)}), 500
@app.route('/api/admin/users')
def get_all_users_admin():
    """API to get all users for admin management"""
    if not is_admin():
        return jsonify({'success': False, 'error': 'Admin access required'}), 403
    
    try:
        users = User.query.order_by(User.id).all()
        users_data = []
        
        for user in users:
            rentals_count = Rental.query.filter_by(user_id=user.id).count()
            
            users_data.append({
                'id': user.id,
                'username': user.username,
                'email': user.email,
                'is_admin': user.is_admin,
                'is_active': user.is_active,
                'rentals_count': rentals_count,
                'created_at': user.created_at.strftime('%Y-%m-%d') if user.created_at else 'N/A',
                'last_login': user.last_login.strftime('%Y-%m-%d %H:%M') if user.last_login else 'Never'
            })
        
        return jsonify(users_data)
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/admin/users/<int:user_id>', methods=['PUT'])
def update_user_admin(user_id):
    """API to update user information"""
    if not is_admin():
        return jsonify({'success': False, 'error': 'Admin access required'}), 403
    
    try:
        user = User.query.get_or_404(user_id)
        data = request.get_json()
        
        if 'is_admin' in data:
            user.is_admin = bool(data['is_admin'])
        
        if 'is_active' in data:
            user.is_active = bool(data['is_active'])
        
        db.session.commit()
        
        return jsonify({
            'success': True, 
            'message': 'User updated successfully!',
            'user': {
                'id': user.id,
                'username': user.username,
                'is_admin': user.is_admin,
                'is_active': user.is_active
            }
        })
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'error': str(e)}), 500

@app.route('/api/admin/stats')
def get_admin_stats():
    """API to get dashboard statistics"""
    if not is_admin():
        return jsonify({'success': False, 'error': 'Admin access required'}), 403
    
    try:
        total_cars = Car.query.count()
        available_cars = Car.query.filter_by(available=True).count()
        
        pending_requests = Rental.query.filter_by(status='pending').count()
        approved_requests = Rental.query.filter_by(status='approved').count()
        rejected_requests = Rental.query.filter_by(status='rejected').count()
        completed_requests = Rental.query.filter_by(status='completed').count()
        
        total_users = User.query.count()
        admin_users = User.query.filter_by(is_admin=True).count()
        
        # Guest rentals count
        guest_rentals = Rental.query.filter(Rental.user_id.is_(None)).count()
        
        # Monthly revenue (approved rentals this month)
        current_month = datetime.utcnow().month
        current_year = datetime.utcnow().year
        
        monthly_revenue = db.session.query(db.func.sum(Rental.total_price)).filter(
            Rental.status == 'approved',
            db.extract('month', Rental.created_at) == current_month,
            db.extract('year', Rental.created_at) == current_year
        ).scalar() or 0
        
        return jsonify({
            'cars': {
                'total': total_cars,
                'available': available_cars
            },
            'rentals': {
                'pending': pending_requests,
                'approved': approved_requests,
                'rejected': rejected_requests,
                'completed': completed_requests,
                'guest': guest_rentals,
                'total': pending_requests + approved_requests + rejected_requests + completed_requests
            },
            'users': {
                'total': total_users,
                'admins': admin_users,
                'regular': total_users - admin_users
            },
            'revenue': {
                'monthly': float(monthly_revenue),
                'total': float(db.session.query(db.func.sum(Rental.total_price)).filter(
                    Rental.status == 'approved'
                ).scalar() or 0)
            }
        })
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/cars/available')
def get_available_cars_for_dates():
    """API to get cars available for specific dates"""
    try:
        start_date_str = request.args.get('start_date')
        end_date_str = request.args.get('end_date')
        
        if not start_date_str or not end_date_str:
            return jsonify({'error': 'Start date and end date are required'}), 400
        
        start_date = datetime.strptime(start_date_str, '%Y-%m-%d').date()
        end_date = datetime.strptime(end_date_str, '%Y-%m-%d').date()
        
        if start_date > end_date:
            return jsonify({'error': 'Start date must be before end date'}), 400
        
        # Check if dates are valid (not in past)
        today = date_type.today()
        if start_date < today:
            return jsonify({'error': 'Start date cannot be in the past'}), 400
        
        # Get all cars
        all_cars = Car.query.all()
        available_cars = []
        
        days = (end_date - start_date).days + 1
        for car in all_cars:
            # Disabled cars must never show as available
            if not car.available:
                continue

            # Check if car is available for the entire period
            is_available = check_car_availability_for_period(car.id, start_date, end_date)

            if is_available:
                pricing = car.calculate_price(days)
                available_cars.append({
                    'id': car.id,
                    'name': car.name,
                    'description': car.description,
                    'price_per_day': float(car.price_per_day),
                    'discount_rate': pricing['discount_rate'],
                    'configured_discount_rate': float(car.discount_rate if car.discount_rate is not None else 5.0),
                    'discount_min_days': int(car.discount_min_days if car.discount_min_days is not None else 5),
                    'days': days,
                    'original_price': pricing['original_price'],
                    'total_price': pricing['final_price'],
                    'has_discount': pricing['has_discount'],
                    'savings': pricing['savings'],
                    'image_url': get_car_image_url(car.image_filename),
                    'available': True
                })
        
        return jsonify(available_cars)
        
    except Exception as e:
        print(f"Error in get_available_cars_for_dates: {e}")
        return jsonify({'error': str(e)}), 500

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
# =================== MAIN ===================# =================== MAIN ===================
# =================== MAIN ===================
# =================== MAIN ===================# =================== MAIN ===================
if __name__ == '__main__':
    # Create necessary directories
    os.makedirs('static/images', exist_ok=True)
    os.makedirs('templates', exist_ok=True)
    os.makedirs('static/js', exist_ok=True)
    os.makedirs('static/css', exist_ok=True)
    
    # Initialize database
    initialize_app()
    
    port = int(os.environ.get('PORT', 5000))
    app.run(debug=False, host='0.0.0.0', port=port)
else:
    # When running with Gunicorn (production)
    with app.app_context():
        initialize_app()
        print("✅ Application initialized in production mode")