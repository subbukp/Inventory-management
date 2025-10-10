import os
from pathlib import Path
from decouple import config  # ✅ Add this for .env file loading

BASE_DIR = Path(__file__).resolve().parent.parent

# ✅ Load from .env file or environment
SECRET_KEY = config('SECRET_KEY', default='django-insecure-your-secret-key-here')
DEBUG = config('DEBUG', default=True, cast=bool)
ALLOWED_HOSTS = ['localhost', '127.0.0.1', '0.0.0.0', '*']

# ✅ Clean app configuration
INSTALLED_APPS = [
    'django.contrib.admin',
    'django.contrib.auth',
    'django.contrib.contenttypes',
    'django.contrib.sessions',
    'django.contrib.messages',
    'django.contrib.staticfiles',
    
    # Third party
    'rest_framework',
    'corsheaders',
    'social_django',  # ✅ OAuth package
    
    # Local apps
    'inventory',
    'authentication',
    'django_extensions' 
]

MIDDLEWARE = [
    'corsheaders.middleware.CorsMiddleware',
    'django.middleware.security.SecurityMiddleware',
    'django.contrib.sessions.middleware.SessionMiddleware',
    'django.middleware.common.CommonMiddleware',
    'django.middleware.csrf.CsrfViewMiddleware',
    'django.contrib.auth.middleware.AuthenticationMiddleware',
    'social_django.middleware.SocialAuthExceptionMiddleware',  # ✅ OAuth middleware
    'django.contrib.messages.middleware.MessageMiddleware',
    'django.middleware.clickjacking.XFrameOptionsMiddleware',
]

ROOT_URLCONF = 'backend.urls'

TEMPLATES = [
    {
        'BACKEND': 'django.template.backends.django.DjangoTemplates',
        'DIRS': [],
        'APP_DIRS': True,
        'OPTIONS': {
            'context_processors': [
                'django.template.context_processors.debug',
                'django.template.context_processors.request',
                'django.contrib.auth.context_processors.auth',
                'django.contrib.messages.context_processors.messages',
                'social_django.context_processors.backends',  # ✅ Social auth context
                'social_django.context_processors.login_redirect',
            ],
        },
    },
]

WSGI_APPLICATION = 'backend.wsgi.application'

# Database
DATABASES = {
    'default': {
        'ENGINE': 'django.db.backends.sqlite3',
        'NAME': BASE_DIR / 'db.sqlite3',
    }
}

# Password validation
AUTH_PASSWORD_VALIDATORS = [
    {
        'NAME': 'django.contrib.auth.password_validation.UserAttributeSimilarityValidator',
    },
    {
        'NAME': 'django.contrib.auth.password_validation.MinimumLengthValidator',
    },
    {
        'NAME': 'django.contrib.auth.password_validation.CommonPasswordValidator',
    },
    {
        'NAME': 'django.contrib.auth.password_validation.NumericPasswordValidator',
    },
]

# Internationalization
LANGUAGE_CODE = 'en-us'
TIME_ZONE = 'UTC'
USE_I18N = True
USE_TZ = True

# Static files
STATIC_URL = 'static/'
DEFAULT_AUTO_FIELD = 'django.db.models.BigAutoField'

# ✅ Slack Integration Settings
SLACK_BOT_TOKEN = config('SLACK_BOT_TOKEN', default='')
SLACK_SIGNING_SECRET = config('SLACK_SIGNING_SECRET', default='')

# Slack API Configuration
SLACK_API_BASE_URL = 'https://slack.com/api'
SLACK_SYNC_BATCH_SIZE = 200  # Max users to fetch per API call

# ✅ CORS Configuration - Updated for session auth
CORS_ALLOW_ALL_ORIGINS = True  # For development
CORS_ALLOW_CREDENTIALS = True  # ✅ Already correct
CORS_ALLOWED_ORIGINS = [
    "http://localhost:3000",
    "http://localhost:3001",  # ✅ Add current frontend port
    "http://127.0.0.1:3000",
    "http://127.0.0.1:3001",
]

# ✅ Add CSRF settings for cross-origin requests
CSRF_TRUSTED_ORIGINS = [
    "http://localhost:3000",
    "http://localhost:3001",  # ✅ Add current frontend port
    "http://127.0.0.1:3000",
    "http://127.0.0.1:3001",
]

# ✅ Authentication Backends
AUTHENTICATION_BACKENDS = [
    #"backend.custom_keycloak.DebugKeycloakOAuth2",  # ✅ Uncomment this
    'social_core.backends.keycloak.KeycloakOAuth2',
    'social_core.backends.azuread_tenant.AzureADTenantOAuth2',
    'django.contrib.auth.backends.ModelBackend',
]

# ✅ Complete Keycloak Configuration
KEYCLOAK_ENDPOINT = config("KEYCLOAK_ENDPOINT", default="http://localhost:8080/realms/inventory")
REALM_URL = str(KEYCLOAK_ENDPOINT).rstrip("/")

# ✅ Keycloak OAuth Settings
SOCIAL_AUTH_KEYCLOAK_KEY = config("KEYCLOAK_CLIENT_ID", default="inventory-app")
SOCIAL_AUTH_KEYCLOAK_SECRET = config("KEYCLOAK_CLIENT_SECRET", default="test-secret")
SOCIAL_AUTH_KEYCLOAK_PUBLIC_KEY = config("KEYCLOAK_CLIENT_PUBLIC_SECRET", default="")

