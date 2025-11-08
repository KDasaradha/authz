import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { z } from 'zod'

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  authMethod: z.enum(['password', 'mfa', 'oauth2']).default('password')
})

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { email, password, authMethod } = loginSchema.parse(body)

    // Find user by email
    const user = await db.user.findUnique({
      where: { email },
      include: {
        authMethods: true,
        userRoles: {
          include: {
            role: {
              include: {
                rolePermissions: {
                  include: {
                    permission: true
                  }
                }
              }
            }
          }
        },
        mfaSettings: true
      }
    })

    if (!user) {
      return NextResponse.json(
        { error: 'Invalid credentials' },
        { status: 401 }
      )
    }

    // Check if user is active
    if (!user.isActive) {
      return NextResponse.json(
        { error: 'Account is disabled' },
        { status: 401 }
      )
    }

    // Handle different authentication methods
    switch (authMethod) {
      case 'password':
        return await handlePasswordAuth(user, password)
      
      case 'mfa':
        return await handleMFAAuth(user, password)
      
      case 'oauth2':
        return await handleOAuth2Auth(user)
      
      default:
        return NextResponse.json(
          { error: 'Unsupported authentication method' },
          { status: 400 }
        )
    }

  } catch (error) {
    console.error('Login error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

async function handlePasswordAuth(user: any, password: string) {
  // Find password auth method
  const passwordAuth = user.authMethods.find(
    (auth: any) => auth.methodType === 'password'
  )

  if (!passwordAuth) {
    return NextResponse.json(
      { error: 'Password authentication not enabled for this user' },
      { status: 401 }
    )
  }

  // Verify password
  const isValidPassword = await bcrypt.compare(password, passwordAuth.credentials || '')
  
  if (!isValidPassword) {
    return NextResponse.json(
      { error: 'Invalid credentials' },
      { status: 401 }
    )
  }

  // Check if MFA is enabled
  const mfaEnabled = user.mfaSettings.some((mfa: any) => mfa.isEnabled)
  
  if (mfaEnabled) {
    return NextResponse.json({
      requiresMFA: true,
      message: 'Please complete MFA verification'
    })
  }

  // Generate JWT token
  const token = generateJWT(user)
  
  // Create session
  await createSession(user.id, token)

  // Log successful login
  await logAuthEvent(user.id, 'login_success', 'password')

  return NextResponse.json({
    message: 'Login successful',
    token,
    user: {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      roles: user.userRoles.map((ur: any) => ur.role.name)
    }
  })
}

async function handleMFAAuth(user: any, password: string) {
  // First verify password
  const passwordAuth = user.authMethods.find(
    (auth: any) => auth.methodType === 'password'
  )

  if (!passwordAuth) {
    return NextResponse.json(
      { error: 'Password authentication not enabled for this user' },
      { status: 401 }
    )
  }

  const isValidPassword = await bcrypt.compare(password, passwordAuth.credentials || '')
  
  if (!isValidPassword) {
    return NextResponse.json(
      { error: 'Invalid credentials' },
      { status: 401 }
    )
  }

  // Check MFA settings
  const mfaSettings = user.mfaSettings.find((mfa: any) => mfa.isEnabled)
  
  if (!mfaSettings) {
    return NextResponse.json(
      { error: 'MFA not enabled for this user' },
      { status: 401 }
    )
  }

  // Generate MFA challenge
  const challenge = generateMFAChallenge(mfaSettings)

  return NextResponse.json({
    requiresMFA: true,
    challenge,
    message: 'Please complete MFA verification'
  })
}

async function handleOAuth2Auth(user: any) {
  // For OAuth2, we assume the user is already authenticated by the OAuth provider
  const token = generateJWT(user)
  
  // Create session
  await createSession(user.id, token)

  // Log successful login
  await logAuthEvent(user.id, 'login_success', 'oauth2')

  return NextResponse.json({
    message: 'OAuth2 login successful',
    token,
    user: {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      roles: user.userRoles.map((ur: any) => ur.role.name)
    }
  })
}

function generateJWT(user: any) {
  const payload = {
    userId: user.id,
    email: user.email,
    roles: user.userRoles.map((ur: any) => ur.role.name)
  }

  return jwt.sign(payload, process.env.JWT_SECRET!, {
    expiresIn: '1h'
  })
}

async function createSession(userId: string, token: string) {
  const tokenHash = bcrypt.hashSync(token, 10)
  const expiresAt = new Date(Date.now() + 60 * 60 * 1000) // 1 hour

  await db.session.create({
    data: {
      userId,
      tokenHash,
      expiresAt,
      ipAddress: '127.0.0.1', // TODO: Get real IP
      userAgent: 'Next.js App' // TODO: Get real user agent
    }
  })
}

async function logAuthEvent(userId: string, action: string, method: string) {
  await db.auditLog.create({
    data: {
      userId,
      action,
      resourceType: 'authentication',
      details: JSON.stringify({ method }),
      ipAddress: '127.0.0.1', // TODO: Get real IP
      userAgent: 'Next.js App' // TODO: Get real user agent
    }
  })
}

function generateMFAChallenge(mfaSettings: any) {
  // This is a simplified MFA challenge generation
  // In a real implementation, you would generate TOTP codes, send SMS, etc.
  return {
    method: mfaSettings.method,
    challengeId: Math.random().toString(36).substring(7),
    expiresAt: new Date(Date.now() + 5 * 60 * 1000) // 5 minutes
  }
}