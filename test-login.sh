#!/bin/bash

echo "🧪 Testing Login Endpoint"
echo "========================="
echo ""

# Test 1: Check if backend is running
echo "1. Checking if backend is running..."
curl -s http://localhost:8000/admin/login/ > /dev/null 2>&1
if [ $? -eq 0 ]; then
    echo "✅ Backend is running on port 8000"
else
    echo "❌ Backend is NOT running on port 8000"
    echo "   Start it with: cd backend && python manage.py runserver"
    exit 1
fi

echo ""

# Test 2: Test login endpoint
echo "2. Testing login endpoint..."
RESPONSE=$(curl -s -w "\n%{http_code}" -X POST http://localhost:8000/auth/api/login/ \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"admin123"}')

HTTP_CODE=$(echo "$RESPONSE" | tail -n1)
BODY=$(echo "$RESPONSE" | head -n-1)

echo "HTTP Status: $HTTP_CODE"
echo "Response Body:"
echo "$BODY" | python3 -m json.tool 2>/dev/null || echo "$BODY"

echo ""

if [ "$HTTP_CODE" = "200" ]; then
    echo "✅ Login successful!"
elif [ "$HTTP_CODE" = "401" ]; then
    echo "❌ Login failed - Invalid credentials"
    echo ""
    echo "Possible reasons:"
    echo "  1. Admin user doesn't exist"
    echo "  2. Password is wrong"
    echo ""
    echo "To fix, run:"
    echo "  cd backend"
    echo "  python manage.py createsuperuser"
    echo "  Username: admin"
    echo "  Password: admin123"
elif [ "$HTTP_CODE" = "403" ]; then
    echo "❌ CSRF token error"
    echo "   Add @csrf_exempt to the view"
elif [ "$HTTP_CODE" = "404" ]; then
    echo "❌ Endpoint not found"
    echo "   Check URLs are configured correctly"
else
    echo "❌ Unexpected error (HTTP $HTTP_CODE)"
fi