# ✅ Keycloak Endpoints 
SOCIAL_AUTH_KEYCLOAK_AUTHORIZATION_URL = f"{REALM_URL}/protocol/openid-connect/auth"
SOCIAL_AUTH_KEYCLOAK_ACCESS_TOKEN_URL = f"{REALM_URL}/protocol/openid-connect/token"
SOCIAL_AUTH_KEYCLOAK_USER_INFO_URL = f"{REALM_URL}/protocol/openid-connect/userinfo"
SOCIAL_AUTH_KEYCLOAK_LOGOUT_URL = f"{REALM_URL}/protocol/openid-connect/logout"

# ✅ Keycloak OIDC Specific Settings
SOCIAL_AUTH_KEYCLOAK_OIDC_ENDPOINT = REALM_URL
SOCIAL_AUTH_KEYCLOAK_OIDC_KEY = SOCIAL_AUTH_KEYCLOAK_KEY
SOCIAL_AUTH_KEYCLOAK_OIDC_SECRET = SOCIAL_AUTH_KEYCLOAK_SECRET

# ✅ CRITICAL: JWT Validation Settings to fix audience error
#SOCIAL_AUTH_KEYCLOAK_AUDIENCE = SOCIAL_AUTH_KEYCLOAK_KEY
#SOCIAL_AUTH_KEYCLOAK_ID_TOKEN_DECRYPTION_KEY = SOCIAL_AUTH_KEYCLOAK_SECRET
#SOCIAL_AUTH_KEYCLOAK_EXTRA_DATA = ['refresh_token', 'id_token']
#SOCIAL_AUTH_KEYCLOAK_VERIFY_SSL = False
#SOCIAL_AUTH_KEYCLOAK_IGNORE_DEFAULT_SCOPE = True
#SOCIAL_AUTH_KEYCLOAK_USE_UNIQUE_USER_ID = True

# ✅ Azure AD Configuration
SOCIAL_AUTH_AZUREAD_TENANT_OAUTH2_TENANT_ID = config('AZURE_TENANT_ID', default='')
SOCIAL_AUTH_AZUREAD_TENANT_OAUTH2_KEY = config('AZURE_CLIENT_ID', default='')
SOCIAL_AUTH_AZUREAD_TENANT_OAUTH2_SECRET = config('AZURE_CLIENT_SECRET', default='')

# ✅ Social Auth Pipeline
SOCIAL_AUTH_PIPELINE = [
    'social_core.pipeline.social_auth.social_details',
    'social_core.pipeline.social_auth.social_uid',
    'social_core.pipeline.social_auth.auth_allowed',
    'social_core.pipeline.social_auth.social_user',
    'social_core.pipeline.user.get_username',
    'social_core.pipeline.user.create_user',
    'authentication.pipeline.create_user_profile',  # ✅ Our custom pipeline
    'social_core.pipeline.social_auth.associate_user',
    'social_core.pipeline.social_auth.load_extra_data',
    'social_core.pipeline.user.user_details',
]

# ✅ Redirect URLs - Updated to point to Next.js frontend
SOCIAL_AUTH_LOGIN_REDIRECT_URL = 'http://localhost:3001/dashboard/'  # ✅ Next.js frontend
SOCIAL_AUTH_LOGIN_ERROR_URL = 'http://localhost:3001/auth/error/'    # ✅ Next.js error page
SOCIAL_AUTH_LOGOUT_REDIRECT_URL = 'http://localhost:3001/'           # ✅ Next.js home page

# ✅ Additional OAuth Settings
SOCIAL_AUTH_REDIRECT_IS_HTTPS = False  # Set to True in production
SOCIAL_AUTH_VERIFY_SSL = False  # Set to True in production

# Django REST Framework
REST_FRAMEWORK = {
    'DEFAULT_PERMISSION_CLASSES': [
        'rest_framework.permissions.IsAuthenticated',
    ],
    'DEFAULT_AUTHENTICATION_CLASSES': [
        'rest_framework.authentication.SessionAuthentication',
    ],
    'DEFAULT_RENDERER_CLASSES': [
        'rest_framework.renderers.JSONRenderer',
    ],
}

# ✅ Simple Logging
LOGGING = {
    'version': 1,
    'disable_existing_loggers': False,
    'handlers': {
        'console': {
            'level': 'INFO',
            'class': 'logging.StreamHandler',
        },
    },
    'loggers': {
        'authentication': {
            'handlers': ['console'],
            'level': 'INFO',
        },
        'social_django': {
            'handlers': ['console'],
            'level': 'DEBUG',  # ✅ Debug social auth issues
        },
    },
    'root': {
        'handlers': ['console'],
        'level': 'WARNING',
    },
} 

# ✅ COMPLETELY DISABLE JWT SIGNATURE VERIFICATION
#SOCIAL_AUTH_KEYCLOAK_JWT_ALGORITHMS = []  # Empty list = no verification
#SOCIAL_AUTH_KEYCLOAK_JWT_DECODE_OPTIONS = {
#    'verify_signature': False,
#    'verify_aud': False,
#    'verify_exp': False,
#    'verify_iat': False,
#    'verify_nbf': False,
#    'verify_jti': False,
#    'verify_at_hash': False,
#    'verify_sub': False,
#}

# ✅ Disable all key-related settings
#SOCIAL_AUTH_KEYCLOAK_JWKS_URI = None
#SOCIAL_AUTH_KEYCLOAK_PUBLIC_KEY = None

# ✅ Force use of userinfo endpoint instead of JWT parsing
SOCIAL_AUTH_KEYCLOAK_USER_INFO_URL = f"{REALM_URL}/protocol/openid-connect/userinfo"
SOCIAL_AUTH_KEYCLOAK_ACCESS_TOKEN_METHOD = 'POST'

# ✅ Additional safety settings
SOCIAL_AUTH_KEYCLOAK_VERIFY_SSL = False
#SOCIAL_AUTH_KEYCLOAK_IGNORE_DEFAULT_SCOPE = True 