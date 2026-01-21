#!/bin/bash

echo "🚀 Setting up Simple Authentication System"
echo "==========================================="
echo ""

cd backend

# Step 1: Create admin user
echo "1. Creating admin user..."
python3 manage.py ensure_admin
echo ""

# Step 2: Create test employees
echo "2. Creating test employees..."
python3 manage.py create_test_employees
echo ""

# Step 3: Test login
echo "3. Testing login endpoint..."
cd ..
./test-login.sh
echo ""

echo "✅ Setup complete!"
echo ""
echo "📝 Next steps:"
echo "1. Restart backend: cd backend && python3 manage.py runserver"
echo "2. Clear browser cookies"
echo "3. Go to: http://localhost:3001/login"
echo "4. Login with: admin / admin123"
echo "5. Try creating an item or assignment"
echo ""
echo "Default credentials:"
echo "  Username: admin"
echo "  Password: admin123"

