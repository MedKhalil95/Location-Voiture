#!/bin/bash
# start.sh

echo "Starting car rental application..."

# Run database initialization (if needed)
python init_db.py

# Start Gunicorn
exec gunicorn --worker-tmp-dir /dev/shm --workers 2 --threads 4 --bind 0.0.0.0:$PORT app:app