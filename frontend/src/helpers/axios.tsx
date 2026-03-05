import axios from 'axios';
import createAuthRefreshInterceptor from 'axios-auth-refresh';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

export function getBaseURL() {
  return API_BASE_URL;
}

export interface GoogleLoginResponse {
  access: string;
  refresh: string;
  user: {
    id: number;
    email: string;
    first_name: string;
    last_name: string;
  };
}

export const googleLogin = async (token: string): Promise<GoogleLoginResponse> => {
  try {
    const response = await axios.post(`${API_BASE_URL}/account/api/auth/google/`, { token });
    return response.data;
  } catch (error) {
    if (axios.isAxiosError(error) && error.response) {
      throw new Error(error.response.data.error?.[0] || 'Google login failed');
    }
    throw new Error('Network error occurred');
  }
};

const axiosService = axios.create({
  baseURL: getBaseURL(),
  headers: { 'Content-Type': 'application/json' },
});

axiosService.interceptors.request.use((config) => {
  try {
    const auth = JSON.parse(localStorage.getItem('auth') || 'null');
    if (auth?.access) {
      config.headers.Authorization = `Bearer ${auth.access}`;
    }
  } catch {
    // ignore malformed auth
  }
  return config;
});

axiosService.interceptors.response.use(
  (res) => Promise.resolve(res),
  (err) => Promise.reject(err),
);

const refreshAuthLogic = async (failedRequest: any) => {
  try {
    const auth = JSON.parse(localStorage.getItem('auth') || 'null');
    if (!auth?.refresh) throw new Error('No refresh token');

    const resp = await axios.post(
      '/account/api/token/refresh/',
      { refresh: auth.refresh },
      { baseURL: getBaseURL(), headers: { 'Content-Type': 'application/json' } },
    );
    const { access, refresh } = resp.data;
    failedRequest.response.config.headers['Authorization'] = `Bearer ${access}`;
    localStorage.setItem('auth', JSON.stringify({ access, refresh, user: auth.user }));
  } catch {
    localStorage.removeItem('auth');
  }
};

createAuthRefreshInterceptor(axiosService, refreshAuthLogic);

export function fetcher<T = any>(url: string): Promise<T> {
  return axiosService.get(url).then((res) => res.data);
}

export default axiosService;
