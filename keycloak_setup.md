# Keycloak Setup Guide

## 🔐 What is Keycloak?

Keycloak is an open-source Identity and Access Management (IAM) solution that provides:
- Single Sign-On (SSO)
- User authentication and authorization
- OAuth2/OIDC support
- User management

## 🚀 Quick Start with Docker Compose

Keycloak is automatically started when you run `docker-compose up`:

```bash
# Start all services (including Keycloak)
docker-compose up -d

# Check Keycloak is running
docker-compose ps keycloak

# View Keycloak logs
docker-compose logs -f keycloak
```

## 🌐 Access Keycloak

### Admin Console
- **URL:** http://localhost:8080
- **Username:** `admin` (from .env: `KEYCLOAK_ADMIN`)
- **Password:** `admin` (from .env: `KEYCLOAK_ADMIN_PASSWORD`)

### Important URLs
- Admin Console: http://localhost:8080/admin
- Account Console: http://localhost:8080/realms/inventory/account
- Health Check: http://localhost:8080/health

## ⚙️ Initial Configuration

### Step 1: Create a Realm

1. Login to Keycloak admin console: http://localhost:8080
2. Click dropdown in top-left (says "master")
3. Click "Create Realm"
4. Enter name: `inventory`
5. Click "Create"

### Step 2: Create a Client

1. In the `inventory` realm, click "Clients" in left menu
2. Click "Create client"
3. Fill in:
   - **Client ID:** `inventory-app`
   - **Client Protocol:** `openid-connect`
4. Click "Next"
5. Enable:
   - **Client authentication:** ON
   - **Authorization:** OFF
   - **Standard flow:** ON (for web login)
   - **Direct access grants:** ON (for API)
6. Click "Next"
7. Set **Valid redirect URIs:**
   ```
   http://localhost:8000/*
   http://localhost:3001/*
   ```
8. Set **Web origins:**
   ```
   http://localhost:8000
   http://localhost:3001
   ```
9. Click "Save"

### Step 3: Get Client Secret

1. Go to client `inventory-app`
2. Click "Credentials" tab
3. Copy the "Client secret"
4. Update your `.env` file:
   ```bash
   KEYCLOAK_CLIENT_SECRET=paste-secret-here
   ```
5. Restart backend:
   ```bash
   docker-compose restart backend
   ```

### Step 4: Create a Test User

1. Click "Users" in left menu
2. Click "Create new user"
3. Fill in:
   - **Username:** `testuser`
   - **Email:** `test@example.com`
   - **First name:** `Test`
   - **Last name:** `User`
4. Click "Create"
5. Go to "Credentials" tab
6. Click "Set password"
7. Enter password (e.g., `password`)
8. Turn OFF "Temporary"
9. Click "Save"

## 🧪 Test Authentication

### Test from Backend

```bash
# Open Django shell
docker exec -it inventory-backend python manage.py shell

# Test Keycloak connection
from social_core.backends.keycloak import KeycloakOAuth2
print(KeycloakOAuth2.AUTHORIZATION_URL)
```

### Test Login Flow

1. Go to: http://localhost:8000/auth/login/keycloak-oidc/
2. You should be redirected to Keycloak
3. Login with `testuser` / `password`
4. You should be redirected back to your app

## 🔧 Environment Variables

### Keycloak Service (.env)
```bash
# Keycloak Admin Access
KEYCLOAK_ADMIN=admin
KEYCLOAK_ADMIN_PASSWORD=admin

# Keycloak Database
KEYCLOAK_DB_NAME=keycloak

# Keycloak Networking
KEYCLOAK_PORT=8080
KEYCLOAK_HOSTNAME=localhost
```

### Backend OAuth Integration (.env)
```bash
# Keycloak Realm URL
KEYCLOAK_ENDPOINT=http://localhost:8080/realms/inventory

# Client Credentials
KEYCLOAK_CLIENT_ID=inventory-app
KEYCLOAK_CLIENT_SECRET=your-secret-from-step-3

# SSL Settings (False for development)
SOCIAL_AUTH_REDIRECT_IS_HTTPS=False
SOCIAL_AUTH_VERIFY_SSL=False
```

