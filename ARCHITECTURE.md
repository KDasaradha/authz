# Application Architecture

## System Overview

This is a comprehensive Authentication & Authorization Web Application demonstrating all major authentication and authorization methods using Next.js, Tailwind CSS, Python, and FastAPI.

## Architecture Components

### Frontend (Next.js 15)
```
src/
├── app/
│   ├── api/                    # Next.js API routes
│   ├── auth/                   # Authentication pages
│   ├── dashboard/              # User dashboard
│   ├── admin/                  # Admin panel
│   └── layout.tsx              # Root layout
├── components/
│   ├── auth/                   # Authentication components
│   ├── ui/                     # UI components (shadcn/ui)
│   └── layout/                 # Layout components
├── lib/
│   ├── auth.ts                 # Authentication utilities
│   ├── db.ts                   # Database client
│   └── utils.ts                # Utility functions
└── types/
    └── auth.ts                 # TypeScript types
```

### Backend (FastAPI)
```
backend/
├── app/
│   ├── api/
│   │   ├── auth/               # Authentication endpoints
│   │   ├── users/              # User management
│   │   ├── roles/              # Role management
│   │   └── permissions/        # Permission management
│   ├── core/
│   │   ├── auth.py             # Authentication logic
│   │   ├── security.py         # Security utilities
│   │   └── permissions.py      # Authorization logic
│   ├── models/
│   │   ├── user.py             # User models
│   │   ├── role.py             # Role models
│   │   └── permission.py       # Permission models
│   └── schemas/
│       ├── auth.py             # Auth schemas
│       └── user.py             # User schemas
├── requirements.txt
└── main.py                     # FastAPI application
```

## Database Schema

### Users Table
```sql
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) UNIQUE NOT NULL,
    username VARCHAR(100) UNIQUE,
    password_hash VARCHAR(255),
    first_name VARCHAR(100),
    last_name VARCHAR(100),
    avatar_url TEXT,
    is_active BOOLEAN DEFAULT true,
    is_verified BOOLEAN DEFAULT false,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);
```

### Authentication Methods Table
```sql
CREATE TABLE auth_methods (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    method_type VARCHAR(50) NOT NULL, -- 'password', 'oauth', 'mfa', 'certificate', etc.
    provider VARCHAR(100), -- 'google', 'github', 'saml', etc.
    identifier VARCHAR(255), -- email, phone, certificate_id, etc.
    credentials JSONB, -- encrypted credentials
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT NOW()
);
```

### Roles Table
```sql
CREATE TABLE roles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) UNIQUE NOT NULL,
    description TEXT,
    is_system_role BOOLEAN DEFAULT false,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);
```

### Permissions Table
```sql
CREATE TABLE permissions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) UNIQUE NOT NULL,
    resource VARCHAR(100) NOT NULL, -- 'user', 'role', 'permission', etc.
    action VARCHAR(50) NOT NULL, -- 'create', 'read', 'update', 'delete'
    description TEXT,
    created_at TIMESTAMP DEFAULT NOW()
);
```

### User Roles Table
```sql
CREATE TABLE user_roles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    role_id UUID REFERENCES roles(id) ON DELETE CASCADE,
    assigned_by UUID REFERENCES users(id),
    assigned_at TIMESTAMP DEFAULT NOW(),
    expires_at TIMESTAMP,
    UNIQUE(user_id, role_id)
);
```

### Role Permissions Table
```sql
CREATE TABLE role_permissions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    role_id UUID REFERENCES roles(id) ON DELETE CASCADE,
    permission_id UUID REFERENCES permissions(id) ON DELETE CASCADE,
    created_at TIMESTAMP DEFAULT NOW(),
    UNIQUE(role_id, permission_id)
);
```

### Sessions Table
```sql
CREATE TABLE sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    token_hash VARCHAR(255) NOT NULL,
    refresh_token_hash VARCHAR(255),
    expires_at TIMESTAMP NOT NULL,
    created_at TIMESTAMP DEFAULT NOW(),
    last_accessed TIMESTAMP DEFAULT NOW(),
    ip_address INET,
    user_agent TEXT
);
```

### MFA Settings Table
```sql
CREATE TABLE mfa_settings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    method VARCHAR(50) NOT NULL, -- 'totp', 'sms', 'email', 'push'
    secret VARCHAR(255), -- TOTP secret
    phone VARCHAR(20), -- for SMS
    email VARCHAR(255), -- for email
    is_enabled BOOLEAN DEFAULT false,
    backup_codes TEXT[], -- backup codes array
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);
```

