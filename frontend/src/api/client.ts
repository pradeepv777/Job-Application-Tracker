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
  return localStorage.getItem('access_token') || sessionStorage.getItem('access_token');
};

export const setToken = (token: string, rememberMe: boolean = true): void => {
  localStorage.removeItem('access_token');
  sessionStorage.removeItem('access_token');
  (rememberMe ? localStorage : sessionStorage).setItem('access_token', token);
};

export const removeToken = (): void => {
  localStorage.removeItem('access_token');
  sessionStorage.removeItem('access_token');
  localStorage.removeItem('user_meta');
  sessionStorage.removeItem('user_meta');
};

interface RequestOptions extends RequestInit {
  isFormData?: boolean;
  skipAuthRedirect?: boolean;
}

let hasNotifiedUnauthorized = false;

const handleUnauthorized = () => {
  if (hasNotifiedUnauthorized) return;
  hasNotifiedUnauthorized = true;
  removeToken();
  if (onUnauthorizedCallback) {
    onUnauthorizedCallback();
  }
  setTimeout(() => {
    hasNotifiedUnauthorized = false;
  }, 500);
};

const parseErrorDetail = async (response: Response): Promise<{ message: string | null; data: unknown }> => {
  let message: string | null = null;
  let data: unknown = null;

  try {
    data = await response.json();
    if (typeof data === 'object' && data !== null) {
      const dict = data as Record<string, unknown>;
      if (typeof dict.detail === 'string' && dict.detail.trim()) {
        message = dict.detail.trim();
      } else if (Array.isArray(dict.detail) && dict.detail.length > 0) {
        const firstErr = dict.detail[0];
        message = firstErr.msg
          ? `${firstErr.loc?.slice(-1)[0] || 'Field'}: ${firstErr.msg}`
          : 'Invalid input provided.';
      }
    }
  } catch {
    // Not a JSON response
  }

  return { message, data };
};

export async function request<T>(endpoint: string, options: RequestOptions = {}): Promise<T> {
  const { isFormData, skipAuthRedirect, ...fetchOptions } = options;
  const url = `${API_BASE_URL}${endpoint}`;
  const headers: Record<string, string> = {
    ...(fetchOptions.headers as Record<string, string>),
  };

  const token = skipAuthRedirect ? null : getToken();
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  if (!isFormData && !headers['Content-Type'] && fetchOptions.body && typeof fetchOptions.body === 'string') {
    headers['Content-Type'] = 'application/json';
  }

  try {
    const response = await fetch(url, {
      ...fetchOptions,
      headers,
    });

    if (response.status === 401) {
      if (!skipAuthRedirect && token) {
        handleUnauthorized();
        throw new ApiError('Your session has expired. Please log in again.', 401);
      }

      const { message, data } = await parseErrorDetail(response);
      throw new ApiError(message || 'Incorrect email or password.', 401, data);
    }

    if (response.status === 204) {
      return {} as T;
    }

    if (!response.ok) {
      const { message, data } = await parseErrorDetail(response);
      let errorMessage = message;

      if (!errorMessage) {
        if (response.status === 400) {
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
        } else {
          errorMessage = 'An unexpected error occurred.';
        }
      }

      throw new ApiError(errorMessage, response.status, data);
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
    if (token) {
      handleUnauthorized();
      throw new ApiError('Your session has expired. Please log in again.', 401);
    }
    throw new ApiError('Please sign in to download this file.', 401);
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
    if (token) {
      handleUnauthorized();
      throw new ApiError('Your session has expired. Please log in again.', 401);
    }
    throw new ApiError('Please sign in to view this file.', 401);
  }

  if (!response.ok) {
    throw new ApiError(errorMessage, response.status);
  }

  const blob = await response.blob();
  return URL.createObjectURL(new Blob([blob], { type: 'application/pdf' }));
}
