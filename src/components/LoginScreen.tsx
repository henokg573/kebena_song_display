import { useState } from 'react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { User as UserType } from '../types';
import { Lock, User, AlertCircle, Loader2 } from 'lucide-react';
import { Alert, AlertDescription } from './ui/alert';
import { toast } from 'sonner';
import churchLogo from 'figma:asset/3887ae57771394e51301a4417cbc2775554606f6.png';
import { authAPI } from '../services/api'; // Import the API

interface LoginScreenProps {
  onLogin: (user: UserType) => void;
}

export function LoginScreen({ onLogin }: LoginScreenProps) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [showCredentials, setShowCredentials] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      console.log('🔐 Attempting login with backend API...');
      console.log('Username:', username, 'Password:', password);

      // Call REAL backend API
      const result = await authAPI.login(username, password);
      console.log('✅ Backend login response:', result);

      if (result.token && result.user) {
        // Create user object from backend response
        const user: UserType = {
          id: result.user.id?.toString() || '1',
          username: result.user.username || username,
          name: result.user.full_name || result.user.username || username,
          role: result.user.role || 'user'
        };

        // Successful login
        toast.success('Login successful!', {
          description: `Welcome back, ${user.name}`
        });
        
        console.log('✅ User logged in:', user);
        console.log('✅ Token saved to localStorage:', result.token ? 'YES' : 'NO');
        
        onLogin(user);
      } else {
        setError('Invalid response from server. No token received.');
        console.error('❌ No token in response:', result);
      }
    } catch (error: any) {
      console.error('❌ Login API error:', error);
      
      // Provide more helpful error messages
      if (error.message.includes('Cannot connect to backend')) {
        setError('Backend server is not running. Please start the backend at http://localhost:5000');
      } else if (error.message.includes('Access denied')) {
        setError('Invalid username or password. Please try again.');
      } else {
        setError(error.message || 'Login failed. Please try again.');
      }
      
      toast.error('Login failed', {
        description: error.message || 'Please check your credentials'
      });
    } finally {
      setLoading(false);
    }
  };

  // Auto-login helper for testing
  const handleAutoLogin = async (userType: 'admin' | 'user' = 'admin') => {
    const credentials = userType === 'admin' 
      ? { username: 'admin', password: 'admin123' }
      : { username: 'user', password: 'user123' };
    
    setUsername(credentials.username);
    setPassword(credentials.password);
    setLoading(true);
    setError('');

    try {
      console.log(`🔐 Auto-login as ${userType}...`);
      const result = await authAPI.login(credentials.username, credentials.password);
      
      if (result.token && result.user) {
        const user: UserType = {
          id: result.user.id?.toString() || '1',
          username: result.user.username || credentials.username,
          name: result.user.full_name || result.user.username || credentials.username,
          role: result.user.role || userType
        };

        toast.success(`Auto-login as ${userType} successful!`, {
          description: `Welcome, ${user.name}`
        });
        
        console.log(`✅ Auto-login ${userType} successful`);
        onLogin(user);
      } else {
        setError(`Auto-login as ${userType} failed: No token received`);
      }
    } catch (error: any) {
      console.error(`❌ Auto-login ${userType} error:`, error);
      setError(`Auto-login failed: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <div className="min-h-screen flex items-center justify-center p-4" style={{ background: 'linear-gradient(135deg, #865014 0%, #E0AE3F 50%, #865014 100%)' }}>
        <div className="w-full max-w-md">
          <Card className="shadow-2xl">
            <CardHeader className="text-center space-y-2">
              <div className="mx-auto mb-4">
                <img src={churchLogo} alt="Kebena Church Logo" className="h-24 w-24 mx-auto object-contain" />
              </div>
              <CardTitle className="text-2xl">Kebena Seventh-Day Adventist Church</CardTitle>
              <CardDescription>
                Song Display System Login
                <br />
                የቀበና ቤተክርስትያን የመዝሙር ማሳያ ስርዓት
              </CardDescription>
            </CardHeader>

            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-4">
                {error && (
                  <Alert variant="destructive">
                    <AlertCircle className="size-4" />
                    <AlertDescription>{error}</AlertDescription>
                  </Alert>
                )}

                <div className="space-y-2">
                  <Label htmlFor="username">Username</Label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 transform -translate-y-1/2 size-4 text-gray-400" />
                    <Input
                      id="username"
                      type="text"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="Enter your username"
                      className="pl-10"
                      required
                      disabled={loading}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="password">Password</Label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 size-4 text-gray-400" />
                    <Input
                      id="password"
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      className="pl-10"
                      required
                      disabled={loading}
                    />
                  </div>
                </div>

                <Button 
                  type="submit" 
                  className="w-full"
                  disabled={loading}
                >
                  {loading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Logging in...
                    </>
                  ) : (
                    'Login / ግባ'
                  )}
                </Button>
              </form>
 
              <div className="mt-6 pt-6 border-t">
                <div className="flex gap-2 mb-3">
                  <Button 
                    type="button" 
                    variant="outline" 
                    size="sm" 
                    onClick={() => handleAutoLogin('admin')}
                    disabled={loading}
                    className="flex-1"
                  >
                    Auto-login as Admin
                  </Button>
                  <Button 
                    type="button" 
                    variant="outline" 
                    size="sm" 
                    onClick={() => handleAutoLogin('user')}
                    disabled={loading}
                    className="flex-1"
                  >
                    Auto-login as User
                  </Button>
                </div>

                <button
                  type="button"
                  onClick={() => setShowCredentials(!showCredentials)}
                  className="text-sm hover:underline w-full text-center"
                  style={{ color: '#865014' }}
                  disabled={loading}
                >
                  {showCredentials ? 'Hide' : 'Show'} Demo Credentials
                </button>

                {showCredentials && (
                  <div className="mt-3 space-y-2 text-xs bg-gray-50 p-3 rounded">
                    <div className="space-y-1">
                      <p className="font-semibold" style={{ color: '#865014' }}>Admin Account:</p>
                      <p>Username: <code className="bg-white px-1">admin</code> / Password: <code className="bg-white px-1">admin123</code></p>
                    </div>
                    <div className="space-y-1 pt-2 border-t">
                      <p className="font-semibold" style={{ color: '#E0AE3F' }}>Regular User:</p>
                      <p>Username: <code className="bg-white px-1">user</code> / Password: <code className="bg-white px-1">user123</code></p>
                    </div>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

         

          {/* Debug info - remove in production */}
          {/* <div className="mt-4 p-3 bg-black/20 rounded text-white text-xs">
            <p className="font-semibold">Debug Info:</p>
            <p>Backend URL: http://localhost:5000</p>
            <p>Token in localStorage: {localStorage.getItem('auth_token') ? '✅ YES' : '❌ NO'}</p>
            <p>Backend Health: <span id="backend-status">Checking...</span></p>
            <button 
              onClick={() => {
                fetch('http://localhost:5000/health')
                  .then(res => res.json())
                  .then(data => {
                    document.getElementById('backend-status')!.textContent = '✅ Running';
                    console.log('Health check:', data);
                  })
                  .catch(() => {
                    document.getElementById('backend-status')!.textContent = '❌ Not running';
                  });
              }}
              className="mt-1 px-2 py-1 bg-white/20 rounded hover:bg-white/30"
            >
              Check Backend
            </button>
          </div> */}
        </div>
      </div>
    </>
  );
}