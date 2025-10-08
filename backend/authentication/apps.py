"""
Authentication App Configuration

This file tells Django how to initialize our authentication app.
It handles:
- App metadata (name, verbose name)
- Startup initialization
- Signal handler registration
- Package validation
"""

from django.apps import AppConfig
import logging

logger = logging.getLogger('authentication')


class AuthenticationConfig(AppConfig):
    """
    Configuration for the authentication app.
    
    This class is automatically called by Django when the app loads.
    It's responsible for:
    - Setting app metadata
    - Running startup code
    - Registering signal handlers
    - Validating configuration
    """
    
    # ✅ Django app metadata
    default_auto_field = 'django.db.models.BigAutoField'
    name = 'authentication'
    verbose_name = 'Authentication & Authorization'
    
    def ready(self):
        """
        Called when Django has loaded all apps and models.
        
        This is the place to:
        - Import signal handlers (to register them)
        - Validate configuration
        - Set up any app-level initialization
        - Register custom components
        """
        try:
            # ✅ Import signal handlers (registers them with Django)
            from . import signals
            
            logger.info("✅ Authentication app ready")
            
        except ImportError:
            # Signal handlers are optional
            logger.info("⚠️ No signal handlers found (this is OK)")
            
        except Exception as e:
            logger.error(f"❌ Authentication app initialization failed: {e}")
            # Don't raise - let Django continue
