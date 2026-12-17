/**
 * FaceAttend Authentication Service
 * Handles production communication with the attendance backend authentication API.
 */

const DEFAULT_API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/auth/login';

export const authService = {
  /**
   * Retrieves the current API Base URL (with user override support)
   */
  getApiUrl: () => {
    return localStorage.getItem('faceattend_api_url') || DEFAULT_API_URL;
  },

  /**
   * Retrieves the base API URL (e.g. http://localhost:5000/api)
   */
  getApiBase: () => {
    const loginUrl = authService.getApiUrl();
    return loginUrl.replace(/\/auth\/login\/?$/, '').replace(/\/+$/, '');
  },

  /**
   * Retrieves active backend session token
   */
  getToken: () => {
    return sessionStorage.getItem('faceattend_auth_token') || localStorage.getItem('faceattend_auth_token') || null;
  },

  /**
   * Clears stored session tokens
   */
  clearToken: () => {
    sessionStorage.removeItem('faceattend_auth_token');
    localStorage.removeItem('faceattend_auth_token');
  },

  /**
   * Verifies current session token with backend
   */
  verifySession: async () => {
    const token = authService.getToken();
    if (!token) return { authenticated: false, user: null };
    try {
      const res = await fetch(`${authService.getApiBase()}/auth/verify`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        authService.clearToken();
        return { authenticated: false, user: null };
      }
      const data = await res.json();
      return { authenticated: Boolean(data.authenticated), user: data.user || null };
    } catch {
      return { authenticated: false, user: null };
    }
  },

  /**
   * Logs out from backend and clears local session token
   */
  logout: async () => {
    const token = authService.getToken();
    try {
      if (token) {
        await fetch(`${authService.getApiBase()}/auth/logout`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
        });
      }
    } catch {
      // Ignore network errors during logout
    } finally {
      authService.clearToken();
    }
  },

  /**
   * Updates the configured API URL
   */
  setApiUrl: (url) => {
    if (url && url.trim()) {
      localStorage.setItem('faceattend_api_url', url.trim());
    } else {
      localStorage.removeItem('faceattend_api_url');
    }
  },

  /**
   * Authenticates user against backend authentication endpoint
   * Does NOT fake authentication or hardcode login success.
   *
   * @param {Object} credentials
   * @param {string} credentials.email
   * @param {string} credentials.password
   * @param {string} credentials.role - 'operator' | 'admin'
   * @param {boolean} credentials.rememberMe
   */
  login: async ({ email, password, role = 'operator', rememberMe = false }) => {
    const apiUrl = authService.getApiUrl();

    // Setup abort controller for timeout (8 seconds)
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 8000);

    try {
      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        body: JSON.stringify({
          email: email.trim(),
          password: password,
          role: role,
        }),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      let data;
      try {
        data = await response.json();
      } catch {
        data = { message: response.statusText || 'Unexpected server response' };
      }

      if (response.ok) {
        // Legitimate backend login success
        if (rememberMe) {
          localStorage.setItem('faceattend_remembered_email', email.trim());
          if (data.token) {
            localStorage.setItem('faceattend_auth_token', data.token);
          }
        } else {
          localStorage.removeItem('faceattend_remembered_email');
          if (data.token) {
            sessionStorage.setItem('faceattend_auth_token', data.token);
          }
        }

        return {
          success: true,
          data: data,
          user: data.user || { email, role },
        };
      } else {
        // Backend returned an error response (e.g. 401 Unauthorized, 403 Forbidden, 400 Bad Request)
        const errorMessage =
          data.error ||
          data.message ||
          (response.status === 401
            ? 'Invalid email or password. Please verify your credentials.'
            : response.status === 403
            ? 'Access denied. Your account does not have sufficient privileges.'
            : `Authentication failed (Status ${response.status}).`);

        return {
          success: false,
          error: errorMessage,
          statusCode: response.status,
        };
      }
    } catch (err) {
      clearTimeout(timeoutId);

      // Network unreachable, CORS, or server not running
      const isTimeout = err.name === 'AbortError';
      const errorMsg = isTimeout
        ? `Connection to authentication service timed out (${apiUrl}).`
        : `Could not reach authentication server at ${apiUrl}. Please ensure your backend API server is running.`;

      return {
        success: false,
        isNetworkError: true,
        error: errorMsg,
        details: err.message,
      };
    }
  },

  /**
   * Optional health check for checking backend connectivity
   */
  checkConnection: async () => {
    const apiUrl = authService.getApiUrl();
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 3500);

      const res = await fetch(apiUrl, {
        method: 'OPTIONS',
        signal: controller.signal,
      }).catch(async () => {
        // Fallback to GET ping
        return await fetch(apiUrl, { method: 'GET', signal: controller.signal });
      });

      clearTimeout(timeoutId);
      return res.status < 500;
    } catch {
      return false;
    }
  },

  /**
   * Sends password reset request to backend
   */
  requestPasswordReset: async (email) => {
    const baseUrl = authService.getApiUrl().replace(/\/login\/?$/, '/forgot-password');
    try {
      const response = await fetch(baseUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim() }),
      });
      const data = await response.json().catch(() => ({}));
      if (response.ok) {
        return { success: true, message: data.message || 'Password reset link sent to your registered email.' };
      }
      return { success: false, error: data.message || 'Unable to process password reset request.' };
    } catch {
      return {
        success: false,
        isNetworkError: true,
        error: `Could not reach password reset service at ${baseUrl}.`,
      };
    }
  },
};
