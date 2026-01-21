# Environment Variables Setup Guide

This project uses environment variables for configuration. This guide explains how the `.env` files work.

## 📁 File Structure

```
inventory_mgmt/
├── .env                        # Main environment file (YOU CREATE THIS)
├── .env.example               # Production example template
├── .env.development           # Development example template
├── backend/
│   ├── env.example            # Backend-only vars (for local dev without Docker)
│   └── env.production.example # Backend production vars
└── frontend/
    ├── env.example            # Frontend-only vars (for local dev without Docker)
    └── env.production.example # Frontend production vars
```

## 🐳 For Docker Compose (Recommended)

### Quick Start - Development

```bash
# Copy development template
cp .env.development .env

# Start everything
docker-compose up -d

# View logs
docker-compose logs -f
```

### Production Setup

```bash
# Copy production template
cp .env.example .env

# Edit with your actual values
nano .env

# IMPORTANT: Change these values:
# - SECRET_KEY (generate a random 50-character string)
# - DB_PASSWORD (use a strong password)
# - ALLOWED_HOSTS (your domain)
# - CORS_ALLOWED_ORIGINS (your domain)
# - OAuth credentials (Keycloak/Azure AD)

# Start production
docker-compose up -d
```

## 🔧 How It Works

### Docker Compose Reads One .env File

When you run `docker-compose up`, Docker Compose:

1. **Automatically loads** `.env` from the same directory as `docker-compose.yml`
2. **Makes variables available** to the docker-compose.yml file using `${VARIABLE_NAME}` syntax
3. **Passes variables** to containers via the `environment:` section

Example from `docker-compose.yml`:
```yaml
backend:
  environment:
    - SECRET_KEY=${SECRET_KEY}          # Read from .env
    - DB_HOST=${DB_HOST:-postgres}      # Read from .env, default to 'postgres'
    - DEBUG=${DEBUG:-False}             # Read from .env, default to 'False'
```

### No Need for Multiple .env Files with Docker

✅ **With Docker Compose:** Use **ONE** `.env` file in root
- Docker Compose passes the right variables to each service
- Cleaner and easier to manage
- All configuration in one place

❌ **Don't do this with Docker:**
- Don't create `backend/.env` when using Docker
- Don't create `frontend/.env` when using Docker
- Those files are only for local development WITHOUT Docker

## 💻 For Local Development (Without Docker)

If you want to run backend/frontend **locally** without Docker:

### Backend (Django)

```bash
cd backend

# Copy template
cp env.example .env

# Edit values
nano .env

# Run Django
python manage.py runserver
```

Django uses `python-decouple` which reads from `backend/.env`

### Frontend (Next.js)

```bash
cd frontend

# Copy template
cp env.example .env.local

# Edit values
nano .env.local

# Run Next.js
npm run dev
```

Next.js automatically reads from `frontend/.env.local`

## 🔑 Required Variables

### Minimum for Development

```bash
SECRET_KEY=any-string-for-development
DEBUG=True
DB_PASSWORD=simple-password
DJANGO_SUPERUSER_PASSWORD=admin123
```

### Required for Production

```bash
SECRET_KEY=<50-character-random-string>
DEBUG=False
DB_PASSWORD=<strong-password>
ALLOWED_HOSTS=yourdomain.com
CORS_ALLOWED_ORIGINS=https://yourdomain.com
CSRF_TRUSTED_ORIGINS=https://yourdomain.com
FRONTEND_URL=https://yourdomain.com
NEXT_PUBLIC_API_URL=https://api.yourdomain.com
DJANGO_SUPERUSER_PASSWORD=<strong-password>
```

## 🎯 Best Practices

### ✅ DO:
- Use `.env` in root for Docker Compose
- Keep `.env` out of git (already in `.gitignore`)
- Use strong passwords in production
- Set `DEBUG=False` in production
- Set `CORS_ALLOW_ALL_ORIGINS=False` in production

### ❌ DON'T:
- Don't commit `.env` files to git
- Don't use development credentials in production
- Don't use `ALLOWED_HOSTS=*` in production
- Don't hardcode secrets in docker-compose.yml

## 📝 Variable Priority

When using Docker Compose:

1. **Environment variables** set in shell (highest priority)
2. **Variables in .env** file
3. **Default values** in docker-compose.yml (e.g., `${DEBUG:-False}`)
4. **Hardcoded values** in docker-compose.yml (lowest priority)

Example:
```bash
# In .env
DEBUG=True

# Override from command line
DEBUG=False docker-compose up
# This will use DEBUG=False
```

## 🔍 Debugging

### Check what variables are being used:

```bash
# View all variables Docker Compose will use
docker-compose config

# Check specific service environment
docker-compose config | grep -A 20 "backend:"

# Inside running container
docker exec inventory-backend env | grep SECRET_KEY
```

### Common Issues:

**Backend can't connect to database:**
```bash
# Check DB variables
docker exec inventory-backend env | grep DB_

# Should see:
# DB_HOST=postgres
# DB_PORT=5432
# DB_NAME=inventory_mgmt
# DB_USER=postgres
# DB_PASSWORD=your-password
```

**Frontend can't reach backend:**
```bash
# Check API URL
docker exec inventory-frontend env | grep NEXT_PUBLIC_API_URL

# Should see:
# NEXT_PUBLIC_API_URL=http://localhost:8000 (for dev)
# NEXT_PUBLIC_API_URL=https://api.yourdomain.com (for prod)
```

## 🚀 Quick Reference

| Scenario | File to Use | Location |
|----------|-------------|----------|
| Docker Compose (Dev) | `.env.development` → `.env` | Root directory |
| Docker Compose (Prod) | `.env.example` → `.env` | Root directory |
| Local Django (No Docker) | `env.example` → `.env` | `backend/` directory |
| Local Next.js (No Docker) | `env.example` → `.env.local` | `frontend/` directory |

## 📧 Need Help?

If environment variables aren't working:

1. Check `.env` exists in root: `ls -la .env`
2. Check file has no syntax errors: `cat .env`
3. Restart containers: `docker-compose down && docker-compose up -d`
4. Check logs: `docker-compose logs backend`
5. Verify variables inside container: `docker exec inventory-backend env`


