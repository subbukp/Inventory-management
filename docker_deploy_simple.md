# Docker Deployment - Simple Auth

## 🎯 Overview

This deployment uses **simple username/password authentication** - no Keycloak or OAuth required.

## 🏗️ Architecture

```
┌─────────────────────────────────────────┐
│  Frontend (Next.js)                     │
│  Port: 3001                             │
│  Login: /login (username/password)      │
└──────────────┬──────────────────────────┘
               │
               ↓ HTTP/Session Auth
┌──────────────┴──────────────────────────┐
│  Backend (Django)                       │
│  Port: 8000                             │
│  Auth: /auth/api/login/                 │
└──────────────┬──────────────────────────┘
               │
               ↓
┌──────────────┴──────────────────────────┐
│  PostgreSQL                             │
│  Port: 5432                             │
└─────────────────────────────────────────┘
```

**No Keycloak needed!** ✅

## 🚀 Build & Deploy

### Step 1: Build Images

```bash
cd /Users/subrahmanya/workingOut/inventory_mgmt

# Build backend
docker buildx build \
  --platform linux/amd64 \
  -t qureai/inventory_backend:v1.3 \
  --push \
  ./backend

# Build frontend (with your API URL)
docker buildx build \
  --platform linux/amd64 \
  --build-arg NEXT_PUBLIC_API_URL=https://keycloak.qure.ai \
  --no-cache \
  -t qureai/inventory_frontend:v1.4 \
  --push \
  ./frontend
```

### Step 2: Create .env on Server

```bash
# On your server
cat > .env << 'EOF'
# Database
DB_NAME=inventory_mgmt
DB_USER=postgres
DB_PASSWORD=change-this-secure-password
DB_HOST=postgres
DB_PORT=5432

# Django
SECRET_KEY=change-this-to-50-character-random-string
DEBUG=False
ALLOWED_HOSTS=yourdomain.com,keycloak.qure.ai

# Frontend
NEXT_PUBLIC_API_URL=https://keycloak.qure.ai

# CORS
CORS_ALLOW_ALL_ORIGINS=False
CORS_ALLOWED_ORIGINS=https://yourdomain.com
CSRF_TRUSTED_ORIGINS=https://yourdomain.com

# Session Cookies
SESSION_COOKIE_SAMESITE=Lax
SESSION_COOKIE_SECURE=True
CSRF_COOKIE_SECURE=True

# Superuser
DJANGO_SUPERUSER_USERNAME=admin
DJANGO_SUPERUSER_PASSWORD=change-this-secure-password

# Gunicorn
GUNICORN_WORKERS=4
GUNICORN_THREADS=2
EOF
```

### Step 3: Deploy

```bash
# Use the simple compose file (no Keycloak)
docker-compose -f docker-compose.simple.yml up -d

# Or use regular compose (Keycloak will be there but unused)
docker-compose up -d postgres backend frontend

# Check status
docker-compose ps

# View logs
docker-compose logs -f backend
```

### Step 4: Create Admin User

```bash
# Create admin user in container
docker-compose exec backend python manage.py ensure_admin

# Or manually
docker-compose exec backend python manage.py createsuperuser
```

## 🔍 Verify Deployment

### Check Services:
```bash
# All services running
docker-compose ps

# Backend health
curl http://localhost:8000/admin/login/

# Frontend health
curl http://localhost:3001/
```

### Test Login:
1. Go to: https://yourdomain.com/login
2. Enter: admin / admin123
3. Should redirect to dashboard
4. Try creating an item

## 📝 Environment Variables Needed

### Minimal for Simple Auth:
```bash
DB_PASSWORD=xxx
SECRET_KEY=xxx
ALLOWED_HOSTS=yourdomain.com
NEXT_PUBLIC_API_URL=https://api.yourdomain.com
DJANGO_SUPERUSER_PASSWORD=xxx
```

### NOT Needed (OAuth/Keycloak):
```bash
# These are NOT needed for simple auth:
KEYCLOAK_ENDPOINT=...
KEYCLOAK_CLIENT_ID=...
KEYCLOAK_CLIENT_SECRET=...
AZURE_TENANT_ID=...
SOCIAL_AUTH_*=...
```

## 🔄 Switching Between Auth Methods

### Currently Using: Simple Auth
- Login: Username/password form
- Endpoint: `/auth/api/login/`
- No external services needed

### To Switch to OAuth Later:
1. Start Keycloak service
2. Configure Keycloak realm and client
3. Update frontend to use OAuth flow
4. Redeploy

## ✅ Simple Auth Benefits

- ✅ No external dependencies
- ✅ Faster deployment
- ✅ Easier to debug
- ✅ Works offline
- ✅ Simpler configuration
- ✅ Lower resource usage

## 📦 What's in the Images

### Backend Image:
- Django application
- Simple auth endpoints
- Session authentication
- All inventory APIs

### Frontend Image:
- Next.js application  
- Login page (/login)
- Dashboard and all pages
- API URL baked in at build time

## 🎯 Deployment Checklist

- [ ] Build backend image
- [ ] Build frontend image (with correct API URL)
- [ ] Push images to registry
- [ ] Create .env on server
- [ ] Start docker-compose
- [ ] Create admin user
- [ ] Test login
- [ ] Test item creation
- [ ] Verify employees load in assignments

**You're ready to deploy!** 🚀

