"""
Django Management Command: Sync Slack Employees

This command fetches employee data from Slack API and
synchronizes it with the local Employee model.

Usage:
    python manage.py sync_slack_employees
    python manage.py sync_slack_employees --force-update
    python manage.py sync_slack_employees --user U1234567890
"""

from django.core.management.base import BaseCommand, CommandError
from django.conf import settings
from inventory.services.slack import SlackService, SlackAPIError
from inventory.models.employees import Employee


class Command(BaseCommand):
    help = 'Sync employee data from Slack API'
    
    def add_arguments(self, parser):
        parser.add_argument(
            '--force-update',
            action='store_true',
            help='Force update existing employees'
        )
        
        parser.add_argument(
            '--user',
            type=str,
            help='Sync specific user by Slack user ID'
        )
        
        parser.add_argument(
            '--test-connection',
            action='store_true',
            help='Test Slack API connection only'
        )
    
    def handle(self, *args, **options):
        """Execute the command"""
        
        try:
            # Initialize Slack service
            slack_service = SlackService()
            
            # Test connection if requested
            if options['test_connection']:
                self.test_slack_connection(slack_service)
                return
            
            # Sync specific user if requested
            if options['user']:
                self.sync_single_user(slack_service, options['user'])
                return
            
            # Sync all users
            self.sync_all_users(slack_service, options['force_update'])
            
        except SlackAPIError as e:
            raise CommandError(f'Slack API error: {e}')
        except Exception as e:
            raise CommandError(f'Unexpected error: {e}')
    
    def test_slack_connection(self, slack_service):
        """Test Slack API connection"""
        self.stdout.write('Testing Slack API connection...')
        
        try:
            workspace_info = slack_service.test_connection()
            
            self.stdout.write(
                self.style.SUCCESS('✅ Slack connection successful!')
            )
            
            self.stdout.write(f'Workspace: {workspace_info["team"]}')
            self.stdout.write(f'Team ID: {workspace_info["team_id"]}')
            self.stdout.write(f'Bot User: {workspace_info["user"]}')
            self.stdout.write(f'URL: {workspace_info["url"]}')
            
        except Exception as e:
            self.stdout.write(
                self.style.ERROR(f'❌ Connection failed: {e}')
            )
    
    def sync_single_user(self, slack_service, user_id):
        """Sync a specific user"""
        self.stdout.write(f'Syncing user: {user_id}')
        
        try:
            employee = slack_service.sync_employee(user_id)
            
            self.stdout.write(
                self.style.SUCCESS(f'✅ Successfully synced: {employee.full_name}')
            )
            
            self.display_employee_info(employee)
            
        except Exception as e:
            self.stdout.write(
                self.style.ERROR(f'❌ Failed to sync user {user_id}: {e}')
            )
    
    def sync_all_users(self, slack_service, force_update):
        """Sync all users from Slack"""
        self.stdout.write('Starting Slack employee sync...')
        
        if force_update:
            self.stdout.write('Force update enabled - will update existing employees')
        
        try:
            stats = slack_service.sync_employees(force_update=force_update)
            
            self.stdout.write(
                self.style.SUCCESS('✅ Sync completed successfully!')
            )
            
            # Display statistics
            self.stdout.write('\n📊 Sync Statistics:')
            self.stdout.write(f'  Fetched from Slack: {stats["fetched"]}')
            self.stdout.write(f'  Created: {stats["created"]}')
            self.stdout.write(f'  Updated: {stats["updated"]}')
            self.stdout.write(f'  Skipped: {stats["skipped"]}')
            self.stdout.write(f'  Errors: {stats["errors"]}')
            
            # Show some example employees
            self.show_sample_employees()
            
        except Exception as e:
            self.stdout.write(
                self.style.ERROR(f'❌ Sync failed: {e}')
            )
    
    def display_employee_info(self, employee):
        """Display employee information"""
        self.stdout.write('\n👤 Employee Details:')
        self.stdout.write(f'  Name: {employee.full_name}')
        self.stdout.write(f'  Username: @{employee.username}')
        self.stdout.write(f'  Email: {employee.email or "Not provided"}')
        self.stdout.write(f'  Title: {employee.title or "Not provided"}')
        self.stdout.write(f'  Department: {employee.department or "Not provided"}')
        self.stdout.write(f'  Active: {"Yes" if employee.is_active else "No"}')
        self.stdout.write(f'  Slack ID: {employee.slack_user_id}')
    
    def show_sample_employees(self):
        """Show sample of synced employees"""
        employees = Employee.objects.filter(is_active=True)[:5]
        
        if employees:
            self.stdout.write('\n👥 Sample Employees:')
            for emp in employees:
                status = "✅" if emp.is_active else "❌"
                self.stdout.write(f'  {status} {emp.full_name} (@{emp.username}) - {emp.title or "No title"}')
        
        total_active = Employee.objects.filter(is_active=True).count()
        total_all = Employee.objects.count()
        
        self.stdout.write(f'\n📈 Total: {total_active} active employees out of {total_all} total')
    
    def handle_slack_setup_instructions(self):
        """Show instructions for setting up Slack integration"""
        self.stdout.write(
            self.style.WARNING('\n⚠️  Slack integration setup required!')
        )
        
        self.stdout.write('\n📋 Setup Instructions:')
        self.stdout.write('1. Create a Slack App at https://api.slack.com/apps')
        self.stdout.write('2. Add Bot Token Scopes: users:read, users:read.email')
        self.stdout.write('3. Install app to your workspace')
        self.stdout.write('4. Copy Bot User OAuth Token')
        self.stdout.write('5. Add to settings: SLACK_BOT_TOKEN = "xoxb-your-token"')
        
        self.stdout.write('\n🔧 Environment Setup:')
        self.stdout.write('Add to your .env file:')
        self.stdout.write('SLACK_BOT_TOKEN=xoxb-your-bot-token-here')
        
        self.stdout.write('\n📖 Documentation:')
        self.stdout.write('https://api.slack.com/authentication/basics')
