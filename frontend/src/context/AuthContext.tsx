import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import { authApi } from '../api/auth';
import { getToken, setToken, removeToken, setOnUnauthorized } from '../api/client';
import { RegisterRequest } from '../types/auth';
import { useToast } from './ToastContext';

interface UserInfo {
  email: string;
  name?: string;
}

interface AuthContextType {
  token: string | null;
  user: UserInfo | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string, rememberMe?: boolean) => Promise<void>;
  register: (data: RegisterRequest) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [token, setTokenState] = useState<string | null>(() => getToken());
  const [user, setUser] = useState<UserInfo | null>(() => {
    const saved = localStorage.getItem('user_meta') || sessionStorage.getItem('user_meta');
    try {
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const { showError } = useToast();

  const logout = useCallback(() => {
    removeToken();
    setTokenState(null);
    setUser(null);
  }, []);

  useEffect(() => {
    // Set up global 401 interceptor (only fires for expired authenticated sessions)
    setOnUnauthorized(() => {
      logout();
      showError('Session Expired', 'Your session has expired. Please log in again.');
    });

    const storedToken = getToken();
    if (!storedToken) {
      setIsLoading(false);
      return;
    }

    setTokenState(storedToken);
    authApi
      .me()
      .then((me) => {
        const info: UserInfo = { email: me.email, name: me.name };
        const store = localStorage.getItem('access_token') ? localStorage : sessionStorage;
        store.setItem('user_meta', JSON.stringify(info));
        setUser(info);
      })
      .catch(() => {
        // 401 is handled by the global interceptor; keep cached metadata for transient network errors
      })
      .finally(() => {
        setIsLoading(false);
      });
  }, [logout, showError]);

  const login = async (email: string, password: string, rememberMe: boolean = true) => {
    const response = await authApi.login(email, password);
    setToken(response.access_token, rememberMe);
    setTokenState(response.access_token);

    const store = rememberMe ? localStorage : sessionStorage;
    const normalizedEmail = email.trim().toLowerCase();
    let userInfo: UserInfo = { email: normalizedEmail, name: normalizedEmail.split('@')[0] };
    try {
      const me = await authApi.me();
      userInfo = { email: me.email, name: me.name };
    } catch {
      // Fallback to email prefix if /auth/me fails transiently
    }
    localStorage.removeItem('user_meta');
    sessionStorage.removeItem('user_meta');
    store.setItem('user_meta', JSON.stringify(userInfo));
    setUser(userInfo);
  };

  const register = async (data: RegisterRequest) => {
    await authApi.register(data);
  };

  return (
    <AuthContext.Provider
      value={{
        token,
        user,
        isAuthenticated: !!token,
        isLoading,
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
