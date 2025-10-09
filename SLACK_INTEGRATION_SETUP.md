# 🚀 Slack Integration Setup Guide

This guide will help you set up Slack integration to automatically sync employee data for inventory assignments.

## 📋 Overview

The Slack integration provides:
- **Employee Data Sync**: Automatically import user profiles from Slack
- **Rich User Information**: Names, emails, titles, departments, avatars
- **Assignment Dropdowns**: Use real employee data for item assignments
- **Real-time Sync**: Keep employee data up-to-date

## 🔧 Setup Instructions

### 1. Create Slack App

1. Go to [Slack API Apps](https://api.slack.com/apps)
2. Click **"Create New App"**
3. Choose **"From scratch"**
4. Enter app name: `Inventory Management`
5. Select your workspace
6. Click **"Create App"**

### 2. Configure OAuth Scopes

1. In your app settings, go to **"OAuth & Permissions"**
2. Scroll to **"Scopes"** section
3. Add these **Bot Token Scopes**:
   - `users:read` - View people in workspace
   - `users:read.email` - View email addresses of people in workspace
   - `users.profile:read` - View profile details about people in workspace

### 3. Install App to Workspace

1. In **"OAuth & Permissions"**, click **"Install to Workspace"**
2. Review permissions and click **"Allow"**
3. Copy the **"Bot User OAuth Token"** (starts with `xoxb-`)

### 4. Configure Backend

Add to your `.env` file:
```env
SLACK_BOT_TOKEN=xoxb-your-bot-token-here
SLACK_SIGNING_SECRET=your-signing-secret-here
```

### 5. Run Database Migration

```bash
cd backend
python manage.py makemigrations
python manage.py migrate
```

### 6. Sync Employees

```bash
# Test connection
python manage.py sync_slack_employees --test-connection

# Sync all employees
python manage.py sync_slack_employees

# Force update existing employees
python manage.py sync_slack_employees --force-update

# Sync specific user
python manage.py sync_slack_employees --user U1234567890
```

## 🎯 Usage

### API Endpoints

```bash
# List employees for dropdowns
GET /api/v1/employees/
GET /api/v1/employees/?search=john
GET /api/v1/employees/?department=Engineering

# Get employee details
GET /api/v1/employees/U1234567890/
GET /api/v1/employees/123/

# Sync employees
POST /api/v1/employees/sync/
POST /api/v1/employees/sync/ {"force_update": true}

# Get departments
GET /api/v1/employees/departments/
```

### Frontend Integration

```typescript
import { employeesApi } from '@/lib/api';

// Get employees for assignment dropdown
const employees = await employeesApi.getAll({
  search: 'john',
  active_only: true,
  limit: 50
});

// Sync employees from Slack
await employeesApi.sync({ force_update: true });
```

## 📊 Employee Data Structure

```typescript
interface Employee {
  id: number;
  slack_user_id: string;        // U1234567890
  username: string;             // john.doe
  display_name: string;         // John D.
  real_name: string;           // John Doe
  full_name: string;           // Computed full name
  email: string;               // john@company.com
  title: string;               // Software Engineer
  department: string;          // Engineering
  avatar_url: string;          // Profile picture URL
  is_active: boolean;          // Active in Slack
  slack_mention: string;       // <@U1234567890>
  profile_url: string;         // Slack profile link
}
```

## 🔄 Automated Sync

Set up automated sync with cron job:

```bash
# Add to crontab (sync every hour)
0 * * * * cd /path/to/backend && python manage.py sync_slack_employees

# Or use Django-cron for more control
```

## 🛠️ Troubleshooting

### Common Issues

1. **"No module named 'rest_framework'"**
   ```bash
   pip install djangorestframework
   ```

2. **"Slack API error: missing_scope"**
   - Check OAuth scopes in Slack app settings
   - Reinstall app to workspace

3. **"Connection failed"**
   - Verify SLACK_BOT_TOKEN in .env
   - Test with: `python manage.py sync_slack_employees --test-connection`

4. **"No employees synced"**
   - Check if users exist in Slack workspace
   - Verify bot has access to user list

### Debug Commands

```bash
# Test Slack connection
python manage.py sync_slack_employees --test-connection

# Sync with verbose output
python manage.py sync_slack_employees --verbosity=2

# Check Django logs
tail -f logs/debug.log
```

## 🔐 Security Notes

- Store Slack tokens securely in environment variables
- Use HTTPS in production
- Regularly rotate Slack app credentials
- Monitor API usage and rate limits

## 📈 Monitoring

Track sync statistics:
- Employees fetched from Slack
- New employees created
- Existing employees updated
- Sync errors and failures

## 🚀 Next Steps

1. **Update Assignment UI**: Modify assignment forms to use employee dropdowns
2. **Add Notifications**: Send Slack messages for assignments/returns
3. **Sync Scheduling**: Set up automated daily sync
4. **Department Filtering**: Add department-based assignment rules
5. **Avatar Display**: Show employee avatars in UI

## 📚 Resources

- [Slack API Documentation](https://api.slack.com/)
- [OAuth Scopes Reference](https://api.slack.com/scopes)
- [Rate Limiting](https://api.slack.com/docs/rate-limits)
- [Django Management Commands](https://docs.djangoproject.com/en/stable/howto/custom-management-commands/)
