import { getApiBaseUrl, withSarprasPrefix } from "./apiBaseUrl";

const BASE_URL = getApiBaseUrl();
const AUTH_LAST_ACTIVITY_KEY = "auth_last_activity";

const joinUrl = (base, path) => {
  const cleanBase = String(base || "").replace(/\/$/, "");
  const cleanPath = withSarprasPrefix(path);
  return `${cleanBase}${cleanPath}`;
};

const appendParams = (url, params = {}) => {
  const entries = Object.entries(params || {}).filter(
    ([, value]) => value !== undefined && value !== null && value !== ""
  );

  if (!entries.length) return url;

  const query = new URLSearchParams(
    entries.map(([key, value]) => [key, String(value)])
  ).toString();

  return `${url}${url.includes("?") ? "&" : "?"}${query}`;
};

const parseResponseBody = async (response, responseType) => {
  if (responseType === "blob") return response.blob();

  const text = await response.text();

  if (!text) return null;

  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
};

const makeError = (response, data, config) => {
  const error = new Error(data?.message || response.statusText || "Request gagal");
  error.response = { status: response.status, data };
  error.config = config;
  return error;
};

const request = async (method, path, payload, options = {}) => {
  const config = { method, url: path, ...options };
  const url = appendParams(joinUrl(BASE_URL, path), options.params);

  const headers = {
    Accept: "application/json",
    ...(options.headers || {}),
  };

  const token = localStorage.getItem("token") || localStorage.getItem("access_token");

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const isFormData = typeof FormData !== "undefined" && payload instanceof FormData;
  let body;

  if (payload !== undefined && payload !== null && method !== "GET") {
    if (isFormData) {
      body = payload;
      delete headers["Content-Type"];
      delete headers["content-type"];
    } else {
      headers["Content-Type"] = headers["Content-Type"] || "application/json";
      body = JSON.stringify(payload);
    }
  }

  const response = await fetch(url, {
    method,
    headers,
    body,
  });

  const data = await parseResponseBody(response, options.responseType);

  if (!response.ok) {
    if (response.status === 401) {
      localStorage.removeItem("access_token");
      localStorage.removeItem("token");
      localStorage.removeItem("token_type");
      localStorage.removeItem(AUTH_LAST_ACTIVITY_KEY);

      const requestUrl = String(path || "");

      if (!requestUrl.includes("/auth/logout")) {
        window.dispatchEvent(new CustomEvent("auth:expired"));
      }
    }

    throw makeError(response, data, config);
  }

  if (token) {
    localStorage.setItem(AUTH_LAST_ACTIVITY_KEY, String(Date.now()));
  }

  return {
    data,
    status: response.status,
    headers: response.headers,
    config,
  };
};

const api = {
  get: (path, options = {}) => request("GET", path, undefined, options),
  post: (path, payload, options = {}) => request("POST", path, payload, options),
  put: (path, payload, options = {}) => request("PUT", path, payload, options),
  delete: (path, options = {}) => request("DELETE", path, options.data, options),
};

export default api;