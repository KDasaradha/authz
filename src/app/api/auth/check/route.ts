import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import jwt from 'jsonwebtoken'
import { z } from 'zod'

const checkAuthSchema = z.object({
  resource: z.string(),
  action: z.string(),
  resourceId: z.string().optional()
})

export async function POST(request: NextRequest) {
  try {
    // Get token from Authorization header
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json(
        { error: 'No token provided' },
        { status: 401 }
      )
    }

    const token = authHeader.substring(7)

    // Verify JWT token
    const decoded = jwt.verify(token, process.env.JWT_SECRET!) as any
    
    // Get request body
    const body = await request.json()
    const { resource, action, resourceId } = checkAuthSchema.parse(body)

    // Get user with roles and permissions
    const user = await db.user.findUnique({
      where: { id: decoded.userId },
      include: {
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
        }
      }
    })

    if (!user) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      )
    }

    // Extract all permissions from user's roles
    const permissions = user.userRoles.flatMap((userRole: any) =>
      userRole.role.rolePermissions.map((rp: any) => rp.permission)
    )

    // Check if user has the required permission
    const hasPermission = permissions.some((permission: any) => 
      permission.resource === resource && permission.action === action
    )

    // Additional check for resource-based authorization
    let hasResourceAccess = true
    if (resourceId) {
      hasResourceAccess = await checkResourceAccess(user.id, resource, resourceId)
    }

    const isAuthorized = hasPermission && hasResourceAccess

    // Log authorization check
    await db.auditLog.create({
      data: {
        userId: user.id,
        action: 'authorization_check',
        resourceType: resource,
        resourceId: resourceId,
        details: JSON.stringify({ 
          action, 
          authorized: isAuthorized,
          hasPermission,
          hasResourceAccess
        }),
        ipAddress: '127.0.0.1', // TODO: Get real IP
        userAgent: 'Next.js App' // TODO: Get real user agent
      }
    })

    return NextResponse.json({
      authorized: isAuthorized,
      user: {
        id: user.id,
        email: user.email,
        roles: user.userRoles.map((ur: any) => ur.role.name)
      },
      resource,
      action,
      resourceId,
      hasPermission,
      hasResourceAccess
    })

  } catch (error) {
    console.error('Authorization check error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

async function checkResourceAccess(userId: string, resource: string, resourceId: string) {
  // This is a simplified resource-based access check
  // In a real implementation, you would check ownership, ACLs, etc.
  
  switch (resource) {
    case 'user':
      // Users can access their own resources
      return userId === resourceId
    
    case 'post':
      // Check if user owns the post
      const post = await db.post.findUnique({
        where: { id: resourceId }
      })
      return post?.authorId === userId
    
    default:
      // Default to allowing access if no specific rules
      return true
  }
}