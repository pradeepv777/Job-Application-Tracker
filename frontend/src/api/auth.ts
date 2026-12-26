import { request } from './client';
import { RegisterRequest, RegisterResponse, TokenResponse } from '../types/auth';

export interface AuthUser {
  id: number;
  name: string;
  email: string;
}

export const authApi = {
  register: async (data: RegisterRequest): Promise<RegisterResponse> => {
    return request<RegisterResponse>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(data),
      skipAuthRedirect: true,
    });
  },

  login: async (email: string, password: string): Promise<TokenResponse> => {
    // OAuth2PasswordRequestForm requires application/x-www-form-urlencoded with 'username' and 'password'
    const formData = new URLSearchParams();
    formData.append('username', email);
    formData.append('password', password);

    return request<TokenResponse>('/auth/login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: formData.toString(),
      skipAuthRedirect: true,
    });
  },

  me: async (): Promise<AuthUser> => {
    return request<AuthUser>('/auth/me');
  },
};
