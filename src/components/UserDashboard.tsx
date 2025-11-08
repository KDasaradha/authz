'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { QRCode, Mail, Smartphone, Shield, CheckCircle, AlertCircle, Plus, Settings } from 'lucide-react'

interface MfaMethod {
  method: string
  is_enabled: boolean
  phone?: string
  email?: string
  has_backup_codes?: boolean
}

interface UserProfile {
  id: string
  email: string
  username?: string
  firstName?: string
  lastName?: string
  avatarUrl?: string
  isActive: boolean
  isVerified: boolean
  createdAt: string
  roles: string[]
  permissions: string[]
}

export default function UserDashboard() {
  const [user, setUser] = useState<UserProfile | null>(null)
  const [mfaStatus, setMfaStatus] = useState<Record<string, MfaMethod>>({})
  const [loading, setLoading] = useState(true)
  const [showMfaSetup, setShowMfaSetup] = useState<string | null>(null)
  const [qrCode, setQrCode] = useState<string | null>(null)
  const [backupCodes, setBackupCodes] = useState<string[]>([])

  useEffect(() => {
    // Simulate API calls
    setTimeout(() => {
      setUser({
        id: '1',
        email: 'user@example.com',
        username: 'user',
        firstName: 'Regular',
        lastName: 'User',
        isActive: true,
        isVerified: true,
        createdAt: '2024-01-01T00:00:00Z',
        roles: ['User'],
        permissions: ['profile:read', 'profile:update']
      })

      setMfaStatus({
        totp: { method: 'totp', is_enabled: false, has_backup_codes: false },
        sms: { method: 'sms', is_enabled: false, phone: '' },
        email: { method: 'email', is_enabled: false, email: '' }
      })

      setLoading(false)
    }, 1000)
  }, [])

  const handleMfaSetup = (method: string) => {
    setShowMfaSetup(method)
    
    // Simulate MFA setup
    if (method === 'totp') {
      // Generate mock QR code
      setQrCode('data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==')
      setBackupCodes(['12345678', '87654321', '11111111', '22222222', '33333333'])
    }
  }

  const handleMfaVerify = (method: string, code: string) => {
    // Simulate verification
    setMfaStatus(prev => ({
      ...prev,
      [method]: { ...prev[method], is_enabled: true }
    }))
    setShowMfaSetup(null)
    setQrCode(null)
    setBackupCodes([])
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading dashboard...</p>
        </div>
      </div>
    )
  }

  if (!user) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
          <p className="text-gray-600">Unable to load user profile</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-4xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">User Dashboard</h1>
          <p className="text-gray-600">Manage your profile and security settings</p>
        </div>

        <Tabs defaultValue="profile" className="space-y-6">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="profile">Profile</TabsTrigger>
            <TabsTrigger value="security">Security</TabsTrigger>
            <TabsTrigger value="permissions">Permissions</TabsTrigger>
          </TabsList>

          <TabsContent value="profile" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Profile Information</CardTitle>
                <CardDescription>Manage your personal information</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="firstName">First Name</Label>
                    <Input id="firstName" defaultValue={user.firstName} />
                  </div>
                  <div>
                    <Label htmlFor="lastName">Last Name</Label>
                    <Input id="lastName" defaultValue={user.lastName} />
                  </div>
                </div>
                <div>
                  <Label htmlFor="email">Email</Label>
                  <Input id="email" type="email" defaultValue={user.email} />
                </div>
                <div>
                  <Label htmlFor="username">Username</Label>
                  <Input id="username" defaultValue={user.username} />
                </div>
                <div className="flex justify-end">
                  <Button>Save Changes</Button>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Account Status</CardTitle>
                <CardDescription>Your current account status</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span>Account Status</span>
                    <Badge variant={user.isActive ? "default" : "secondary"}>
                      {user.isActive ? "Active" : "Inactive"}
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Email Verification</span>
                    <Badge variant={user.isVerified ? "default" : "secondary"}>
                      {user.isVerified ? "Verified" : "Not Verified"}
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Member Since</span>
                    <span className="text-sm text-gray-500">
                      {new Date(user.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="security" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Multi-Factor Authentication</CardTitle>
                <CardDescription>Add an extra layer of security to your account</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-6">
                  {/* TOTP */}
                  <div className="flex items-center justify-between p-4 border rounded-lg">
                    <div className="flex items-center gap-3">
                      <QRCode className="h-8 w-8 text-blue-600" />
                      <div>
                        <h4 className="font-medium">Authenticator App</h4>
                        <p className="text-sm text-gray-500">Use TOTP app like Google Authenticator</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {mfaStatus.totp?.is_enabled ? (
                        <Badge variant="default" className="flex items-center gap-1">
                          <CheckCircle className="h-3 w-3" />
                          Enabled
                        </Badge>
                      ) : (
                        <Button 
                          variant="outline" 
                          onClick={() => handleMfaSetup('totp')}
                        >
                          Setup
                        </Button>
                      )}
                    </div>
                  </div>

                  {/* SMS */}
                  <div className="flex items-center justify-between p-4 border rounded-lg">
                    <div className="flex items-center gap-3">
                      <Smartphone className="h-8 w-8 text-green-600" />
                      <div>
                        <h4 className="font-medium">SMS Verification</h4>
                        <p className="text-sm text-gray-500">
                          {mfaStatus.sms?.phone || `Receive codes via SMS`}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {mfaStatus.sms?.is_enabled ? (
                        <Badge variant="default" className="flex items-center gap-1">
                          <CheckCircle className="h-3 w-3" />
                          Enabled
                        </Badge>
                      ) : (
                        <Button 
                          variant="outline" 
                          onClick={() => handleMfaSetup('sms')}
                        >
                          Setup
                        </Button>
                      )}
                    </div>
                  </div>

                  {/* Email */}
                  <div className="flex items-center justify-between p-4 border rounded-lg">
                    <div className="flex items-center gap-3">
                      <Mail className="h-8 w-8 text-purple-600" />
                      <div>
                        <h4 className="font-medium">Email Verification</h4>
                        <p className="text-sm text-gray-500">
                          {mfaStatus.email?.email || `Receive codes via email`}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {mfaStatus.email?.is_enabled ? (
                        <Badge variant="default" className="flex items-center gap-1">
                          <CheckCircle className="h-3 w-3" />
                          Enabled
                        </Badge>
                      ) : (
                        <Button 
                          variant="outline" 
                          onClick={() => handleMfaSetup('email')}
                        >
                          Setup
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Password</CardTitle>
                <CardDescription>Change your password</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="currentPassword">Current Password</Label>
                  <Input id="currentPassword" type="password" />
                </div>
                <div>
                  <Label htmlFor="newPassword">New Password</Label>
                  <Input id="newPassword" type="password" />
                </div>
                <div>
                  <Label htmlFor="confirmPassword">Confirm New Password</Label>
                  <Input id="confirmPassword" type="password" />
                </div>
                <div className="flex justify-end">
                  <Button>Change Password</Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="permissions" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Your Roles</CardTitle>
                <CardDescription>Roles assigned to your account</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {user.roles.map((role) => (
                    <div key={role} className="flex items-center gap-3 p-3 border rounded-lg">
                      <Shield className="h-5 w-5 text-blue-600" />
                      <div>
                        <h4 className="font-medium">{role}</h4>
                        <p className="text-sm text-gray-500">
                          {role === 'Admin' && 'Full system access'}
                          {role === 'Manager' && 'Limited administrative access'}
                          {role === 'User' && 'Basic user access'}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Your Permissions</CardTitle>
                <CardDescription>Permissions granted through your roles</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {user.permissions.map((permission) => (
                    <div key={permission} className="flex items-center gap-2 p-2 border rounded">
                      <CheckCircle className="h-4 w-4 text-green-500" />
                      <span className="text-sm">{permission}</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* MFA Setup Dialog */}
        <Dialog open={!!showMfaSetup} onOpenChange={() => setShowMfaSetup(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>
                Setup {showMfaSetup === 'totp' ? 'Authenticator App' : 
                       showMfaSetup === 'sms' ? 'SMS Verification' : 'Email Verification'}
              </DialogTitle>
              <DialogDescription>
                {showMfaSetup === 'totp' && 'Scan the QR code with your authenticator app'}
                {showMfaSetup === 'sms' && 'Enter your phone number to receive SMS codes'}
                {showMfaSetup === 'email' && 'Enter your email address to receive verification codes'}
              </DialogDescription>
            </DialogHeader>
            
            <div className="space-y-4">
              {showMfaSetup === 'totp' && qrCode && (
                <div className="text-center">
                  <img src={qrCode} alt="QR Code" className="mx-auto mb-4" />
                  <p className="text-sm text-gray-500 mb-4">
                    Scan this code with your authenticator app
                  </p>
                  {backupCodes.length > 0 && (
                    <div>
                      <p className="text-sm font-medium mb-2">Backup Codes:</p>
                      <div className="grid grid-cols-2 gap-2 text-xs">
                        {backupCodes.map((code, index) => (
                          <div key={index} className="bg-gray-100 p-2 rounded text-center">
                            {code}
                          </div>
                        ))}
                      </div>
                      <p className="text-xs text-gray-500 mt-2">
                        Save these codes in a safe place
                      </p>
                    </div>
                  )}
                </div>
              )}
              
              {showMfaSetup === 'sms' && (
                <div>
                  <Label htmlFor="phone">Phone Number</Label>
                  <Input id="phone" type="tel" placeholder="+1234567890" />
                </div>
              )}
              
              {showMfaSetup === 'email' && (
                <div>
                  <Label htmlFor="mfaEmail">Email Address</Label>
                  <Input id="mfaEmail" type="email" defaultValue={user.email} />
                </div>
              )}
              
              <div>
                <Label htmlFor="verificationCode">Verification Code</Label>
                <Input id="verificationCode" placeholder="Enter code" />
              </div>
              
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setShowMfaSetup(null)}>
                  Cancel
                </Button>
                <Button onClick={() => {
                  const code = (document.getElementById('verificationCode') as HTMLInputElement)?.value || ''
                  handleMfaVerify(showMfaSetup!, code)
                }}>
                  Verify & Enable
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  )
}