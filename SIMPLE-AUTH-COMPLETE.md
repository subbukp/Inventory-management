# Simple Authentication - Complete Setup ✅

## 🎯 What Was Done

### Backend Changes:
1. ✅ Created `/auth/api/login/` endpoint (simple username/password)
2. ✅ Added CSRF exemption for login endpoint
3. ✅ Added session cookie configuration
4. ✅ Created `ensure_admin` management command

### Frontend Changes:
1. ✅ Created `/login` page with username/password form
2. ✅ Removed all OAuth/Keycloak/SSO references
3. ✅ Fixed API interceptor to redirect to `/login` (not Keycloak)
4. ✅ Updated AuthContext logout to redirect to `/login`
5. ✅ Root page redirects to `/login`

### Flow:
```
/ → /login → (enter admin/admin123) → /dashboard
```

## 🚀 How to Test

### 1. Ensure Admin User Exists
```bash
cd backend
python3 manage.py ensure_admin
```

Output should be:
```
✅ Admin user created: admin / admin123
```

### 2. Restart Backend
```bash
# Kill existing process (Ctrl+C)
python3 manage.py runserver
```

### 3. Clear Browser Data
- Open DevTools (F12)
- Application tab → Clear site data
- Or: Settings → Privacy → Clear browsing data

### 4. Test Login Flow
1. Go to: http://localhost:3001
2. Should redirect to: http://localhost:3001/login
3. Enter: `admin` / `admin123`
4. Click "Sign in"
5. Should see in console:
   ```
   🔐 Attempting login...
   ✅ Login response: { success: true, ... }
   ✅ Login successful, redirecting to dashboard...
   ```
6. Should redirect to: http://localhost:3001/dashboard

### 5. Verify Session Cookie
- DevTools → Application → Cookies → http://localhost:8000
- Should see: `sessionid` cookie

### 6. Test Creating Item
- Go to: http://localhost:3001/inventory/create
- Fill in form
- Click "Create Item"
- Should work without redirecting to login

## 🔍 Debugging

### Backend Logs Should Show:
```
✅ User admin logged in successfully
   Session key: abc123xyz...
   User authenticated: True
POST /auth/api/login/ HTTP/1.1 200
```

### If Creating Item Fails:
Check backend logs for:
```
POST /api/v1/items/create/ HTTP/1.1 401
```

This means session isn't persisting. Solutions:

**Option 1: Check cookie domain**
```python
# In settings.py
SESSION_COOKIE_DOMAIN = None  # Use default (current domain)
```

**Option 2: Disable CSRF for development**
```python
# In settings.py (ONLY for development)
if DEBUG:
    MIDDLEWARE = [m for m in MIDDLEWARE if 'csrf' not in m.lower()]
```

**Option 3: Check CORS headers**
```bash
# In browser console after login:
document.cookie  # Should show sessionid
```

## 📦 Deploy to Production

### 1. Build Backend Image
```bash
docker build -t qureai/inventory_backend:v1.3 ./backend
docker push qureai/inventory_backend:v1.3
```

### 2. Build Frontend Image
```bash
docker buildx build \
  --platform linux/amd64 \
  --build-arg NEXT_PUBLIC_API_URL=https://api.yourdomain.com \
  --no-cache \
  -t qureai/inventory_frontend:v1.4 \
  --push \
  ./frontend
```

### 3. Update docker-compose.yml
```yaml
services:
  postgres:
    # ... keep as is ...
  
  backend:
    image: qureai/inventory_backend:v1.3
    environment:
      - SECRET_KEY=${SECRET_KEY}
      - DB_PASSWORD=${DB_PASSWORD}
      # ... other vars ...
  
  frontend:
    image: qureai/inventory_frontend:v1.4
    # No Keycloak needed!
```

### 4. Deploy
```bash
# On server
docker-compose pull
docker-compose up -d
docker-compose exec backend python manage.py ensure_admin
```

## ✅ Success Criteria

- [ ] Can login with admin/admin123
- [ ] Session persists after login
- [ ] Can view dashboard
- [ ] Can create items
- [ ] Can view items
- [ ] Can edit items
- [ ] Can delete items
- [ ] Can logout
- [ ] No redirects to Keycloak

## 🔧 Current Status

**Working:**
- ✅ Login page created
- ✅ Login API endpoint created
- ✅ CSRF exemption added
- ✅ Session cookies configured
- ✅ OAuth redirects removed

**To Test:**
- Login flow
- Session persistence
- Item creation
- API calls with authentication

**Next:** Restart backend and test!

