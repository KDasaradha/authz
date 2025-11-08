from fastapi import FastAPI
from fastapi.openapi.utils import get_openapi
from app.core.config import settings

def custom_openapi(app: FastAPI):
    if app.openapi_schema:
        return app.openapi_schema
    
    openapi_schema = get_openapi(
        title="Authentication & Authorization API",
        version="1.0.0",
        description="""
        ## Comprehensive Authentication & Authorization API
        
        This API provides a complete authentication and authorization system with support for:
        
        ### Authentication Methods
        - **Password-based**: Traditional email/password authentication
        - **Multi-Factor Authentication (MFA)**: TOTP, SMS, Email verification
        - **OAuth2**: Social login with Google, GitHub
        - **JWT**: Stateless token-based authentication
        - **Passwordless**: Magic links and one-time codes
        
        ### Authorization Types
        - **Role-Based Access Control (RBAC)**: Hierarchical role system
        - **Permission-based access**: Granular permission control
        - **Resource-based authorization**: Resource ownership checks
        - **Policy-based access control**: Dynamic policy evaluation
        
        ### Features
        - User management with role assignments
        - Permission management and checking
        - Audit logging for security events
        - Session management
        - Multi-factor authentication setup
        - OAuth2 social login integration
        
        ### Security
        - JWT token authentication
        - Password hashing with bcrypt
        - Session security
        - Input validation
        - CORS protection
        - Rate limiting
        
        ### Usage
        1. Register a new user or login with existing credentials
        2. Receive JWT token for authenticated requests
        3. Use the token to access protected endpoints
        4. Check permissions before performing actions
        5. Setup MFA for enhanced security
        
        ### Error Handling
        - `401 Unauthorized`: Invalid or missing authentication
        - `403 Forbidden`: Insufficient permissions
        - `404 Not Found`: Resource not found
        - `422 Unprocessable Entity`: Validation errors
        - `500 Internal Server Error`: Server-side errors
        """,
        routes=app.routes,
    )
    
    # Add security schemes
    openapi_schema["components"]["securitySchemes"] = {
        "BearerAuth": {
            "type": "http",
            "scheme": "bearer",
            "bearerFormat": "JWT",
            "description": "JWT authentication token"
        }
    }
    
    # Add global security requirement
    openapi_schema["security"] = [{"BearerAuth": []}]
    
    # Add examples
    openapi_schema["components"]["examples"] = {
        "UserLogin": {
            "summary": "User login example",
            "value": {
                "email": "user@example.com",
                "password": "user123",
                "auth_method": "password"
            }
        },
        "UserRegistration": {
            "summary": "User registration example",
            "value": {
                "email": "newuser@example.com",
                "password": "newpassword123",
                "first_name": "John",
                "last_name": "Doe",
                "username": "johndoe"
            }
        },
        "MfaSetup": {
            "summary": "MFA setup example",
            "value": {
                "method": "totp"
            }
        },
        "AuthCheck": {
            "summary": "Authorization check example",
            "value": {
                "resource": "user",
                "action": "read",
                "resource_id": "user_123"
            }
        }
    }
    
    # Add tags with descriptions
    openapi_schema["tags"] = [
        {
            "name": "authentication",
            "description": "Authentication operations including login, registration, logout, and token management"
        },
        {
            "name": "users",
            "description": "User management operations including CRUD operations and profile management"
        },
        {
            "name": "roles",
            "description": "Role management operations including role creation and assignment"
        },
        {
            "name": "permissions",
            "description": "Permission management and authorization checking operations"
        },
        {
            "name": "mfa",
            "description": "Multi-factor authentication setup and verification operations"
        },
        {
            "name": "oauth",
            "description": "OAuth2 social login integration operations"
        }
    ]
    
    app.openapi_schema = openapi_schema
    return app.openapi_schema