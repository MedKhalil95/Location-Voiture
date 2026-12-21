# models.py
import json
from flask_sqlalchemy import SQLAlchemy
from datetime import datetime

db = SQLAlchemy()

DEFAULT_DISCOUNT_TIERS = "5:5,10:10,15:15"


def parse_discount_tiers(raw):
    """Parse discount tiers from JSON list, dict list, or '5:5,10:10,15:15' string.
    Returns sorted list of {'days': int, 'rate': float} ascending by days.
    """
    if raw is None or (isinstance(raw, str) and not raw.strip()):
        return [{'days': 5, 'rate': 5.0}, {'days': 10, 'rate': 10.0}, {'days': 15, 'rate': 15.0}]

    parsed = []
    if isinstance(raw, list):
        for item in raw:
            if isinstance(item, dict):
                try:
                    d = int(item.get('days', 0))
                    r = float(item.get('rate', 0))
                    if d >= 1 and 0 <= r <= 100:
                        parsed.append({'days': d, 'rate': round(r, 2)})
                except (ValueError, TypeError):
                    continue
    elif isinstance(raw, str):
        s = raw.strip()
        if s.startswith('['):
            try:
                return parse_discount_tiers(json.loads(s))
            except Exception:
                pass
        # Accept formats like "5:5, 10:10, 15:15" or "5d=5%"
        for part in s.replace(';', ',').split(','):
            part = part.strip()
            if not part:
                continue
            sep = ':' if ':' in part else ('=' if '=' in part else None)
            if not sep:
                continue
            left, right = part.split(sep, 1)
            left = left.lower().replace('d', '').replace('j', '').strip()
            right = right.replace('%', '').strip()
            try:
                d = int(float(left))
                r = float(right)
                if d >= 1 and 0 <= r <= 100:
                    parsed.append({'days': d, 'rate': round(r, 2)})
            except ValueError:
                continue

    # Deduplicate by days (keep latest value) and sort ascending
    by_days = {}
    for t in parsed:
        by_days[t['days']] = t['rate']
    return [{'days': d, 'rate': by_days[d]} for d in sorted(by_days.keys())]


def format_discount_tiers(tiers):
    """Serialize tier list to compact editable string like '5:5,10:10,15:15'."""
    parsed = parse_discount_tiers(tiers) if not isinstance(tiers, list) else tiers
    return ','.join(f"{int(t['days'])}:{float(t['rate']):g}" for t in parsed)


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
    discount_tiers = db.Column(db.Text, nullable=False, default=DEFAULT_DISCOUNT_TIERS)
    image_filename = db.Column(db.String(200))
    available = db.Column(db.Boolean, default=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    def get_tiers(self):
        """Return list of {'days': int, 'rate': float} sorted ascending by days."""
        if self.discount_tiers:
            tiers = parse_discount_tiers(self.discount_tiers)
            if tiers:
                return tiers
        return [{'days': int(self.discount_min_days or 5), 'rate': float(self.discount_rate or 5.0)}]

    def get_discount_for_days(self, days):
        """Return the highest matching tier discount % for the given number of days."""
        matched_rate = 0.0
        for tier in self.get_tiers():
            if days >= tier['days']:
                matched_rate = max(0.0, min(100.0, float(tier['rate'])))
        return matched_rate

    def calculate_price(self, days):
        """Calculate original price, applied tier discount rate, and final total."""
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

    user = db.relationship('User', backref='rentals')
    car = db.relationship('Car', backref='rentals')

    @property
    def days(self):
        if self.start_date and self.end_date:
            return (self.end_date.date() - self.start_date.date()).days + 1
        return 0

    def __repr__(self):
        return f'<Rental {self.id} - {self.status}>'
