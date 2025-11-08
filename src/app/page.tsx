'use client'

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Badge } from '@/components/ui/badge'
import { 
  Shield, Key, Users, Lock, Mail, Smartphone, Globe, 
  CheckCircle, ArrowRight, Sparkles, Zap, ShieldCheck, 
  Fingerprint, FileText, Database, Cloud, UserCheck, 
  Loader2, AlertCircle, Eye, EyeOff, RefreshCw,
  Settings, LogOut, UserPlus, UsersRound, KeyRound,
  MailCheck, IdCard, Wifi
} from 'lucide-react'

export default function Home() {
  const [isLoading, setIsLoading] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [selectedAuthMethod, setSelectedAuthMethod] = useState('')
  const [loginStatus, setLoginStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle')
  const [activeTab, setActiveTab] = useState('auth')
  const [theme, setTheme] = useState<'dark' | 'light'>('dark')

  const authMethods = [
    { 
      name: 'Password', 
      icon: KeyRound, 
      description: 'Traditional email/password authentication',
      color: 'from-blue-500 to-blue-600',
      bgColor: 'bg-blue-50',
      iconColor: 'text-blue-600',
      features: ['Secure', 'Universal', 'Easy to implement'],
      status: 'active'
    },
    { 
      name: 'MFA', 
      icon: ShieldCheck, 
      description: 'Multi-factor authentication with TOTP/SMS',
      color: 'from-purple-500 to-purple-600',
      bgColor: 'bg-purple-50',
      iconColor: 'text-purple-600',
      features: ['TOTP', 'SMS', 'Email', 'Backup codes'],
      status: 'active'
    },
    { 
      name: 'OAuth2', 
      icon: Globe, 
      description: 'Social login with Google, GitHub, etc.',
      color: 'from-green-500 to-green-600',
      bgColor: 'bg-green-50',
      iconColor: 'text-green-600',
      features: ['Google', 'GitHub', 'Facebook', 'SSO'],
      status: 'active'
    },
    { 
      name: 'SAML', 
      icon: FileText, 
      description: 'Enterprise single sign-on',
      color: 'from-orange-500 to-orange-600',
      bgColor: 'bg-orange-50',
      iconColor: 'text-orange-600',
      features: ['Enterprise', 'SAML 2.0', 'ADFS', 'Okta'],
      status: 'coming-soon'
    },
    { 
      name: 'JWT', 
      icon: Lock, 
      description: 'Stateless token-based authentication',
      color: 'from-red-500 to-red-600',
      bgColor: 'bg-red-50',
      iconColor: 'text-red-600',
      features: ['Stateless', 'Scalable', 'API-first', 'Secure'],
      status: 'active'
    },
    { 
      name: 'Passwordless', 
      icon: MailCheck, 
      description: 'Magic links and one-time codes',
      color: 'from-indigo-500 to-indigo-600',
      bgColor: 'bg-indigo-50',
      iconColor: 'text-indigo-600',
      features: ['Magic links', 'OTP', 'Email', 'No passwords'],
      status: 'active'
    },
    { 
      name: 'Biometric', 
      icon: Fingerprint, 
      description: 'Fingerprint and face recognition',
      color: 'from-pink-500 to-pink-600',
      bgColor: 'bg-pink-50',
      iconColor: 'text-pink-600',
      features: ['Face ID', 'Fingerprint', 'WebAuthn', 'FIDO2'],
      status: 'coming-soon'
    },
    { 
      name: 'Certificate', 
      icon: IdCard, 
      description: 'X.509 certificate authentication',
      color: 'from-teal-500 to-teal-600',
      bgColor: 'bg-teal-50',
      iconColor: 'text-teal-600',
      features: ['X.509', 'Client certs', 'Mutual TLS', 'Enterprise'],
      status: 'coming-soon'
    },
    { 
      name: 'API Key', 
      icon: Wifi, 
      description: 'API key for service authentication',
      color: 'from-cyan-500 to-cyan-600',
      bgColor: 'bg-cyan-50',
      iconColor: 'text-cyan-600',
      features: ['Service-to-service', 'API keys', 'Webhooks', 'Secure'],
      status: 'active'
    }
  ]

  const authorizationTypes = [
    { 
      name: 'RBAC', 
      description: 'Role-Based Access Control',
      color: 'from-blue-500 to-blue-600',
      bgColor: 'bg-blue-50',
      icon: UserCheck,
      status: 'active'
    },
    { 
      name: 'ABAC', 
      description: 'Attribute-Based Access Control',
      color: 'from-purple-500 to-purple-600',
      bgColor: 'bg-purple-50',
      icon: Database,
      status: 'active'
    },
    { 
      name: 'PBAC', 
      description: 'Policy-Based Access Control',
      color: 'from-green-500 to-green-600',
      bgColor: 'bg-green-50',
      icon: FileText,
      status: 'active'
    },
    { 
      name: 'DAC', 
      description: 'Discretionary Access Control',
      color: 'from-orange-500 to-orange-600',
      bgColor: 'bg-orange-50',
      icon: Users,
      status: 'active'
    },
    { 
      name: 'MAC', 
      description: 'Mandatory Access Control',
      color: 'from-red-500 to-red-600',
      bgColor: 'bg-red-50',
      icon: Shield,
      status: 'coming-soon'
    },
    { 
      name: 'JWT', 
      description: 'JWT-based authorization',
      color: 'from-indigo-500 to-indigo-600',
      bgColor: 'bg-indigo-50',
      icon: Key,
      status: 'active'
    },
    { 
      name: 'OAuth2', 
      description: 'OAuth2 scopes',
      color: 'from-pink-500 to-pink-600',
      bgColor: 'bg-pink-50',
      icon: Globe,
      status: 'active'
    },
    { 
      name: 'Permission', 
      description: 'Permission-based systems',
      color: 'from-teal-500 to-teal-600',
      bgColor: 'bg-teal-50',
      icon: Lock,
      status: 'active'
    },
    { 
      name: 'Resource', 
      description: 'Resource-based authorization',
      color: 'from-cyan-500 to-cyan-600',
      bgColor: 'bg-cyan-50',
      icon: Cloud,
      status: 'active'
    }
  ]

  const roleData = [
    {
      name: 'Admin',
      description: 'Full System Access',
      color: 'from-emerald-500 to-emerald-600',
      bgColor: 'bg-emerald-50',
      borderColor: 'border-emerald-200',
      iconColor: 'text-emerald-600',
      icon: Shield,
      permissions: ['User Management', 'Role Management', 'System Settings', 'Audit Logs', 'API Access', 'Security Controls'],
      gradient: 'bg-gradient-to-br from-emerald-50 to-teal-50',
      users: 1,
      lastActive: '2 hours ago'
    },
    {
      name: 'Manager',
      description: 'Limited Administrative Access',
      color: 'from-blue-500 to-blue-600',
      bgColor: 'bg-blue-50',
      borderColor: 'border-blue-200',
      iconColor: 'text-blue-600',
      icon: Users,
      permissions: ['Team Management', 'Report Access', 'User Profiles', 'Basic Settings'],
      gradient: 'bg-gradient-to-br from-blue-50 to-indigo-50',
      users: 3,
      lastActive: '1 hour ago'
    },
    {
      name: 'User',
      description: 'Basic User Access',
      color: 'from-gray-500 to-gray-600',
      bgColor: 'bg-gray-50',
      borderColor: 'border-gray-200',
      iconColor: 'text-gray-600',
      icon: UserCheck,
      permissions: ['Profile Management', 'Basic Features', 'Personal Data'],
      gradient: 'bg-gradient-to-br from-gray-50 to-slate-50',
      users: 15,
      lastActive: '30 minutes ago'
    }
  ]

  const handleLogin = async (method: string) => {
    setSelectedAuthMethod(method)
    setLoginStatus('loading')
    
    // Simulate API call
    setTimeout(() => {
      if (email && password) {
        setLoginStatus('success')
        setTimeout(() => setLoginStatus('idle'), 2000)
      } else {
        setLoginStatus('error')
        setTimeout(() => setLoginStatus('idle'), 3000)
      }
    }, 1500)
  }

  const toggleTheme = () => {
    setTheme(theme === 'dark' ? 'light' : 'dark')
  }

  return (
    <div className={`min-h-screen transition-colors duration-300 ${
      theme === 'dark' 
        ? 'bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900' 
        : 'bg-gradient-to-br from-blue-50 via-white to-purple-50'
    }`}>
      {/* Animated Background Pattern */}
      <div className="fixed inset-0 opacity-10">
        <div className={`absolute inset-0 ${
          theme === 'dark' 
            ? 'bg-gradient-to-br from-blue-500/20 to-purple-500/20' 
            : 'bg-gradient-to-br from-blue-100/20 to-purple-100/20'
        }`}></div>
      </div>
      
      {/* Floating Elements */}
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-20 left-10 w-32 h-32 bg-blue-500/10 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute top-40 right-20 w-24 h-24 bg-purple-500/10 rounded-full blur-2xl animate-pulse delay-1000"></div>
        <div className="absolute bottom-20 left-1/4 w-40 h-40 bg-pink-500/10 rounded-full blur-3xl animate-pulse delay-2000"></div>
      </div>
      
      {/* Theme Toggle */}
      <div className="fixed top-4 right-4 z-50">
        <Button
          variant="outline"
          size="sm"
          onClick={toggleTheme}
          className={`${
            theme === 'dark' 
              ? 'bg-white/10 border-white/20 text-white hover:bg-white/20' 
              : 'bg-black/10 border-black/20 text-black hover:bg-black/20'
          }`}
        >
          {theme === 'dark' ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
        </Button>
      </div>
      
      <div className="relative z-10">
        {/* Header */}
        <div className="text-center py-12 px-4">
          <div className="flex items-center justify-center mb-6">
            <div className="relative">
              <div className={`absolute inset-0 ${
                theme === 'dark' 
                  ? 'bg-gradient-to-r from-blue-500 to-purple-600' 
                  : 'bg-gradient-to-r from-blue-600 to-purple-700'
              } rounded-full blur-xl opacity-50 animate-pulse`}></div>
              <Shield className={`relative h-16 w-16 ${
                theme === 'dark' ? 'text-white' : 'text-gray-800'
              }`} />
            </div>
          </div>
          
          <h1 className={`text-5xl md:text-7xl font-bold mb-4 bg-gradient-to-r ${
            theme === 'dark' 
              ? 'from-blue-400 via-purple-400 to-pink-400 bg-clip-text text-transparent' 
              : 'from-blue-600 via-purple-600 to-pink-600 bg-clip-text text-transparent'
          }`}>
            Auth & AuthZ
          </h1>
          
          <p className={`text-xl md:text-2xl mb-8 max-w-3xl mx-auto leading-relaxed ${
            theme === 'dark' ? 'text-gray-300' : 'text-gray-600'
          }`}>
            Comprehensive implementation of all major authentication and authorization methods
          </p>
          
          <div className="flex flex-wrap items-center justify-center gap-4 mb-8">
            <Badge className={`bg-gradient-to-r from-blue-500 to-purple-600 text-white border-0 px-4 py-2 text-sm shadow-lg`}>
              <Sparkles className="h-4 w-4 mr-2" />
              9 Authentication Methods
            </Badge>
            <Badge className={`bg-gradient-to-r from-green-500 to-teal-600 text-white border-0 px-4 py-2 text-sm shadow-lg`}>
              <ShieldCheck className="h-4 w-4 mr-2" />
              9 Authorization Types
            </Badge>
            <Badge className={`bg-gradient-to-r from-orange-500 to-red-600 text-white border-0 px-4 py-2 text-sm shadow-lg`}>
              <Zap className="h-4 w-4 mr-2" />
              Production Ready
            </Badge>
          </div>
        </div>

        {/* Main Content */}
        <div className="max-w-7xl mx-auto px-4 pb-12">
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className={`grid w-full grid-cols-2 max-w-md mx-auto mb-8 ${
              theme === 'dark' 
                ? 'bg-black/20 backdrop-blur-sm border-white/10' 
                : 'bg-white/20 backdrop-blur-sm border-black/10'
            }`}>
              <TabsTrigger 
                value="auth" 
                className={`${
                  theme === 'dark' 
                    ? 'text-white data-[state=active]:bg-white/20 data-[state=active]:text-white' 
                    : 'text-black data-[state=active]:bg-black/20 data-[state=active]:text-black'
                }`}
              >
                <Key className="h-4 w-4 mr-2" />
                Authentication
              </TabsTrigger>
              <TabsTrigger 
                value="authz" 
                className={`${
                  theme === 'dark' 
                    ? 'text-white data-[state=active]:bg-white/20 data-[state=active]:text-white' 
                    : 'text-black data-[state=active]:bg-black/20 data-[state=active]:text-black'
                }`}
              >
                <Shield className="h-4 w-4 mr-2" />
                Authorization
              </TabsTrigger>
            </TabsList>

            <TabsContent value="auth" className="space-y-8">
              {/* Authentication Methods Grid */}
              <Card className={`${
                theme === 'dark' 
                  ? 'bg-white/10 backdrop-blur-md border-white/20' 
                  : 'bg-black/5 backdrop-blur-md border-black/10'
              }`}>
                <CardHeader className="text-center">
                  <CardTitle className={`text-2xl font-bold flex items-center justify-center gap-2 ${
                    theme === 'dark' ? 'text-white' : 'text-gray-800'
                  }`}>
                    <Shield className="h-6 w-6" />
                    Authentication Methods
                  </CardTitle>
                  <CardDescription className={`text-lg ${
                    theme === 'dark' ? 'text-gray-300' : 'text-gray-600'
                  }`}>
                    Explore different authentication methods implemented in this system
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {authMethods.map((method, index) => {
                      const IconComponent = method.icon
                      return (
                        <Card 
                          key={method.name} 
                          className={`group hover:shadow-2xl transition-all duration-300 hover:scale-105 ${
                            theme === 'dark' 
                              ? 'bg-gradient-to-br from-gray-800 to-gray-900 border-gray-700' 
                              : 'bg-gradient-to-br from-white to-gray-50 border-gray-200'
                          } cursor-pointer`}
                          onClick={() => handleLogin(method.name)}
                        >
                          <CardContent className="p-6">
                            <div className="flex items-center justify-between mb-4">
                              <div className={`p-3 rounded-full bg-gradient-to-r ${method.color} shadow-lg relative`}>
                                {method.status === 'coming-soon' && (
                                  <div className="absolute -top-1 -right-1 bg-yellow-400 text-white text-xs px-2 py-1 rounded-full">
                                    Soon
                                  </div>
                                )}
                                <IconComponent className="h-6 w-6 text-white" />
                              </div>
                              <div className="flex items-center gap-2">
                                <Badge className={`bg-gradient-to-r ${method.color} text-white border-0`}>
                                  {method.name}
                                </Badge>
                                {method.status === 'active' && (
                                  <CheckCircle className="h-4 w-4 text-green-500" />
                                )}
                                {method.status === 'coming-soon' && (
                                  <RefreshCw className="h-4 w-4 text-yellow-500 animate-spin" />
                                )}
                              </div>
                            </div>
                            
                            <h3 className={`font-semibold mb-2 ${
                              theme === 'dark' ? 'text-white' : 'text-gray-800'
                            }`}>{method.name}</h3>
                            <p className={`text-sm mb-4 ${
                              theme === 'dark' ? 'text-gray-300' : 'text-gray-600'
                            }`}>{method.description}</p>
                            
                            <div className="space-y-2">
                              {method.features.map((feature, idx) => (
                                <div key={idx} className="flex items-center gap-2">
                                  <CheckCircle className="h-3 w-3 text-green-500" />
                                  <span className={`text-xs ${
                                    theme === 'dark' ? 'text-gray-300' : 'text-gray-600'
                                  }`}>{feature}</span>
                                </div>
                              ))}
                            </div>

                            {selectedAuthMethod === method.name && loginStatus === 'loading' && (
                              <div className="mt-4 p-3 bg-blue-50 rounded-lg border border-blue-200">
                                <div className="flex items-center gap-2">
                                  <Loader2 className="h-4 w-4 text-blue-600 animate-spin" />
                                  <span className="text-sm text-blue-600">Authenticating with {method.name}...</span>
                                </div>
                              </div>
                            )}

                            {selectedAuthMethod === method.name && loginStatus === 'success' && (
                              <div className="mt-4 p-3 bg-green-50 rounded-lg border border-green-200">
                                <div className="flex items-center gap-2">
                                  <CheckCircle className="h-4 w-4 text-green-600" />
                                  <span className="text-sm text-green-600">Successfully authenticated!</span>
                                </div>
                              </div>
                            )}

                            {selectedAuthMethod === method.name && loginStatus === 'error' && (
                              <div className="mt-4 p-3 bg-red-50 rounded-lg border border-red-200">
                                <div className="flex items-center gap-2">
                                  <AlertCircle className="h-4 w-4 text-red-600" />
                                  <span className="text-sm text-red-600">Authentication failed. Please try again.</span>
                                </div>
                              </div>
                            )}
                          </CardContent>
                        </Card>
                      )
                    })}
                  </div>
                </CardContent>
              </Card>

              {/* Quick Login Demo */}
              <Card className={`${
                theme === 'dark' 
                  ? 'bg-white/10 backdrop-blur-md border-white/20' 
                  : 'bg-black/5 backdrop-blur-md border-black/10'
              }`}>
                <CardHeader className="text-center">
                  <CardTitle className={`text-2xl font-bold ${
                    theme === 'dark' ? 'text-white' : 'text-gray-800'
                  }`}>Quick Login Demo</CardTitle>
                  <CardDescription className={`text-lg ${
                    theme === 'dark' ? 'text-gray-300' : 'text-gray-600'
                  }`}>
                    Try different authentication methods
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <Label htmlFor="email" className={theme === 'dark' ? 'text-white' : 'text-gray-800'}>Email</Label>
                      <div className="relative">
                        <Input 
                          id="email" 
                          type="email" 
                          placeholder="Enter your email" 
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          className={`${
                            theme === 'dark' 
                              ? 'bg-white/10 border-white/20 text-white placeholder-gray-400' 
                              : 'bg-white border-gray-200 text-gray-800 placeholder-gray-500'
                          }`}
                        />
                        <Mail className="absolute right-3 top-1/2 h-4 w-4 text-gray-400" />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="password" className={theme === 'dark' ? 'text-white' : 'text-gray-800'}>Password</Label>
                      <div className="relative">
                        <Input 
                          id="password" 
                          type={showPassword ? "text" : "password"} 
                          placeholder="Enter your password" 
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          className={`${
                            theme === 'dark' 
                              ? 'bg-white/10 border-white/20 text-white placeholder-gray-400' 
                              : 'bg-white border-gray-200 text-gray-800 placeholder-gray-500'
                          }`}
                        />
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute right-2 top-1/2"
                        >
                          {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </Button>
                      </div>
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Button 
                      onClick={() => handleLogin('Password')}
                      disabled={loginStatus === 'loading'}
                      className={`bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 text-white font-semibold py-3 shadow-lg`}
                    >
                      {loginStatus === 'loading' ? (
                        <>
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                          Authenticating...
                        </>
                      ) : (
                        <>
                          Login with Password
                          <ArrowRight className="h-4 w-4 ml-2" />
                        </>
                      )}
                    </Button>
                    <Button 
                      variant="outline" 
                      onClick={() => handleLogin('OAuth2')}
                      className={`${
                        theme === 'dark' 
                          ? 'bg-white/10 border-white/20 text-white hover:bg-white/20' 
                          : 'bg-white border-gray-200 text-gray-800 hover:bg-gray-100'
                      }`}
                    >
                      <Globe className="h-4 w-4 mr-2" />
                      Login with OAuth2
                    </Button>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Button 
                      variant="outline" 
                      onClick={() => handleLogin('MFA')}
                      className={`${
                        theme === 'dark' 
                          ? 'bg-white/10 border-white/20 text-white hover:bg-white/20' 
                          : 'bg-white border-gray-200 text-gray-800 hover:bg-gray-100'
                      }`}
                    >
                      <Smartphone className="h-4 w-4 mr-2" />
                      Login with MFA
                    </Button>
                    <Button 
                      variant="outline" 
                      onClick={() => handleLogin('Passwordless')}
                      className={`${
                        theme === 'dark' 
                          ? 'bg-white/10 border-white/20 text-white hover:bg-white/20' 
                          : 'bg-white border-gray-200 text-gray-800 hover:bg-gray-100'
                      }`}
                    >
                      <Mail className="h-4 w-4 mr-2" />
                      Passwordless Login
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="authz" className="space-y-8">
              {/* Authorization Types Grid */}
              <Card className={`${
                theme === 'dark' 
                  ? 'bg-white/10 backdrop-blur-md border-white/20' 
                  : 'bg-black/5 backdrop-blur-md border-black/10'
              }`}>
                <CardHeader className="text-center">
                  <CardTitle className={`text-2xl font-bold flex items-center justify-center gap-2 ${
                    theme === 'dark' ? 'text-white' : 'text-gray-800'
                  }`}>
                    <Users className="h-6 w-6" />
                    Authorization Types
                  </CardTitle>
                  <CardDescription className={`text-lg ${
                    theme === 'dark' ? 'text-gray-300' : 'text-gray-600'
                  }`}>
                    Different authorization models implemented in this system
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {authorizationTypes.map((type) => {
                      const IconComponent = type.icon
                      return (
                        <Card 
                          key={type.name} 
                          className={`group hover:shadow-2xl transition-all duration-300 hover:scale-105 ${
                            theme === 'dark' 
                              ? 'bg-gradient-to-br from-gray-800 to-gray-900 border-gray-700' 
                              : 'bg-gradient-to-br from-white to-gray-50 border-gray-200'
                          }`}
                        >
                          <CardContent className="p-6">
                            <div className="flex items-center justify-between mb-4">
                              <div className={`p-3 rounded-full bg-gradient-to-r ${type.color} shadow-lg relative`}>
                                {type.status === 'coming-soon' && (
                                  <div className="absolute -top-1 -right-1 bg-yellow-400 text-white text-xs px-2 py-1 rounded-full">
                                    Soon
                                  </div>
                                )}
                                <IconComponent className="h-6 w-6 text-white" />
                              </div>
                              <div className="flex items-center gap-2">
                                <Badge className={`bg-gradient-to-r ${type.color} text-white border-0`}>
                                  {type.name}
                                </Badge>
                                {type.status === 'active' && (
                                  <CheckCircle className="h-4 w-4 text-green-500" />
                                )}
                                {type.status === 'coming-soon' && (
                                  <RefreshCw className="h-4 w-4 text-yellow-500 animate-spin" />
                                )}
                              </div>
                            </div>
                            
                            <h3 className={`font-semibold mb-2 ${
                              theme === 'dark' ? 'text-white' : 'text-gray-800'
                            }`}>{type.name}</h3>
                            <p className={`text-sm ${
                              theme === 'dark' ? 'text-gray-300' : 'text-gray-600'
                            }`}>{type.description}</p>
                          </CardContent>
                        </Card>
                      )
                    })}
                  </div>
                </CardContent>
              </Card>

              {/* Role-Based Access Control Demo */}
              <Card className={`${
                theme === 'dark' 
                  ? 'bg-white/10 backdrop-blur-md border-white/20' 
                  : 'bg-black/5 backdrop-blur-md border-black/10'
              }`}>
                <CardHeader className="text-center">
                  <CardTitle className={`text-2xl font-bold ${
                    theme === 'dark' ? 'text-white' : 'text-gray-800'
                  }`}>Role-Based Access Control Demo</CardTitle>
                  <CardDescription className={`text-lg ${
                    theme === 'dark' ? 'text-gray-300' : 'text-gray-600'
                  }`}>
                    See how different roles have different permissions
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {roleData.map((role) => {
                      const IconComponent = role.icon
                      return (
                        <Card 
                          key={role.name} 
                          className={`group hover:shadow-2xl transition-all duration-300 hover:scale-105 ${role.gradient} border ${role.borderColor}`}
                        >
                          <CardContent className="p-6">
                            <div className="flex items-center justify-between mb-4">
                              <div className={`p-3 rounded-full bg-gradient-to-r ${role.color} shadow-lg`}>
                                <IconComponent className="h-6 w-6 text-white" />
                              </div>
                              <div className="flex items-center gap-2">
                                <Badge className={`bg-gradient-to-r ${role.color} text-white border-0`}>
                                  {role.name}
                                </Badge>
                                <div className="flex items-center gap-1">
                                  <span className={`text-xs ${
                                    theme === 'dark' ? 'text-gray-300' : 'text-gray-600'
                                  }`}>{role.users} users</span>
                                  <div className={`w-2 h-2 rounded-full ${
                                    role.name === 'Admin' ? 'bg-green-500' :
                                    role.name === 'Manager' ? 'bg-blue-500' : 'bg-gray-500'
                                  }`}></div>
                                </div>
                              </div>
                            </div>
                            
                            <h3 className={`font-bold mb-2 ${
                              theme === 'dark' ? 'text-white' : 'text-gray-800'
                            }`}>{role.name}</h3>
                            <p className={`text-sm mb-4 ${
                              theme === 'dark' ? 'text-gray-300' : 'text-gray-600'
                            }`}>{role.description}</p>
                            
                            <div className="space-y-2">
                              {role.permissions.map((permission, idx) => (
                                <div key={idx} className="flex items-center gap-2">
                                  <CheckCircle className="h-3 w-3 text-green-500" />
                                  <span className={`text-xs ${
                                    theme === 'dark' ? 'text-gray-300' : 'text-gray-600'
                                  }`}>{permission}</span>
                                </div>
                              ))}
                            </div>

                            <div className={`mt-4 pt-4 border-t ${
                              theme === 'dark' ? 'border-gray-700' : 'border-gray-200'
                            }`}>
                              <div className="flex items-center justify-between">
                                <span className={`text-xs ${
                                  theme === 'dark' ? 'text-gray-400' : 'text-gray-500'
                                }`}>Last active: {role.lastActive}</span>
                                <Button variant="ghost" size="sm">
                                  <Settings className="h-3 w-3" />
                                </Button>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      )
                    })}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  )
}