# Quick Start Guide - Docker Compose

## 🚀 Start in 3 Steps

### Step 1: Create .env file

```bash
# For development (recommended for first time)
cp env.development .env

# OR for production
cp env.example .env
# Then edit: nano .env
```

### Step 2: Start everything

```bash
docker-compose up -d
```

### Step 3: Access the application

- **Frontend:** http://localhost:3001
- **Backend API:** http://localhost:8000
- **Django Admin:** http://localhost:8000/admin
  - Username: `admin`
  - Password: `admin123` (or value from your `.env`)
- **Keycloak Admin:** http://localhost:8080
  - Username: `admin`
  - Password: `admin` (or value from your `.env`)

> **Note:** Keycloak requires initial setup. See [KEYCLOAK-SETUP.md](KEYCLOAK-SETUP.md) for configuration.

---

## 📁 How the .env File Works

### Simple Mount Approach ✅

Your `.env` file in the **root directory** is **mounted directly** into both containers:

```yaml
backend:
  volumes:
    - ./.env:/app/.env:ro  # Mounted into backend container

frontend:
  volumes:
    - ./.env:/app/.env:ro  # Mounted into frontend container
```

### What This Means:

1. **One .env file** - All configuration in one place
2. **Both containers read it** - Backend uses `python-decouple`, frontend reads it
3. **No need for multiple files** - No `backend/.env` or `frontend/.env` needed
4. **Easy updates** - Edit `.env`, restart containers: `docker-compose restart`

---

## 🔍 Verify It's Working

### Check if .env is mounted:

```bash
# Backend container
docker exec inventory-backend ls -la /app/.env
docker exec inventory-backend cat /app/.env | head -5

# Frontend container  
docker exec inventory-frontend ls -la /app/.env
docker exec inventory-frontend cat /app/.env | head -5
```

### Check environment variables:

```bash
# Backend
docker exec inventory-backend env | grep SECRET_KEY
docker exec inventory-backend env | grep DB_

# Frontend
docker exec inventory-frontend env | grep NEXT_PUBLIC_
```

---

## 🛠️ Common Commands

```bash
# Start all services
docker-compose up -d

# View logs
docker-compose logs -f

# View specific service logs
docker-compose logs -f backend
docker-compose logs -f frontend

# Restart after .env changes
docker-compose restart

# Stop everything
docker-compose down

# Stop and remove volumes (fresh start)
docker-compose down -v

# Rebuild after code changes
docker-compose up -d --build
```

---

## ⚙️ What Gets Configured from .env

### Backend (Django):
- Database connection (DB_HOST, DB_PASSWORD, etc.)
- Django settings (SECRET_KEY, DEBUG, ALLOWED_HOSTS)
- OAuth providers (Keycloak, Azure AD)
- Slack integration
- CORS settings

### Frontend (Next.js):
- API URL (NEXT_PUBLIC_API_URL)
- Auth provider (NEXT_PUBLIC_AUTH_PROVIDER)
- Environment mode (NODE_ENV)

### Postgres:
- Database name (DB_NAME)
- User (DB_USER)
- Password (DB_PASSWORD)

### Keycloak:
- Admin credentials (KEYCLOAK_ADMIN, KEYCLOAK_ADMIN_PASSWORD)
- Realm endpoint (KEYCLOAK_ENDPOINT)
- Client credentials (KEYCLOAK_CLIENT_ID, KEYCLOAK_CLIENT_SECRET)

---

## 📝 Example .env File (Development)

```bash
# Database
DB_NAME=inventory_mgmt
DB_USER=postgres
DB_PASSWORD=dev_password
DB_HOST=postgres

# Django
SECRET_KEY=dev-secret-key-12345
DEBUG=True
ALLOWED_HOSTS=*

# Frontend
NEXT_PUBLIC_API_URL=http://localhost:8000
NEXT_PUBLIC_AUTH_PROVIDER=keycloak

# CORS
CORS_ALLOW_ALL_ORIGINS=True

# Superuser
DJANGO_SUPERUSER_USERNAME=admin
DJANGO_SUPERUSER_PASSWORD=admin123
```

---

## 🔐 Production Checklist

Before deploying to production, update your `.env`:

- [ ] Change `SECRET_KEY` to a random 50-character string
- [ ] Set `DEBUG=False`
- [ ] Set strong `DB_PASSWORD`
- [ ] Update `ALLOWED_HOSTS` to your domain
- [ ] Set `CORS_ALLOW_ALL_ORIGINS=False`
- [ ] Update `CORS_ALLOWED_ORIGINS` with your domain
- [ ] Update `CSRF_TRUSTED_ORIGINS` with your domain
- [ ] Set `SOCIAL_AUTH_REDIRECT_IS_HTTPS=True`
- [ ] Set `SOCIAL_AUTH_VERIFY_SSL=True`
- [ ] Configure real OAuth credentials
- [ ] Change `DJANGO_SUPERUSER_PASSWORD` to something secure

---

## 🆘 Troubleshooting

### Backend stuck on "Waiting for PostgreSQL..."

```bash
# Check if postgres is running
docker-compose ps postgres

# Check postgres logs
docker-compose logs postgres

# Restart postgres
docker-compose restart postgres
```

### Can't access the application

```bash
# Check all services are running
docker-compose ps

# Check health
docker-compose ps | grep healthy

# View logs for errors
docker-compose logs --tail=50
```

### Changes to .env not taking effect

```bash
# Restart containers
docker-compose restart

# Or fully recreate
docker-compose down
docker-compose up -d
```

### .env file not found error

```bash
# Make sure .env exists in root
ls -la .env

# If not, create it
cp env.development .env
```

---

## 📚 More Information

- **Full Environment Guide:** `README-ENV-SETUP.md`
- **Docker Setup:** `DOCKER_SETUP.md`
- **Deployment Guide:** `DEPLOYMENT.md`

