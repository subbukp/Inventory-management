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
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy project
COPY . .

# Create logs directory
RUN mkdir -p logs

# Create entrypoint script
RUN echo '#!/bin/bash\n\
set -e\n\
\n\
# Run migrations\n\
echo "Running database migrations..."\n\
python manage.py migrate --noinput\n\
\n\
# Create superuser from environment variables if needed\n\
if [ -n "$DJANGO_SUPERUSER_USERNAME" ] && [ -n "$DJANGO_SUPERUSER_PASSWORD" ]; then\n\
  echo "Creating superuser if needed..."\n\
  python manage.py shell -c "\n\
from django.contrib.auth.models import User;\n\
if not User.objects.filter(username='\''${DJANGO_SUPERUSER_USERNAME}'\'').exists():\n\
    User.objects.create_superuser(\n\
        '\''${DJANGO_SUPERUSER_USERNAME}'\'',\n\
        '\''${DJANGO_SUPERUSER_EMAIL:-admin@example.com}'\'',\n\
        '\''${DJANGO_SUPERUSER_PASSWORD}'\''\n\
    )\n\
    print('\''Superuser created'\'')\n\
else:\n\
    print('\''Superuser already exists'\'')\n\
"\n\
fi\n\
\n\
# Collect static files\n\
echo "Collecting static files..."\n\
python manage.py collectstatic --noinput\n\
\n\
# Start server with Gunicorn\n\
echo "Starting Gunicorn server..."\n\
exec gunicorn backend.wsgi:application \\\n\
    --bind 0.0.0.0:8000 \\\n\
    --workers ${GUNICORN_WORKERS:-4} \\\n\
    --threads ${GUNICORN_THREADS:-2} \\\n\
    --worker-class gthread \\\n\
    --worker-tmp-dir /dev/shm \\\n\
    --access-logfile - \\\n\
    --error-logfile - \\\n\
    --log-level info\n\
' > /app/entrypoint.sh && chmod +x /app/entrypoint.sh

# Expose port
EXPOSE 8000

# Health check - use admin login page (doesn't require auth)
HEALTHCHECK --interval=30s --timeout=10s --start-period=40s --retries=3 \
    CMD curl -f http://localhost:8000/admin/login/ || exit 1

# Run entrypoint
ENTRYPOINT ["/app/entrypoint.sh"]