# 🐳 Docker Setup Guide - PostgreSQL Migration

This guide will help you migrate from SQLite to PostgreSQL using Docker containers.

## 📋 What's Been Created

### **Docker Files:**
- `backend/Dockerfile` - Django backend container
- `frontend/Dockerfile` - Next.js frontend container (production)
- `frontend/Dockerfile.dev` - Next.js development container
- `docker-compose.yml` - Original compose file (updated with PostgreSQL)
- `docker-compose.dev.yml` - Development environment
- `docker-compose.prod.yml` - Production environment
- `setup-docker.sh` - Automated setup script

### **Key Features:**
- **PostgreSQL 15** database with persistent storage
- **Health checks** for all services
- **Auto-migration** on startup
- **Volume mounting** for development
- **Environment variable** configuration
- **Nginx reverse proxy** (production)

## 🚀 Quick Start

### **Option 1: Automated Setup**
```bash
# Make script executable
chmod +x setup-docker.sh

# Run automated setup
./setup-docker.sh
```

### **Option 2: Manual Setup**

1. **Create .env file:**
```bash
cp .env.example .env
# Edit .env with your Slack tokens and database settings
```

2. **Start PostgreSQL:**
```bash
docker-compose up -d postgres
```

3. **Start Backend:**
```bash
docker-compose up -d backend
```

4. **Start Frontend:**
```bash
docker-compose up -d frontend
```

## 🔧 Development vs Production

### **Development (with hot reloading):**
```bash
docker-compose -f docker-compose.dev.yml up -d
```

### **Production:**
```bash
docker-compose -f docker-compose.prod.yml up -d
```

## 📊 Database Migration Steps

### **1. Backup Current Data (Optional)**
```bash
# Export current SQLite data
cd backend
python3 manage.py dumpdata > backup.json
```

### **2. Start Fresh with PostgreSQL**
```bash
# Start PostgreSQL container
docker-compose up -d postgres

# Wait for it to be ready
docker-compose logs postgres

# Run migrations
docker-compose exec backend python manage.py migrate

# Create superuser
docker-compose exec backend python manage.py createsuperuser
```

### **3. Re-sync Slack Employees**
```bash
# Sync all employees from Slack
docker-compose exec backend python manage.py sync_slack_employees

# Check sync results
docker-compose exec backend python manage.py shell -c "
from inventory.models.employees import Employee
print(f'Total employees: {Employee.objects.count()}')
print(f'Active employees: {Employee.objects.filter(is_active=True).count()}')
"
```

### **4. Import Old Data (Optional)**
```bash
# If you want to restore old data
docker-compose exec backend python manage.py loaddata backup.json
```

## 🌐 Access URLs

- **Frontend**: http://localhost:3001
- **Backend API**: http://localhost:8000
- **Django Admin**: http://localhost:8000/admin
- **PostgreSQL**: localhost:5432

## 🔍 Useful Commands

### **Container Management:**
```bash
# View all services
docker-compose ps

# View logs
docker-compose logs -f
docker-compose logs backend
docker-compose logs frontend
docker-compose logs postgres

# Restart services
docker-compose restart
docker-compose restart backend

# Stop all services
docker-compose down

# Stop and remove volumes (fresh start)
docker-compose down -v
```

### **Database Operations:**
```bash
# Access PostgreSQL shell
docker-compose exec postgres psql -U postgres -d inventory_mgmt

# Run Django shell
docker-compose exec backend python manage.py shell

# Run migrations
docker-compose exec backend python manage.py migrate

# Create migrations
docker-compose exec backend python manage.py makemigrations
```

### **Slack Integration:**
```bash
# Test Slack connection
docker-compose exec backend python manage.py sync_slack_employees --test-connection

# Sync employees
docker-compose exec backend python manage.py sync_slack_employees

# Force update employees
docker-compose exec backend python manage.py sync_slack_employees --force-update
```

## 🐛 Troubleshooting

### **Common Issues:**

1. **PostgreSQL not ready:**
```bash
# Check PostgreSQL logs
docker-compose logs postgres

# Restart PostgreSQL
docker-compose restart postgres
```

2. **Backend connection errors:**
```bash
# Check backend logs
docker-compose logs backend

# Restart backend
docker-compose restart backend
```

3. **Frontend build errors:**
```bash
# Check frontend logs
docker-compose logs frontend

# Rebuild frontend
docker-compose build frontend
docker-compose up -d frontend
```

4. **Port conflicts:**
```bash
# Check what's using ports
lsof -i :3001
lsof -i :8000
lsof -i :5432

# Stop conflicting services
sudo lsof -ti:5432 | xargs kill -9
```

## 📈 Performance Benefits

### **PostgreSQL vs SQLite:**
- **🚀 Better Performance**: 10-100x faster for complex queries
- **🔒 ACID Compliance**: Better data integrity
- **👥 Concurrent Access**: Multiple users can access simultaneously
- **📊 Advanced Features**: JSON fields, full-text search, indexing
- **🔧 Production Ready**: Suitable for production deployment
- **📈 Scalability**: Handles thousands of items and users

## 🔐 Security Notes

- Change default passwords in production
- Use environment variables for secrets
- Enable SSL/TLS in production
- Regular database backups
- Monitor container logs

## 🎯 Next Steps

After successful setup:
1. **Test all functionality** with fresh PostgreSQL database
2. **Re-sync Slack employees** (387 employees)
3. **Create test inventory items**
4. **Test assignments with Slack employees**
5. **Verify real-time updates** in maintenance and logs
6. **Set up automated backups**
