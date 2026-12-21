# models.py
from flask_sqlalchemy import SQLAlchemy
from datetime import datetime

db = SQLAlchemy()


class User(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(80), unique=True, nullable=False)
    email = db.Column(db.String(120), unique=True, nullable=False)
    password = db.Column(db.String(200), nullable=False)
    is_admin = db.Column(db.Boolean, default=False)
    is_active = db.Column(db.Boolean, default=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    last_login = db.Column(db.DateTime)

    def __repr__(self):
        return f'<User {self.username}>'


class Car(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    description = db.Column(db.Text, nullable=False)
    price_per_day = db.Column(db.Float, nullable=False)
    discount_rate = db.Column(db.Float, nullable=False, default=5.0)
    discount_min_days = db.Column(db.Integer, nullable=False, default=5)
    image_filename = db.Column(db.String(200))
    available = db.Column(db.Boolean, default=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    def get_discount_for_days(self, days):
        """Return applied discount percentage for a rental period."""
        min_days = self.discount_min_days if self.discount_min_days is not None else 5
        if days >= min_days:
            rate = self.discount_rate if self.discount_rate is not None else 5.0
            return max(0.0, min(100.0, float(rate)))
        return 0.0

    def calculate_price(self, days):
        """Calculate original price, applied discount rate, and final total."""
        days = max(0, int(days))
        original_price = round(float(self.price_per_day) * days, 2)
        applied_rate = self.get_discount_for_days(days)
        if applied_rate > 0:
            final_price = round(original_price * (1.0 - applied_rate / 100.0), 2)
        else:
            final_price = original_price
        return {
            'original_price': original_price,
            'discount_rate': applied_rate,
            'final_price': final_price,
            'has_discount': applied_rate > 0,
            'savings': round(original_price - final_price, 2),
        }

    def __repr__(self):
        return f'<Car {self.name}>'


class Rental(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    # user_id is nullable for guest rentals
    user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=True)
    car_id = db.Column(db.Integer, db.ForeignKey('car.id'), nullable=False)
    start_date = db.Column(db.DateTime, nullable=False)
    end_date = db.Column(db.DateTime, nullable=False)
    original_price = db.Column(db.Float, nullable=True)
    discount_rate = db.Column(db.Float, nullable=False, default=0.0)
    total_price = db.Column(db.Float, nullable=False)
    admin_price_override = db.Column(db.Float, nullable=True)
    status = db.Column(db.String(20), default='pending')
    admin_notes = db.Column(db.Text)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    customer_name = db.Column(db.String(100), nullable=False)
    customer_phone = db.Column(db.String(20), nullable=False)
    customer_address = db.Column(db.Text, nullable=False)
    pickup_location = db.Column(db.String(200), nullable=False)

    # Relationships
    user = db.relationship('User', backref='rentals')
    car = db.relationship('Car', backref='rentals')

    @property
    def days(self):
        if self.start_date and self.end_date:
            return (self.end_date.date() - self.start_date.date()).days + 1
        return 0

    def __repr__(self):
        return f'<Rental {self.id} - {self.status}>'