### Audit Logs Table
```sql
CREATE TABLE audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id),
    action VARCHAR(100) NOT NULL,
    resource_type VARCHAR(100),
    resource_id UUID,
    ip_address INET,
    user_agent TEXT,
    details JSONB,
    created_at TIMESTAMP DEFAULT NOW()
);
```

### Access Policies Table
```sql
CREATE TABLE access_policies (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) UNIQUE NOT NULL,
    description TEXT,
    policy_type VARCHAR(50) NOT NULL, -- 'ABAC', 'PBAC', 'RBAC'
    rules JSONB NOT NULL, -- policy rules
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);
```

## Authentication Flow

### 1. Password Authentication
```
User → Login Form → Next.js API → Validate Password → JWT Token → Dashboard
```

### 2. MFA Authentication
```
User → Login → Password Check → MFA Challenge → Verify Code → JWT Token
```

### 3. OAuth2 Authentication
```
User → Social Login → OAuth Provider → Callback → User Creation/Update → JWT Token
```

### 4. SAML Authentication
```
User → SAML Login → Identity Provider → SAML Response → User Creation → JWT Token
```

## Authorization Flow

### 1. Role-Based Access Control (RBAC)
```
User Request → Extract JWT → Get User Roles → Check Permissions → Allow/Deny
```

### 2. Attribute-Based Access Control (ABAC)
```
User Request → Extract Attributes → Evaluate Policy Rules → Allow/Deny
```

### 3. Policy-Based Access Control (PBAC)
```
User Request → Load Policies → Evaluate Rules → Allow/Deny
```

## Security Features

### 1. Password Security
- bcrypt hashing with salt rounds
- Password strength validation
- Password history tracking
- Account lockout after failed attempts

### 2. Token Security
- JWT with short expiration
- Refresh tokens with rotation
- Token blacklisting on logout
- Secure token storage

### 3. Session Security
- Secure session management
- Session timeout
- Concurrent session limits
- IP-based session validation

### 4. MFA Security
- TOTP with backup codes
- SMS verification
- Email verification
- Push notifications

### 5. Audit Security
- Comprehensive logging
- Failed login tracking
- Permission change logging
- Security event monitoring

## API Design

### Authentication Endpoints
```
POST /api/auth/login          # User login
POST /api/auth/register       # User registration
POST /api/auth/logout         # User logout
POST /api/auth/refresh        # Refresh token
POST /api/auth/mfa/setup      # Setup MFA
POST /api/auth/mfa/verify     # Verify MFA
```

### Authorization Endpoints
```
GET  /api/auth/permissions    # Get user permissions
POST /api/auth/check          # Check authorization
GET  /api/auth/policies       # Get access policies
```

### User Management Endpoints
```
GET    /api/users             # List users
POST   /api/users             # Create user
GET    /api/users/:id         # Get user
PUT    /api/users/:id         # Update user
DELETE /api/users/:id         # Delete user
```

### Role Management Endpoints
```
GET    /api/roles             # List roles
POST   /api/roles             # Create role
GET    /api/roles/:id         # Get role
PUT    /api/roles/:id         # Update role
DELETE /api/roles/:id         # Delete role
```

## Frontend Components

### Authentication Components
- LoginForm
- RegisterForm
- MFASetup
- MFALogin
- SocialLoginButtons
- PasswordResetForm

### Authorization Components
- PermissionChecker
- RoleManager
- PolicyManager
- AccessControl

### UI Components
- Dashboard
- UserProfile
- AdminPanel
- AuditLogViewer
- SecuritySettings

## Integration Points

### Next.js ↔ FastAPI
- REST API communication
- Shared database models
- Consistent error handling
- Unified authentication flow

### Frontend ↔ Backend
- JWT token management
- Real-time updates
- Error handling
- Loading states

### Database Integration
- Prisma (Next.js)
- SQLAlchemy (FastAPI)
- Shared schema
- Data consistency

## Deployment Architecture

### Development
- Next.js dev server (localhost:3000)
- FastAPI dev server (localhost:8000)
- PostgreSQL (localhost:5432)
- Redis (localhost:6379)

### Production
- Next.js on Vercel/Netlify
- FastAPI on AWS/GCP
- PostgreSQL on RDS/Cloud SQL
- Redis on ElastiCache/Memorystore

## Monitoring & Logging

### Application Monitoring
- Performance metrics
- Error tracking
- User analytics
- Security events

### Security Monitoring
- Failed login attempts
- Suspicious activities
- Permission changes
- Data access logs

This architecture provides a comprehensive foundation for implementing all authentication and authorization types while maintaining security, scalability, and maintainability.