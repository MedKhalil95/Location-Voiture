from app import app, db
from models import User, Car, Rental
from werkzeug.security import generate_password_hash

def init_database():
    with app.app_context():
        # Create all tables
        db.create_all()
        
        print("✅ Tables created!")
        
        # Check if admin exists
        if User.query.filter_by(is_admin=True).count() == 0:
            admin = User(
                username='admin',
                email='admin@example.com',
                password=generate_password_hash('admin123'),
                is_admin=True
            )
            db.session.add(admin)
            print("✅ Admin user created!")
        
        # Check if regular user exists
        if User.query.filter_by(is_admin=False).count() == 0:
            user = User(
                username='user',
                email='user@example.com',
                password=generate_password_hash('user123'),
                is_admin=False
            )
            db.session.add(user)
            print("✅ Regular user created!")
        
        # Check if cars exist
        if Car.query.count() == 0:
            sample_cars = [
                Car(name='Ford Focus', 
                    description='Compact and fuel-efficient sedan', 
                    price_per_day=100, 
                    image_filename='focus.jpg',
                    available=True),
                Car(name='Suzuki Celerio', 
                    description='Small and economical hatchback', 
                    price_per_day=80, 
                    image_filename='suzuki-celerio.jpg',
                    available=True),
                Car(name='Citroen C3', 
                    description='Comfortable French hatchback', 
                    price_per_day=80, 
                    image_filename='C3.jpg',
                    available=True),
                Car(name='Volkswagen Golf 7', 
                    description='Premium German hatchback', 
                    price_per_day=100, 
                    image_filename='golf7.jpg',
                    available=True),
                Car(name='Peugeot 208',
                    description='Stylish and efficient hatchback', 
                    price_per_day=120, 
                    image_filename='peugeot208.jpg',
                    available=True),
                Car(name='Hyundai i10',
                    description='Compact and economical hatchback', 
                    price_per_day=100, 
                    image_filename='hyundai-i10.jpg',
                    available=True)
            ]
            db.session.add_all(sample_cars)
            print("✅ Sample cars created!")
        
        db.session.commit()
        print("✅ Database initialization complete!")

if __name__ == '__main__':
    init_database()