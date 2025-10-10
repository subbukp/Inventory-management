# Use Python 3.11 slim image
FROM python:3.11-slim

# Set environment variables
ENV PYTHONDONTWRITEBYTECODE=1
ENV PYTHONUNBUFFERED=1
ENV DJANGO_SETTINGS_MODULE=backend.settings

# Set work directory
WORKDIR /app

# Install system dependencies
RUN apt-get update \
    && apt-get install -y --no-install-recommends \
        postgresql-client \
        build-essential \
        libpq-dev \
        curl \
        netcat-openbsd \
    && rm -rf /var/lib/apt/lists/*

# Install Python dependencies
COPY reqirements.txt .
RUN pip install --no-cache-dir -r reqirements.txt

# Copy project
COPY . .

# Create logs directory
RUN mkdir -p logs

# Create entrypoint script
RUN echo '#!/bin/bash\n\
set -e\n\
\n\
# Wait for PostgreSQL to be ready\n\
echo "Waiting for PostgreSQL..."\n\
while ! nc -z $DB_HOST $DB_PORT; do\n\
  sleep 1\n\
done\n\
echo "PostgreSQL is ready!"\n\
\n\
# Run migrations\n\
echo "Running database migrations..."\n\
python manage.py migrate --noinput\n\
\n\
# Create superuser if it doesn'\''t exist\n\
echo "Creating superuser if needed..."\n\
python manage.py shell -c "\n\
from django.contrib.auth.models import User;\n\
if not User.objects.filter(username='\''admin'\'').exists():\n\
    User.objects.create_superuser('\''admin'\'', '\''admin@example.com'\'', '\''admin123'\'')\n\
    print('\''Superuser created: admin/admin123'\'')\n\
else:\n\
    print('\''Superuser already exists'\'')\n\
"\n\
\n\
# Collect static files\n\
echo "Collecting static files..."\n\
python manage.py collectstatic --noinput\n\
\n\
# Start server\n\
echo "Starting Django server..."\n\
exec python manage.py runserver 0.0.0.0:8000\n\
' > /app/entrypoint.sh && chmod +x /app/entrypoint.sh

# Expose port
EXPOSE 8000

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=5s --retries=3 \
    CMD curl -f http://localhost:8000/api/v1/items/ || exit 1

# Run entrypoint
ENTRYPOINT ["/app/entrypoint.sh"]
