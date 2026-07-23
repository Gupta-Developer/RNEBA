import React, { createContext, useContext, useState, useEffect } from 'react';
import { useRouter, useSegments, useRootNavigationState } from 'expo-router';
import { apiRequest, saveToken, deleteToken, getToken, API_BASE_URL, getHardwareDeviceId } from '../utils/api';
import * as Localization from 'expo-localization';
import * as WebBrowser from 'expo-web-browser';
import * as Linking from 'expo-linking';

WebBrowser.maybeCompleteAuthSession();

type AuthContextType = {
  user: string | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<boolean>;
  signup: (email: string, fullName: string, password: string) => Promise<boolean>;
  logout: () => Promise<void>;
  loginWithGoogle: () => Promise<boolean>;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Map ISO region codes to full country names
const COUNTRY_MAP: Record<string, string> = {
  'IN': 'India',
  'US': 'United States',
  'GB': 'United Kingdom',
  'CA': 'Canada',
  'AU': 'Australia',
  'DE': 'Germany',
  'FR': 'France',
  'JP': 'Japan',
  'SG': 'Singapore',
};

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();
  const segments = useSegments();
  const navigationState = useRootNavigationState();

  // Load JWT token on mount to restore session
  useEffect(() => {
    async function restoreSession() {
      try {
        const token = await getToken();
        if (token) {
          // Verify token by fetching profile
          const res = await apiRequest('/profile');
          if (res && res.success && res.profile) {
            setUser(res.profile.email);
          } else {
            await deleteToken();
          }
        }
      } catch (err) {
        console.warn('Failed to restore session:', err);
        await deleteToken();
      } finally {
        setIsLoading(false);
      }
    }
    restoreSession();
  }, []);

  useEffect(() => {
    // If navigation state is not fully loaded, do not redirect yet
    if (isLoading || !navigationState?.key) return;

    const timer = setTimeout(() => {
      const inAuthGroup = segments[0] === '(auth)';

      if (!user && !inAuthGroup) {
        // Redirect to login if user is not authenticated and not in auth group
        router.replace('/(auth)/login');
      } else if (user && inAuthGroup) {
        // Redirect to tabs if user is authenticated and in auth group
        router.replace('/(tabs)');
      }
    }, 1);

    return () => clearTimeout(timer);
  }, [user, segments, navigationState?.key, isLoading]);

  const detectCountryName = (): string => {
    const locales = Localization.getLocales();
    const region = (locales && locales.length > 0) ? locales[0].regionCode : 'IN';
    return COUNTRY_MAP[(region || 'IN').toUpperCase()] || 'India';
  };

  const login = async (email: string, password: string): Promise<boolean> => {
    setIsLoading(true);
    try {
      const deviceId = await getHardwareDeviceId();
      const result = await apiRequest('/auth/login', {
        method: 'POST',
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          password: password,
          deviceId: deviceId,
        }),
      });

      if (result && result.success && result.token) {
        await saveToken(result.token);
        setUser(result.user.email);
        return true;
      } else {
        alert(result.error || 'Failed to login.');
        return false;
      }
    } catch (error: any) {
      alert(error.message || 'Failed to login. Check connection/credentials.');
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  const signup = async (email: string, fullName: string, password: string): Promise<boolean> => {
    setIsLoading(true);
    try {
      const deviceId = await getHardwareDeviceId();
      const result = await apiRequest('/auth/signup', {
        method: 'POST',
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          fullName: fullName.trim(),
          password: password,
          originAppId: 'earnbyapps-mobile',
          deviceId: deviceId,
        }),
      });

      if (result && result.success && result.token) {
        await saveToken(result.token);
        setUser(result.user.email);
        return true;
      } else {
        alert(result.error || 'Failed to sign up.');
        return false;
      }
    } catch (error: any) {
      alert(error.message || 'Failed to sign up. Check connection/credentials.');
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  const loginWithGoogle = async (): Promise<boolean> => {
    setIsLoading(true);
    try {
      // Construct backend auth url
      const webHost = API_BASE_URL.split('/api')[0];
      const callbackUrl = `${API_BASE_URL}/auth/google/callback`;
      const authUrl = `${webHost}/mobile-auth?callbackUrl=${encodeURIComponent(callbackUrl)}`;

      // WebBrowser handles authentication and redirect back
      const redirectUrl = Linking.createURL('auth');
      const result = await WebBrowser.openAuthSessionAsync(authUrl, redirectUrl);

      if (result.type === 'success' && result.url) {
        const parsed = Linking.parse(result.url);
        const { token, success, error } = parsed.queryParams || {};

        if (success === 'true' && token) {
          const jwtToken = Array.isArray(token) ? token[0] : token;
          await saveToken(jwtToken);

          // Verify token by fetching profile
          const res = await apiRequest('/profile');
          if (res && res.success && res.profile) {
            const countryName = detectCountryName();
            await apiRequest('/profile', {
              method: 'PUT',
              body: JSON.stringify({ country: countryName }),
            });

            setUser(res.profile.email);
            return true;
          } else {
            alert('Failed to fetch user profile after Google login.');
            return false;
          }
        } else {
          const errorMsg = Array.isArray(error) ? error[0] : error;
          alert(errorMsg || 'Google Login failed.');
          return false;
        }
      }
      return false;
    } catch (error: any) {
      alert(error.message || 'Google Login encountered an error.');
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  const logout = async () => {
    setIsLoading(true);
    try {
      await deleteToken();
      setUser(null);
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthContext.Provider value={{ user, isLoading, login, signup, logout, loginWithGoogle }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

