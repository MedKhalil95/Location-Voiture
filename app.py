from flask import Flask, render_template, jsonify, request, redirect, session
from flask_sqlalchemy import SQLAlchemy
from werkzeug.security import generate_password_hash, check_password_hash
from datetime import datetime, date
import os

# Initialize Flask app
app = Flask(__name__)
app.config['SECRET_KEY'] = 'your-secret-key-here-change-this'
app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///car_rental.db'
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
app.config['APPLICATION_ROOT'] = '/'
app.config['PREFERRED_URL_SCHEME'] = 'http'
app.config['SERVER_NAME'] = 'localhost:5000'

# Initialize database
db = SQLAlchemy(app)

# Define Models
class User(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(80), unique=True, nullable=False)
    email = db.Column(db.String(120), unique=True, nullable=False)
    password = db.Column(db.String(200), nullable=False)
    is_admin = db.Column(db.Boolean, default=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

class Car(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    description = db.Column(db.Text)
    price_per_day = db.Column(db.Float, nullable=False)
    image_filename = db.Column(db.String(200))  # Changed from image_url to image_filename
    available = db.Column(db.Boolean, default=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

class Rental(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    car_id = db.Column(db.Integer, db.ForeignKey('car.id'), nullable=False)
    start_date = db.Column(db.DateTime, nullable=False)
    end_date = db.Column(db.DateTime, nullable=False)
    total_price = db.Column(db.Float, nullable=False)
    status = db.Column(db.String(20), default='pending')
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    admin_notes = db.Column(db.Text)
    
    # New fields for customer information
    customer_name = db.Column(db.String(100), nullable=False)
    customer_phone = db.Column(db.String(20), nullable=False)
    customer_address = db.Column(db.Text, nullable=False)
    pickup_location = db.Column(db.String(200), nullable=False)
    
    user = db.relationship('User', backref='rentals')
    car = db.relationship('Car', backref='rentals')

# Function to get image URL
def get_car_image_url(filename):
    """Generate URL for car image"""
    if not filename:
        return '/static/images/default-car.jpg'
    return f'/static/images/{filename}'

# Create tables and add sample data
with app.app_context():
    db.create_all()
    
    # Add new cars if none exist
    if Car.query.count() == 0:
        sample_cars = [
            Car(
                name='Ford Focus', 
                description='Compact and fuel-efficient sedan, perfect for city driving with excellent handling and modern features.', 
                price_per_day=45, 
                image_filename='focus.jpg',  # Store just filename
                available=True
            ),
            
            Car(
                name='Suzuki Celerio', 
                description='Small and economical hatchback, great for tight parking spaces with low fuel consumption.', 
                price_per_day=35, 
                image_filename='suzuki-celerio.jpg',  # Store just filename
                available=True
            ),
            
            Car(
                name='Citroen C3', 
                description='Comfortable French hatchback with unique styling, perfect for urban adventures.', 
                price_per_day=55, 
                image_filename='C3.jpg',  # Store just filename
                available=True
            ),
            
            Car(
                name='Volkswagen Golf 7', 
                description='Premium German hatchback with excellent handling, advanced safety features, and luxurious interior.', 
                price_per_day=65, 
                image_filename='golf7.jpg',  # Store just filename
                available=True
            ),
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
    
    db.session.commit()
    print("✅ Database initialized with new cars!")

# =================== PUBLIC ROUTES ===================
@app.route('/')
def index():
    """Public homepage - shows available cars only"""
    return render_template('index.html', today=date.today().strftime('%Y-%m-%d'))

@app.route('/api/cars')
def get_cars():
    """API to get all available cars"""
    cars = Car.query.filter_by(available=True).all()
    cars_data = []
    for car in cars:
        cars_data.append({
            'id': car.id,
            'name': car.name,
            'description': car.description,
            'price_per_day': car.price_per_day,
            'image_url': get_car_image_url(car.image_filename),  # Generate URL here
            'available': car.available
        })
    return jsonify(cars_data)

@app.route('/rent/<int:car_id>')
def rent_car_page(car_id):
    """Page to rent a specific car (requires login)"""
    if 'user_id' not in session:
        return redirect(f'/login?next=/rent/{car_id}')
    
    car = Car.query.get_or_404(car_id)
    if not car.available:
        return redirect('/?error=Car+not+available')
    
    # Create car dict with image URL
    car_dict = {
        'id': car.id,
        'name': car.name,
        'description': car.description,
        'price_per_day': car.price_per_day,
        'image_url': get_car_image_url(car.image_filename),
        'available': car.available
    }
    
    return render_template('rent.html', car=car_dict, today=date.today().strftime('%Y-%m-%d'))

@app.route('/api/rent', methods=['POST'])
def create_rental():
    """Create a rental request (requires login)"""
    if 'user_id' not in session:
        return jsonify({'success': False, 'error': 'Please login first'}), 401
    
    data = request.get_json()
    
    try:
        # Validate required fields
        required_fields = ['car_id', 'start_date', 'end_date', 
                          'customer_name', 'customer_phone', 
                          'customer_address', 'pickup_location']
        for field in required_fields:
            if not data.get(field):
                return jsonify({'success': False, 'error': f'{field} is required'}), 400
        
        # Parse dates - FIXED: Use date() for comparison
        start_date = datetime.strptime(data['start_date'], '%Y-%m-%d')
        end_date = datetime.strptime(data['end_date'], '%Y-%m-%d')
        current_date = datetime.now().date()
        
        if start_date.date() < current_date:
            return jsonify({'success': False, 'error': 'Start date cannot be in the past'}), 400
        
        if start_date.date() > end_date.date():
            return jsonify({'success': False, 'error': 'End date must be after start date'}), 400
        
        days = (end_date.date() - start_date.date()).days + 1
        if days < 1:
            return jsonify({'success': False, 'error': 'Rental period must be at least 1 day'}), 400
        
        car = Car.query.get(data['car_id'])
        if not car or not car.available:
            return jsonify({'success': False, 'error': 'Car is not available'}), 400
        
        total_price = days * car.price_per_day
        
        rental = Rental(
            user_id=session['user_id'],
            car_id=data['car_id'],
            start_date=start_date,
            end_date=end_date,
            total_price=total_price,
            status='pending',
            customer_name=data['customer_name'],
            customer_phone=data['customer_phone'],
            customer_address=data['customer_address'],
            pickup_location=data['pickup_location']
        )
        
        db.session.add(rental)
        db.session.commit()
        
        return jsonify({
            'success': True, 
            'message': 'Rental request submitted successfully! Our team will contact you soon.',
            'rental_id': rental.id
        })
    except ValueError as e:
        return jsonify({'success': False, 'error': 'Invalid date format. Use YYYY-MM-DD.'}), 400
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'error': str(e)}), 400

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
                    'username': user.username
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
    if 'user_id' not in session or not session.get('is_admin'):
        return redirect('/admin/login')
    return render_template('admin_dashboard.html')

@app.route('/admin/rental-requests')
def admin_rental_requests():
    """Admin page to view and manage rental requests"""
    if 'user_id' not in session or not session.get('is_admin'):
        return redirect('/admin/login')
    return render_template('admin_rental_requests.html')

# Admin APIs
@app.route('/api/admin/pending-rentals')
def get_pending_rentals():
    """API to get pending rental requests"""
    if 'user_id' not in session or not session.get('is_admin'):
        return jsonify({'error': 'Admin access required'}), 403
    
    rentals = Rental.query.filter_by(status='pending').order_by(Rental.created_at.desc()).all()
    rentals_data = []
    
    for rental in rentals:
        rentals_data.append({
            'id': rental.id,
            'user': rental.user.username,
            'user_email': rental.user.email,
            'car': rental.car.name,
            'car_image': get_car_image_url(rental.car.image_filename),
            'start_date': rental.start_date.strftime('%Y-%m-%d'),
            'end_date': rental.end_date.strftime('%Y-%m-%d'),
            'total_price': rental.total_price,
            'status': rental.status,
            'created_at': rental.created_at.strftime('%Y-%m-%d %H:%M'),
            'days': (rental.end_date.date() - rental.start_date.date()).days + 1,
            # New customer information
            'customer_name': rental.customer_name,
            'customer_phone': rental.customer_phone,
            'customer_address': rental.customer_address,
            'pickup_location': rental.pickup_location
        })
    
    return jsonify(rentals_data)

@app.route('/api/admin/rentals/<int:rental_id>/status', methods=['PUT'])
def update_rental_status(rental_id):
    """API to approve/reject rental requests"""
    if 'user_id' not in session or not session.get('is_admin'):
        return jsonify({'error': 'Admin access required'}), 403
    
    rental = Rental.query.get_or_404(rental_id)
    data = request.get_json()
    
    try:
        rental.status = data['status']
        rental.admin_notes = data.get('notes', '')
        
        # Update car availability
        car = Car.query.get(rental.car_id)
        if data['status'] == 'approved':
            car.available = False
        elif data['status'] == 'rejected':
            car.available = True
        
        db.session.commit()
        
        return jsonify({'success': True, 'message': f'Rental {data["status"]} successfully!'})
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'error': str(e)}), 400

@app.route('/api/admin/all-rentals')
def get_all_rentals():
    """API to get all rental requests"""
    if 'user_id' not in session or not session.get('is_admin'):
        return jsonify({'error': 'Admin access required'}), 403
    
    rentals = Rental.query.order_by(Rental.created_at.desc()).all()
    rentals_data = []
    
    for rental in rentals:
        rentals_data.append({
            'id': rental.id,
            'user': rental.user.username,
            'car': rental.car.name,
            'start_date': rental.start_date.strftime('%Y-%m-%d'),
            'end_date': rental.end_date.strftime('%Y-%m-%d'),
            'total_price': rental.total_price,
            'status': rental.status,
            'created_at': rental.created_at.strftime('%Y-%m-%d %H:%M'),
            'customer_name': rental.customer_name,
            'customer_phone': rental.customer_phone,
            'pickup_location': rental.pickup_location
        })
    
    return jsonify(rentals_data)

# Error handlers
@app.errorhandler(404)
def not_found_error(error):
    return jsonify({'error': 'Not found'}), 404

@app.errorhandler(500)
def internal_error(error):
    db.session.rollback()
    return jsonify({'error': 'Internal server error'}), 500

if __name__ == '__main__':
    # Create static/images directory if it doesn't exist
    os.makedirs('static/images', exist_ok=True)
    app.run(debug=True, port=5000, host='0.0.0.0')