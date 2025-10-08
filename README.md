# Inventory Management System

A modern, full-stack inventory management application with SSO authentication, real-time tracking, and comprehensive audit logging.

## 🏗️ Architecture

- **Frontend**: Next.js 15 with TypeScript and Tailwind CSS
- **Backend**: Django 5.2 with Django REST Framework
- **Database**: SQLite (development) / PostgreSQL (production)
- **Authentication**: Keycloak SSO + Azure AD support
- **API**: RESTful APIs with session-based authentication

## 🚀 Features

### Core Functionality
- ✅ **Asset Tracking**: Complete inventory item management
- ✅ **Assignment System**: Track who has what equipment
- ✅ **Audit Logging**: Comprehensive activity tracking
- ✅ **User Management**: Role-based permissions
- ✅ **Maintenance Tracking**: Equipment lifecycle management
- ✅ **Reporting**: Analytics and insights

### Authentication & Security
- ✅ **Single Sign-On**: Keycloak integration
- ✅ **Role-Based Access**: ADMIN, USER, VIEWER roles
- ✅ **Session Management**: Secure cookie-based auth
- ✅ **Audit Trails**: Complete security logging
- ✅ **CORS Protection**: Cross-origin security

### User Interface
- ✅ **Modern Design**: Clean, responsive interface
- ✅ **Real-time Updates**: Live data synchronization
- ✅ **Permission-based UI**: Show/hide based on user roles
- ✅ **Mobile Responsive**: Works on all devices

## 📋 Prerequisites

- **Python 3.13+**
- **Node.js 18+**
- **Keycloak Server** (for SSO)
- **Git**

## 🛠️ Installation

### 1. Clone Repository
```bash
git clone <your-repo-url>
cd inventory_mgmt
```

### 2. Backend Setup (Django)
```bash
# Navigate to backend
cd backend

# Create virtual environment
python -m venv .venv
source .venv/bin/activate  # On Windows: .venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Run migrations
python manage.py migrate

# Create superuser (optional)
python manage.py createsuperuser

# Start Django server
python manage.py runserver
```

### 3. Frontend Setup (Next.js)
```bash
# Navigate to frontend
cd frontend

# Install dependencies
npm install

# Start development server
npm run dev
```

### 4. Keycloak Setup
```bash
# Start Keycloak (using Docker)
docker run -p 8080:8080 \
  -e KEYCLOAK_ADMIN=admin \
  -e KEYCLOAK_ADMIN_PASSWORD=admin \
  quay.io/keycloak/keycloak:latest \
  start-dev
```

**Configure Keycloak:**
1. Visit: `http://localhost:8080/admin`
2. Login with: `admin/admin`
3. Create realm: `inventory`
4. Create client: `inventory-app`
5. Configure redirect URIs: `http://localhost:8000/oauth/complete/keycloak/`

## 🔧 Configuration

### Environment Variables

Create `.env` files for configuration:

**Backend (.env in backend directory):**
```bash
SECRET_KEY=your-secret-key-here
DEBUG=True

# Keycloak Configuration
KEYCLOAK_ENDPOINT=http://localhost:8080/realms/inventory
KEYCLOAK_CLIENT_ID=inventory-app
KEYCLOAK_CLIENT_SECRET=your-client-secret
KEYCLOAK_CLIENT_PUBLIC_SECRET=

# Azure AD (Optional)
AZURE_TENANT_ID=
AZURE_CLIENT_ID=
AZURE_CLIENT_SECRET=
```

**Frontend (.env.local in frontend directory):**
```bash
NEXT_PUBLIC_API_URL=http://localhost:8000
```

### Database Configuration

**Development (SQLite):**
- Database file: `backend/db.sqlite3`
- Automatically created on first migration

**Production (PostgreSQL):**
```python
# Update backend/backend/settings.py
DATABASES = {
    'default': {
        'ENGINE': 'django.db.backends.postgresql',
        'NAME': 'inventory_db',
        'USER': 'your_user',
        'PASSWORD': 'your_password',
        'HOST': 'localhost',
        'PORT': '5432',
    }
}
```

## 🚀 Development

### Running the Application

1. **Start Backend** (Terminal 1):
   ```bash
   cd backend
   source .venv/bin/activate
   python manage.py runserver
   ```

2. **Start Frontend** (Terminal 2):
   ```bash
   cd frontend
   npm run dev
   ```

3. **Access Application**:
   - Frontend: `http://localhost:3000`
   - Backend API: `http://localhost:8000`
   - Django Admin: `http://localhost:8000/admin`

### Authentication Flow

1. **Visit**: `http://localhost:3000`
2. **Click**: "Sign In with SSO"
3. **Authenticate**: At Keycloak (localhost:8080)
4. **Redirected**: Back to dashboard (localhost:3000)

## 📚 API Documentation

### Authentication Endpoints