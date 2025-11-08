import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import bcrypt from 'bcryptjs'
import { z } from 'zod'

const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  username: z.string().min(3).optional()
})

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { email, password, firstName, lastName, username } = registerSchema.parse(body)

    // Check if user already exists
    const existingUser = await db.user.findUnique({
      where: { email }
    })

    if (existingUser) {
      return NextResponse.json(
        { error: 'User already exists' },
        { status: 409 }
      )
    }

    // Check if username is already taken (if provided)
    if (username) {
      const existingUsername = await db.user.findUnique({
        where: { username }
      })

      if (existingUsername) {
        return NextResponse.json(
          { error: 'Username already taken' },
          { status: 409 }
        )
      }
    }

    // Hash password
    const passwordHash = await bcrypt.hash(password, 10)

    // Create user
    const user = await db.user.create({
      data: {
        email,
        firstName,
        lastName,
        username,
        isActive: true,
        isVerified: false
      }
    })

    // Create password authentication method
    await db.authMethod.create({
      data: {
        userId: user.id,
        methodType: 'password',
        identifier: email,
        credentials: passwordHash,
        isActive: true
      }
    })

    // Assign default role (User role)
    const userRole = await db.role.findUnique({
      where: { name: 'User' }
    })

    if (userRole) {
      await db.userRole.create({
        data: {
          userId: user.id,
          roleId: userRole.id
        }
      })
    }

    // Log registration event
    await db.auditLog.create({
      data: {
        userId: user.id,
        action: 'user_registered',
        resourceType: 'user',
        resourceId: user.id,
        details: JSON.stringify({ 
          email, 
          firstName, 
          lastName, 
          username,
          registrationMethod: 'password'
        }),
        ipAddress: '127.0.0.1', // TODO: Get real IP
        userAgent: 'Next.js App' // TODO: Get real user agent
      }
    })

    return NextResponse.json({
      message: 'User registered successfully',
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        username: user.username,
        isActive: user.isActive,
        isVerified: user.isVerified
      }
    })

  } catch (error) {
    console.error('Registration error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}