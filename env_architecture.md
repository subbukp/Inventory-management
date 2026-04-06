# Environment Variables Architecture

## 🎯 Simple Mount Approach (Current Setup)

```
┌─────────────────────────────────────────────────────────────┐
│  HOST MACHINE (Your Server)                                 │
│                                                              │
│  📁 inventory_mgmt/                                         │
│  ├── .env  ◄────────────────────────────────┐               │
│  ├── docker-compose.yml                      │               │
│  ├── backend/                                │               │
│  └── frontend/                               │               │
│                                              │               │
│  ┌───────────────────────────────────────┐  │               │
│  │  Docker Compose                       │  │               │
│  │  • Reads .env automatically           │  │               │
│  │  • Mounts .env into containers        │  │               │
│  └───────────────────────────────────────┘  │               │
│                                              │               │
│  ┌──────────────────────────────────────────┼──────────┐    │
│  │  BACKEND CONTAINER                       │          │    │
│  │  📁 /app/                                │          │    │
│  │  ├── .env  ◄─────────────────────────────┘          │    │
│  │  │   (mounted from host)                            │    │
│  │  ├── manage.py                                      │    │
│  │  └── backend/                                       │    │
│  │      └── settings.py                                │    │
│  │         └── config('SECRET_KEY')  ← reads .env      │    │
│  └─────────────────────────────────────────────────────┘    │
│                                                              │
│  ┌──────────────────────────────────────────┬──────────┐    │
│  │  FRONTEND CONTAINER                      │          │    │
│  │  📁 /app/                                │          │    │
│  │  ├── .env  ◄─────────────────────────────┘          │    │
│  │  │   (mounted from host)                            │    │
│  │  ├── package.json                                   │    │
│  │  └── src/                                           │    │
│  │      └── process.env.NEXT_PUBLIC_API_URL            │    │
│  └─────────────────────────────────────────────────────┘    │
│                                                              │
│  ┌─────────────────────────────────────────────────────┐    │
│  │  POSTGRES CONTAINER                                 │    │
│  │  Environment variables passed directly              │    │
│  │  (no .env mount needed)                             │    │
│  └─────────────────────────────────────────────────────┘    │
└──────────────────────────────────────────────────────────────┘
```

## ✅ Benefits of This Approach

### 1. Single Source of Truth
```
✓ ONE .env file for everything
✗ No need for backend/.env
✗ No need for frontend/.env
```

### 2. Easy Updates
```bash
# Edit configuration
nano .env

# Restart to apply
docker-compose restart

# No rebuild needed!
```

### 3. Same File, Local & Docker
```bash
# Works with Docker
docker-compose up

# Also works locally (if you copy to backend/)
cd backend
cp ../.env .env
python manage.py runserver
```

## 🔄 How Variables Flow

```
.env file (root)
    │
    ├──> Mounted to /app/.env (backend container)
    │    │
    │    └──> python-decouple reads it
    │         └──> config('SECRET_KEY') gets value
    │
    ├──> Mounted to /app/.env (frontend container)
    │    │
    │    └──> Next.js reads it at build time
    │         └──> process.env.NEXT_PUBLIC_API_URL gets value
    │
    └──> Docker Compose substitutes ${VAR} in compose file
         └──> Passes to postgres environment
```

## 📋 Complete Example

### .env file (root directory):
```bash
DB_PASSWORD=secure123
SECRET_KEY=django-secret-key
NEXT_PUBLIC_API_URL=http://localhost:8000
```

### docker-compose.yml:
```yaml
services:
  postgres:
    environment:
      POSTGRES_PASSWORD: ${DB_PASSWORD}  # ← Substituted by Docker Compose
  
  backend:
    volumes:
      - ./.env:/app/.env:ro  # ← Mounted into container
  
  frontend:
    volumes:
      - ./.env:/app/.env:ro  # ← Mounted into container
```

### Inside backend container:
```python
# backend/settings.py
from decouple import config

SECRET_KEY = config('SECRET_KEY')  # ← Reads from /app/.env
DB_PASSWORD = config('DB_PASSWORD')
```

### Inside frontend container:
```typescript
// During build
const apiUrl = process.env.NEXT_PUBLIC_API_URL  // ← Reads from /app/.env
```

## 🆚 Comparison: Mount vs Environment

### Option 1: Mount .env (Current - RECOMMENDED) ✅
```yaml
backend:
  volumes:
    - ./.env:/app/.env:ro
```

**Pros:**
- Single .env file
- Easy to update (just edit and restart)
- No rebuild needed
- Works with python-decouple
- Simple and clean

**Cons:**
- File must exist before starting
- Need to ensure .env is on server

### Option 2: Pass each variable individually ❌
```yaml
backend:
  environment:
    - SECRET_KEY=${SECRET_KEY}
    - DB_PASSWORD=${DB_PASSWORD}
    - DEBUG=${DEBUG}
    # ... 30+ more lines
```

**Pros:**
- Explicit
- Can see all vars in compose file

**Cons:**
- Very verbose
- Duplicate configuration
- Hard to maintain
- Still need .env for Docker Compose to read

### Option 3: env_file directive ⚠️
```yaml
backend:
  env_file:
    - .env
```

**Pros:**
- Built-in Docker Compose feature
- Automatically loads vars

**Cons:**
- Variables become environment vars (not file)
- python-decouple won't find them in .env file
- Need to change Django settings to read from env vars

## 🎓 Best Practices

### ✅ DO:
```bash
# Keep .env in root
inventory_mgmt/
├── .env              ← HERE
├── docker-compose.yml
├── backend/
└── frontend/

# Make it read-only in containers
volumes:
  - ./.env:/app/.env:ro

# Keep it out of git
.gitignore:
  .env
```

### ❌ DON'T:
```bash
# Don't create multiple .env files
inventory_mgmt/
├── .env              ← No
├── backend/.env      ← No
├── frontend/.env     ← No

# Don't copy .env into Docker image
COPY .env .env        ← Security risk!

# Don't commit .env to git
git add .env          ← Never!
```

## 🔧 Troubleshooting

### Problem: "python-decouple can't find variables"

**Solution:** Make sure .env is mounted
```yaml
backend:
  volumes:
    - ./.env:/app/.env:ro  # Must be here!
```

### Problem: "Frontend NEXT_PUBLIC_ vars undefined"

**Solution:** Pass them as environment too (Next.js needs this)
```yaml
frontend:
  volumes:
    - ./.env:/app/.env:ro
  environment:
    - NEXT_PUBLIC_API_URL=${NEXT_PUBLIC_API_URL}  # Required for Next.js
```

### Problem: ".env not found"

**Solution:** Create it in root
```bash
cp env.development .env
ls -la .env  # Should see it here
```

### Problem: "Changes not taking effect"

**Solution:** Restart containers
```bash
docker-compose restart
# Or
docker-compose down && docker-compose up -d
```

## 🚀 Quick Commands

```bash
# Verify .env is mounted
docker exec inventory-backend cat /app/.env | head -5

# Check what backend sees
docker exec inventory-backend python manage.py shell -c "from django.conf import settings; print(settings.SECRET_KEY)"

# Check what frontend sees
docker exec inventory-frontend env | grep NEXT_PUBLIC_

# Test database connection
docker exec inventory-backend python manage.py dbshell
```

