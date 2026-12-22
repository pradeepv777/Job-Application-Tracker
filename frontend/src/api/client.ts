const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';

type UnauthorizedHandler = () => void;
let onUnauthorizedCallback: UnauthorizedHandler | null = null;

export const setOnUnauthorized = (callback: UnauthorizedHandler) => {
  onUnauthorizedCallback = callback;
};

export class ApiError extends Error {
  status: number;
  data?: unknown;

  constructor(message: string, status: number, data?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
  }
}

export const getToken = (): string | null => {
  return localStorage.getItem('access_token');
};

export const setToken = (token: string): void => {
  localStorage.setItem('access_token', token);
};

export const removeToken = (): void => {
  localStorage.removeItem('access_token');
  localStorage.removeItem('user_meta');
};

interface RequestOptions extends RequestInit {
  isFormData?: boolean;
}

export async function request<T>(endpoint: string, options: RequestOptions = {}): Promise<T> {
  const url = `${API_BASE_URL}${endpoint}`;
  const headers: Record<string, string> = {
    ...(options.headers as Record<string, string>),
  };

  const token = getToken();
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  if (!options.isFormData && !headers['Content-Type'] && options.body && typeof options.body === 'string') {
    headers['Content-Type'] = 'application/json';
  }

  try {
    const response = await fetch(url, {
      ...options,
      headers,
    });

    if (response.status === 401) {
      removeToken();
      if (onUnauthorizedCallback) {
        onUnauthorizedCallback();
      }
      throw new ApiError('Your session has expired. Please log in again.', 401);
    }

    if (response.status === 204) {
      return {} as T;
    }

    if (!response.ok) {
      let errorMessage = 'An unexpected error occurred.';
      let errorData: unknown = null;

      try {
        errorData = await response.json();
        if (typeof errorData === 'object' && errorData !== null) {
          const dict = errorData as Record<string, unknown>;
          if (typeof dict.detail === 'string') {
            errorMessage = dict.detail;
          } else if (Array.isArray(dict.detail) && dict.detail.length > 0) {
            // FastAPI validation errors array
            const firstErr = dict.detail[0];
            errorMessage = firstErr.msg ? `${firstErr.loc?.slice(-1)[0] || 'Field'}: ${firstErr.msg}` : 'Invalid input provided.';
          }
        }
      } catch {
        // Not a JSON response
      }

      if (response.status === 400 && !errorMessage) {
        errorMessage = 'Bad request. Please verify your input.';
      } else if (response.status === 403) {
        errorMessage = 'You are not authorized to perform this action.';
      } else if (response.status === 404) {
        errorMessage = 'Requested resource was not found.';
      } else if (response.status === 413) {
        errorMessage = 'File is too large. Maximum size is 5 MB.';
      } else if (response.status === 429) {
        errorMessage = 'Too many requests. Please try again shortly.';
      } else if (response.status >= 500) {
        errorMessage = 'Something went wrong on the server.';
      }

      throw new ApiError(errorMessage, response.status, errorData);
    }

    return await response.json();
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }
    throw new ApiError('Network error. Unable to connect to server.', 0);
  }
}

// Special helper for downloading binary files like PDF
export async function downloadFile(endpoint: string, defaultFilename: string = 'resume.pdf'): Promise<void> {
  const url = `${API_BASE_URL}${endpoint}`;
  const token = getToken();
  const headers: Record<string, string> = {};

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(url, { headers });

  if (response.status === 401) {
    removeToken();
    if (onUnauthorizedCallback) {
      onUnauthorizedCallback();
    }
    throw new ApiError('Your session has expired. Please log in again.', 401);
  }

  if (!response.ok) {
    throw new ApiError('Failed to download file.', response.status);
  }

  const blob = await response.blob();
  const downloadUrl = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = downloadUrl;
  link.setAttribute('download', defaultFilename);
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(downloadUrl);
}

// Fetch a protected PDF as an object URL, reusing the 401 session-expiry handler
export async function fetchBlobUrl(endpoint: string, errorMessage: string = 'Could not load file preview.'): Promise<string> {
  const token = getToken();
  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });

  if (response.status === 401) {
    removeToken();
    if (onUnauthorizedCallback) {
      onUnauthorizedCallback();
    }
    throw new ApiError('Your session has expired. Please log in again.', 401);
  }

  if (!response.ok) {
    throw new ApiError(errorMessage, response.status);
  }

  const blob = await response.blob();
  return URL.createObjectURL(new Blob([blob], { type: 'application/pdf' }));
}
