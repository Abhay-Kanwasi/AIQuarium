import axios from "axios";
import createAuthRefreshInterceptor from "axios-auth-refresh";

const API_BASE_URL = import.meta.env.VITE_BACKEND_URL || 'http://0.0.0.0:8000';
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
    const response = await axios.post(`${API_BASE_URL}/api/auth/google/`, {
      token: token
    });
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
  headers: {
    "Content-Type": "application/json",
  },
});

axiosService.interceptors.request.use((config) => {
  const { access } = JSON.parse(localStorage.getItem("auth"));

  if (access) {
    config.headers.Authorization = `Bearer ${ access }`;
  }
  return config;
});

axiosService.interceptors.response.use(
  (res) => Promise.resolve(res),
  (err) => Promise.reject(err)
);

const refreshAuthLogic = async (failedRequest) => {
    const { refresh } = JSON.parse(localStorage.getItem("auth"));

    const data = JSON.stringify({ refresh: refresh });
    return axios
        .post("/account/api/token/refresh/", data, {
            baseURL: getBaseURL(),
            headers: {
                "Content-Type": "application/json",
            },
        })
        .then((resp) => {
            const { access, refresh } = resp.data;
            failedRequest.response.config.headers["Authorization"] = "Bearer " + access;
            const { user } = JSON.parse(localStorage.getItem("auth"));
            localStorage.setItem("auth", JSON.stringify({access, refresh, user }));
        })
        .catch(() => {
            localStorage.removeItem("auth");
        });
};

createAuthRefreshInterceptor(axiosService, refreshAuthLogic);

export function fetcher(url) {
  return axiosService.get(url).then((res) => res.data);
}

export default axiosService;