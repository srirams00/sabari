import { useCallback, useEffect, useState } from 'react';
import { useToast } from '../hooks/useToast';
import { authService } from '../services/authService';
import { AuthContext } from './contexts';

export function AuthProvider({ children }) {
  const { showToast } = useToast();
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);

  const verifySession = useCallback(async () => {
    try {
      const currentUser = await authService.getMe();
      setUser(currentUser);
      return currentUser;
    } catch {
      setUser(null);
      return null;
    } finally {
      setAuthLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    authService
      .getMe()
      .then((currentUser) => {
        if (active) setUser(currentUser);
      })
      .catch(() => {
        if (active) setUser(null);
      })
      .finally(() => {
        if (active) setAuthLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const handleAuthInvalid = (event) => {
      setUser((prev) => {
        if (prev) {
          showToast(
            event?.detail?.message || 'Your session has ended. Please sign in again.',
            'error'
          );
        }
        return null;
      });
    };

    window.addEventListener('fc:auth-invalid', handleAuthInvalid);
    return () => window.removeEventListener('fc:auth-invalid', handleAuthInvalid);
  }, [showToast]);

  const loginFreelancer = useCallback(async (credentials) => {
    const sessionUser = await authService.loginFreelancer(credentials);
    setUser(sessionUser);
    return sessionUser;
  }, []);

  const registerFreelancer = useCallback(async (payload) => {
    const sessionUser = await authService.registerFreelancer(payload);
    setUser(sessionUser);
    return sessionUser;
  }, []);

  const loginClient = useCallback(async (credentials) => {
    const sessionUser = await authService.loginClient(credentials);
    setUser(sessionUser);
    return sessionUser;
  }, []);

  const registerClient = useCallback(async (payload) => {
    const sessionUser = await authService.registerClient(payload);
    setUser(sessionUser);
    return sessionUser;
  }, []);

  const loginAdmin = useCallback(async (credentials) => {
    const sessionUser = await authService.loginAdmin(credentials);
    setUser(sessionUser);
    return sessionUser;
  }, []);

  const logout = useCallback(async () => {
    await authService.logout();
    setUser(null);
  }, []);

  const syncSessionUser = useCallback((updates) => {
    setUser((prev) => (prev ? { ...prev, ...updates } : prev));
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        authLoading,
        isAuthenticated: Boolean(user),
        verifySession,
        loginFreelancer,
        registerFreelancer,
        loginClient,
        registerClient,
        loginAdmin,
        logout,
        syncSessionUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
