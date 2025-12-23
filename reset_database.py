import sqlite3
import os

def reset_database():
    # Delete existing database
    if os.path.exists('instance/car_rental.db'):
        os.remove('instance/car_rental.db')
        print("Deleted old database")
    
    if os.path.exists('car_rental.db'):
        os.remove('car_rental.db')
        print("Deleted old database")
    
    # Create new database with proper schema
    from app import app, db, Car, User
    from werkzeug.security import generate_password_hash
    
    with app.app_context():
        # Create all tables
        db.create_all()
        
        # Add sample cars
        cars = [
            Car(
                name='Ford Focus', 
                description='Compact and fuel-efficient sedan, perfect for city driving with excellent handling and modern features.', 
                price_per_day=100, 
                image_filename='focus.jpg',
                available=True
            ),
            Car(
                name='Suzuki Celerio', 
                description='Small and economical hatchback, great for tight parking spaces with low fuel consumption.', 
                price_per_day=80, 
                image_filename='suzuki-celerio.jpg',
                available=True
            ),
            Car(
                name='Citroen C3', 
                description='Comfortable French hatchback with unique styling, perfect for urban adventures.', 
                price_per_day=80, 
                image_filename='C3.jpg',
                available=True
            ),
            Car(
                name='Volkswagen Golf 7', 
                description='Premium German hatchback with excellent handling, advanced safety features, and luxurious interior.', 
                price_per_day=100, 
                image_filename='golf7.jpg',
                available=True
            ),
            Car(
                name='Peugeot 208',
                description='Stylish and efficient hatchback', 
                price_per_day=120, 
                image_filename='peugeot208.jpg',
                available=True
            ),
            Car(
                name='Hyundai i10',
                description='Compact and economical hatchback', 
                price_per_day=100, 
                image_filename='hyundai-i10.jpg',
                available=True
            )
        ]
        
        db.session.add_all(cars)
        
        # Create admin user
        admin = User(
            username='admin',
            email='admin@example.com',
            password=generate_password_hash('admin123'),
            is_admin=True
        )
        db.session.add(admin)
        
        # Create a test user
        test_user = User(
            username='testuser',
            email='test@example.com',
            password=generate_password_hash('password123'),
            is_admin=False
        )
        db.session.add(test_user)
        
        db.session.commit()
        
        print("✅ Database reset complete!")
        print("Admin credentials:")
        print("Email: admin@example.com")
        print("Password: admin123")
        print("\nTest user credentials:")
        print("Email: test@example.com")
        print("Password: password123")

if __name__ == '__main__':
    reset_database()