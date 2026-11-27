import axios from "axios";

const ACCESS_PASSWORD_KEY = "vehicle_lookup_access_password";

export const getStoredAccessPassword = () => {
  try {
    return sessionStorage.getItem(ACCESS_PASSWORD_KEY) || "";
  } catch {
    return "";
  }
};

export const setStoredAccessPassword = (password) => {
  try {
    if (password) {
      sessionStorage.setItem(ACCESS_PASSWORD_KEY, password);
    } else {
      sessionStorage.removeItem(ACCESS_PASSWORD_KEY);
    }
  } catch {
    // Ignore storage errors
  }
};

// Create Axios client instance using relative /api path in production
const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || "/api",
  headers: {
    "Content-Type": "application/json"
  },
  timeout: 15000
});

// Request interceptor attaches access password if present
api.interceptors.request.use(
  (config) => {
    const password = getStoredAccessPassword();
    if (password) {
      config.headers["X-Access-Password"] = password;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor unwraps data and standardizes errors
api.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const customError = {
      message:
        error.response?.data?.message ||
        error.message ||
        "Unable to connect to the server.",
      status: error.response?.status,
      data: error.response?.data
    };
    return Promise.reject(customError);
  }
);

export default api;
