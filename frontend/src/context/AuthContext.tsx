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
    const saved = localStorage.getItem('user_meta');
    return saved ? JSON.parse(saved) : null;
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
    if (storedToken) {
      setTokenState(storedToken);
    }
    setIsLoading(false);
  }, [logout, showError]);

  const login = async (email: string, password: string, _rememberMe: boolean = true) => {
    const response = await authApi.login(email, password);
    setToken(response.access_token);
    setTokenState(response.access_token);

    // Save user presentation info; read localStorage so a fresh register() name isn't lost before state updates
    const normalizedEmail = email.trim().toLowerCase();
    const rawSaved = localStorage.getItem('user_meta');
    const savedMeta: UserInfo | null = rawSaved ? JSON.parse(rawSaved) : user;
    const cachedName = savedMeta?.email.trim().toLowerCase() === normalizedEmail ? savedMeta.name : undefined;
    const userInfo: UserInfo = {
      email: normalizedEmail,
      name: cachedName || normalizedEmail.split('@')[0],
    };
    localStorage.setItem('user_meta', JSON.stringify(userInfo));
    setUser(userInfo);
  };

  const register = async (data: RegisterRequest) => {
    await authApi.register(data);
    // Cache user's name and email for subsequent login
    const userInfo: UserInfo = {
      email: data.email,
      name: data.name,
    };
    localStorage.setItem('user_meta', JSON.stringify(userInfo));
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
