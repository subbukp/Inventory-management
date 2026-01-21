# Simple Authentication Setup

## 🎯 Quick Deploy Solution

This is a simplified authentication system using username/password instead of OAuth/Keycloak.

## ✅ What Changed

### Backend:
- ✅ Added `/auth/api/login/` endpoint (username/password)
- ✅ Simple session-based authentication
- ✅ No OAuth/Keycloak required

### Frontend:
- ✅ Created `/login` page with username/password form
- ✅ Removed OAuth redirect flow
- ✅ Simple login form

## 🚀 How to Use

### 1. Start Backend
```bash
cd backend
python manage.py runserver
```

### 2. Create Admin User (if not exists)
```bash
python manage.py createsuperuser
# Username: admin
# Password: admin123
```

### 3. Start Frontend
```bash
cd frontend
npm run dev
```

### 4. Login
- Go to: http://localhost:3001
- Redirects to: http://localhost:3001/login
- Enter: `admin` / `admin123`
- Click "Sign in"

## 🔍 Debugging

### Check Browser Console
Open DevTools (F12) → Console tab

You should see:
```
🔐 Attempting login...
API URL: http://localhost:8000
Username: admin
✅ Login response: { success: true, user: {...} }
```

### Common Errors:

**1. Network Error / CORS**
```
❌ Login error: Network Error
```
**Fix:** Make sure backend is running on port 8000

**2. 403 Forbidden / CSRF**
```
❌ Error status: 403
```
**Fix:** Check CORS_ALLOW_CREDENTIALS and CSRF_TRUSTED_ORIGINS in settings.py

**3. 401 Unauthorized**
```
❌ Error response: { error: "Invalid username or password" }
```
**Fix:** Check username/password are correct

**4. 404 Not Found**
```
❌ Error status: 404
```
**Fix:** Check backend URL is correct

## 📝 API Endpoints

### Login
```bash
POST http://localhost:8000/auth/api/login/
Content-Type: application/json

{
  "username": "admin",
  "password": "admin123"
}

Response:
{
  "success": true,
  "message": "Login successful",
  "user": {
    "id": 1,
    "username": "admin",
    "email": "admin@example.com",
    "first_name": "",
    "last_name": "",
    "is_staff": true,
    "is_superuser": true
  }
}
```

### Check Auth Status
```bash
GET http://localhost:8000/auth/api/status/

Response:
{
  "authenticated": true,
  "user": { ... }
}
```

### Logout
```bash
POST http://localhost:8000/auth/api/logout/

Response:
{
  "success": true,
  "message": "Logged out successfully"
}
```

## 🐳 Docker Deployment

### Build Images

**Backend:**
```bash
docker build -t qureai/inventory_backend:v1.3 ./backend
```

**Frontend:**
```bash
docker buildx build \
  --platform linux/amd64 \
  --build-arg NEXT_PUBLIC_API_URL=https://your-api-domain.com \
  -t qureai/inventory_frontend:v1.4 \
  ./frontend
```

### Deploy with docker-compose

```bash
# Create .env
cp env.development .env

# Start services (without Keycloak)
docker-compose up -d postgres backend frontend

# Check logs
docker-compose logs -f backend
```

## ⚙️ Environment Variables

### Minimal .env for Simple Auth:
```bash
# Database
DB_NAME=inventory_mgmt
DB_USER=postgres
DB_PASSWORD=your_password
DB_HOST=postgres

# Django
SECRET_KEY=your-secret-key
DEBUG=False
ALLOWED_HOSTS=yourdomain.com

# Frontend
NEXT_PUBLIC_API_URL=http://localhost:8000

# CORS
CORS_ALLOW_ALL_ORIGINS=True
CORS_ALLOWED_ORIGINS=http://localhost:3001
CSRF_TRUSTED_ORIGINS=http://localhost:3001

# Superuser
DJANGO_SUPERUSER_USERNAME=admin
DJANGO_SUPERUSER_PASSWORD=admin123
```

## 🔄 Switching Back to OAuth Later

When ready to use OAuth again:

1. Uncomment OAuth settings in `backend/backend/settings.py`
2. Add Keycloak service back to `docker-compose.yml`
3. Update frontend AuthContext to use OAuth flow
4. Redeploy

## ✅ Testing Checklist

- [ ] Backend running on port 8000
- [ ] Frontend running on port 3001
- [ ] Admin user exists (username: admin)
- [ ] Can access login page
- [ ] Can submit login form
- [ ] Check browser console for errors
- [ ] Check backend logs for request
- [ ] Session cookie is set after login
- [ ] Can access dashboard after login
- [ ] Can logout successfully

