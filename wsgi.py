from app import app, init_database
import os

if __name__ == "__main__":
    # Initialize database
    with app.app_context():
        init_database()
    
    port = int(os.environ.get('PORT', 5000))
    app.run(host='0.0.0.0', port=port)