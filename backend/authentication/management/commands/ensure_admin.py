"""
Django management command to ensure admin user exists with proper permissions
"""

from django.core.management.base import BaseCommand
from django.contrib.auth.models import User
from authentication.models import UserProfile


class Command(BaseCommand):
    help = 'Ensure admin user exists with correct password and ADMIN role'

    def handle(self, *args, **options):
        username = 'admin'
        password = 'admin123'
        email = 'admin@example.com'
        
        try:
            admin = User.objects.get(username=username)
            self.stdout.write(f'✅ Admin user already exists: {username}')
            
            # Update password to ensure it's correct
            admin.set_password(password)
            admin.is_staff = True
            admin.is_superuser = True
            admin.is_active = True
            admin.save()
            
            self.stdout.write(self.style.SUCCESS(f'✅ Admin password updated to: {password}'))
            
        except User.DoesNotExist:
            # Create admin user
            admin = User.objects.create_superuser(
                username=username,
                email=email,
                password=password
            )
            self.stdout.write(self.style.SUCCESS(f'✅ Admin user created: {username} / {password}'))
        
        # Ensure UserProfile exists with ADMIN role
        profile, created = UserProfile.objects.get_or_create(
            user=admin,
            defaults={
                'role': 'ADMIN',
                'provider': 'local',
                'department': 'IT',
                'position': 'Administrator',
            }
        )
        
        if not created:
            # Update existing profile to ADMIN
            profile.role = 'ADMIN'
            profile.save()
            self.stdout.write(self.style.SUCCESS(f'✅ Admin profile updated with ADMIN role'))
        else:
            self.stdout.write(self.style.SUCCESS(f'✅ Admin profile created with ADMIN role'))

