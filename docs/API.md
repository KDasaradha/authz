# API Documentation

## Overview

The Authentication & Authorization API provides a comprehensive solution for implementing various authentication and authorization methods in modern applications.

## Base URL

```
http://localhost:8000
```

## Authentication

The API uses JWT (JSON Web Token) authentication. Include the token in the Authorization header:

```
Authorization: Bearer <your-jwt-token>
```

## API Endpoints

### Authentication

#### Login
```http
POST /api/auth/login
```

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "password123",
  "auth_method": "password"
}
```

**Response:**
```json
{
  "message": "Login successful",
  "token": "eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9...",
  "user": {
    "id": "user_id",
    "email": "user@example.com",
    "first_name": "John",
    "last_name": "Doe"
  }
}
```

#### Register
```http
POST /api/auth/register
```

**Request Body:**
```json
{
  "email": "newuser@example.com",
  "password": "password123",
  "first_name": "John",
  "last_name": "Doe",
  "username": "johndoe"
}
```

#### Logout
```http
POST /api/auth/logout
```

#### Get Current User
```http
GET /api/auth/me
```

### Multi-Factor Authentication

#### Setup MFA
```http
POST /api/auth/mfa/setup
```

**Request Body:**
```json
{
  "method": "totp",
  "phone": "+1234567890",
  "email": "user@example.com"
}
```

**Response (TOTP):**
```json
{
  "message": "TOTP setup initiated",
  "qr_code": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAA...",
  "backup_codes": ["12345678", "87654321", "..."],
  "is_enabled": false
}
```

#### Verify MFA
```http
POST /api/auth/mfa/verify
```

**Request Body:**
```json
{
  "method": "totp",
  "code": "123456"
}
```

#### Get MFA Status
```http
GET /api/auth/mfa/status
```

#### Disable MFA
```http
POST /api/auth/mfa/disable?method=totp
```

### OAuth2 Social Login

#### OAuth Login
```http
GET /api/auth/oauth/{provider}
```

**Providers:** `google`, `github`

#### OAuth Callback
```http
GET /api/auth/oauth/{provider}/callback
```

### User Management

#### Get Users
```http
GET /api/users?skip=0&limit=100
```

#### Get User
```http
GET /api/users/{user_id}
```

#### Update User
```http
PUT /api/users/{user_id}
```

**Request Body:**
```json
{
  "first_name": "John",
  "last_name": "Doe",
  "is_active": true
}
```

#### Delete User
```http
DELETE /api/users/{user_id}
```

### Role Management

#### Get Roles
```http
GET /api/roles?skip=0&limit=100
```

#### Create Role
```http
POST /api/roles
```

**Request Body:**
```json
{
  "name": "Manager",
  "description": "Limited administrative access"
}
```

#### Get Role
```http
GET /api/roles/{role_id}
```

### Permission Management

#### Get User Permissions
```http
GET /api/permissions/permissions
```

**Response:**
```json
{
  "user": {
    "id": "user_id",
    "email": "user@example.com",
    "first_name": "John",
    "last_name": "Doe"
  },
  "roles": [
    {
      "id": "role_id",
      "name": "User",
      "description": "Basic user access"
    }
  ],
  "permissions": [
    {
      "id": "permission_id",
      "name": "profile:read",
      "resource": "profile",
      "action": "read",
      "description": "View own profile"
    }
  ]
}
```

#### Check Authorization
```http
POST /api/permissions/check
```

**Request Body:**
```json
{
  "resource": "user",
  "action": "read",
  "resource_id": "user_123"
}
```

**Response:**
```json
{
  "authorized": true,
  "user": {
    "id": "user_id",
    "email": "user@example.com",
    "roles": ["User"]
  },
  "resource": "user",
  "action": "read",
  "resource_id": "user_123",
  "has_permission": true,
  "has_resource_access": true
}
```

## Error Handling

The API returns standard HTTP status codes and error messages:

### 401 Unauthorized
```json
{
  "detail": "Could not validate credentials"
}
```

### 403 Forbidden
```json
{
  "detail": "Insufficient permissions"
}
```

### 404 Not Found
```json
{
  "detail": "User not found"
}
```

### 422 Unprocessable Entity
```json
{
  "detail": [
    {
      "loc": ["body", "email"],
      "msg": "field required",
      "type": "value_error.missing"
    }
  ]
}
```

### 500 Internal Server Error
```json
{
  "detail": "Internal server error"
}
```

## Rate Limiting

API endpoints are rate-limited to prevent abuse:
- Authentication endpoints: 5 requests per minute
- User management: 100 requests per minute
- Other endpoints: 1000 requests per minute

## Security

### JWT Tokens
- Expiration: 1 hour
- Algorithm: HS256
- Includes user ID, email, and roles

### Password Security
- Hashed using bcrypt
- Minimum 8 characters required
- Password strength validation

### Session Management
- Secure session creation
- Automatic expiration
- Session invalidation on logout

### Audit Logging
All authentication and authorization events are logged:
- Login attempts (success/failure)
- Permission changes
- Role assignments
- MFA setup/changes

## SDK Examples

### JavaScript/TypeScript
```typescript
const API_BASE_URL = 'http://localhost:8000';

class AuthAPI {
  private token: string | null = null;

  async login(email: string, password: string) {
    const response = await fetch(`${API_BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email, password, auth_method: 'password' }),
    });
    
    const data = await response.json();
    this.token = data.token;
    return data;
  }

  async getPermissions() {
    const response = await fetch(`${API_BASE_URL}/api/permissions/permissions`, {
      headers: {
        'Authorization': `Bearer ${this.token}`,
      },
    });
    
    return response.json();
  }

  async checkAuth(resource: string, action: string, resourceId?: string) {
    const response = await fetch(`${API_BASE_URL}/api/permissions/check`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.token}`,
      },
      body: JSON.stringify({ resource, action, resource_id: resourceId }),
    });
    
    return response.json();
  }
}
```

### Python
```python
import requests

class AuthAPI:
    def __init__(self, base_url='http://localhost:8000'):
        self.base_url = base_url
        self.token = None
    
    def login(self, email: str, password: str):
        response = requests.post(
            f'{self.base_url}/api/auth/login',
            json={'email': email, 'password': password, 'auth_method': 'password'}
        )
        data = response.json()
        self.token = data.get('token')
        return data
    
    def get_permissions(self):
        headers = {'Authorization': f'Bearer {self.token}'}
        response = requests.get(
            f'{self.base_url}/api/permissions/permissions',
            headers=headers
        )
        return response.json()
    
    def check_auth(self, resource: str, action: str, resource_id: str = None):
        headers = {
            'Authorization': f'Bearer {self.token}',
            'Content-Type': 'application/json'
        }
        data = {'resource': resource, 'action': action}
        if resource_id:
            data['resource_id'] = resource_id
        
        response = requests.post(
            f'{self.base_url}/api/permissions/check',
            headers=headers,
            json=data
        )
        return response.json()
```

## Testing

The API includes a comprehensive test suite. Run tests with:

```bash
# Backend tests
cd backend
pytest

# Frontend tests
npm test
```

## Support

For API support and questions:
- Documentation: `/docs` (Swagger UI)
- Alternative docs: `/redoc` (ReDoc)
- OpenAPI schema: `/openapi.json`
- Health check: `/health`