## 📊 Docker Compose Configuration

Keycloak service in `docker-compose.yml`:

```yaml
keycloak:
  image: quay.io/keycloak/keycloak:23.0
  ports:
    - "8080:8080"
  environment:
    KEYCLOAK_ADMIN: admin
    KEYCLOAK_ADMIN_PASSWORD: admin
    KC_DB: postgres
    KC_DB_URL: jdbc:postgresql://postgres:5432/keycloak
  command:
    - start-dev  # Development mode
  depends_on:
    - postgres
  volumes:
    - keycloak_data:/opt/keycloak/data
```

## 🗄️ Database

Keycloak uses **its own database** in PostgreSQL:
- **Database Name:** `keycloak` (configurable via `KEYCLOAK_DB_NAME`)
- **Shared PostgreSQL:** Uses same postgres container as application
- **Separate Schema:** Keycloak data is isolated from application data

## 🔍 Troubleshooting

### Keycloak not starting

```bash
# Check logs
docker-compose logs keycloak

# Common issues:
# - PostgreSQL not ready (wait for health check)
# - Port 8080 already in use
# - Database connection issues
```

### Can't access admin console

```bash
# Verify Keycloak is running
docker-compose ps keycloak

# Check health
curl http://localhost:8080/health

# Verify port is exposed
netstat -an | grep 8080
```

### Authentication not working

```bash
# Check backend can reach Keycloak
docker exec inventory-backend curl http://keycloak:8080/health

# Verify client secret is correct in .env
docker exec inventory-backend env | grep KEYCLOAK_CLIENT_SECRET

# Check Django settings
docker exec inventory-backend python manage.py shell -c "from django.conf import settings; print(settings.SOCIAL_AUTH_KEYCLOAK_KEY)"
```

### Reset Keycloak

```bash
# Stop and remove Keycloak data
docker-compose down
docker volume rm inventory_keycloak_data

# Start fresh
docker-compose up -d keycloak
```

## 🏭 Production Configuration

For production, change `start-dev` to `start`:

```yaml
keycloak:
  command:
    - start
    - --optimized
  environment:
    KC_HOSTNAME_STRICT: true
    KC_HOSTNAME_STRICT_HTTPS: true
    KC_PROXY: edge
    KC_HTTP_ENABLED: false  # Use HTTPS only
```

And update `.env`:
```bash
KEYCLOAK_HOSTNAME=auth.yourdomain.com
SOCIAL_AUTH_REDIRECT_IS_HTTPS=True
SOCIAL_AUTH_VERIFY_SSL=True
KEYCLOAK_ENDPOINT=https://auth.yourdomain.com/realms/inventory
```

## 📚 Useful Commands

```bash
# Start only Keycloak
docker-compose up -d keycloak

# View Keycloak logs
docker-compose logs -f keycloak

# Restart Keycloak
docker-compose restart keycloak

# Stop Keycloak
docker-compose stop keycloak

# Access Keycloak container
docker exec -it inventory-keycloak bash

# Check Keycloak version
docker exec inventory-keycloak /opt/keycloak/bin/kc.sh --version

# Export realm configuration
docker exec inventory-keycloak /opt/keycloak/bin/kc.sh export --dir /tmp/export --realm inventory
```

## 🔗 Resources

- Keycloak Documentation: https://www.keycloak.org/documentation
- Server Admin Guide: https://www.keycloak.org/docs/latest/server_admin/
- OAuth2/OIDC: https://www.keycloak.org/docs/latest/securing_apps/

## 🎯 Next Steps

1. Create realm: `inventory`
2. Create client: `inventory-app`
3. Get client secret
4. Update `.env` with secret
5. Create test users
6. Test login flow
7. Configure user attributes/roles as needed


