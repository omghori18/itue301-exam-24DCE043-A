const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5001/api/v1";

export const TOKEN_STORAGE_KEY = "swiftparcel_token";
export const USER_STORAGE_KEY = "swiftparcel_user";

let unauthorizedHandler = null;

export const setUnauthorizedHandler = (handler) => {
  unauthorizedHandler = handler;
};

export class ApiError extends Error {
  constructor(message, status, data = null) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.data = data;
  }
}

export const apiRequest = async (endpoint, options = {}) => {
  const { auth = true, headers = {}, ...rest } = options;
  const token = auth ? sessionStorage.getItem(TOKEN_STORAGE_KEY) : null;

  const requestHeaders = {
    "Content-Type": "application/json",
    ...headers,
  };

  if (auth && token) {
    requestHeaders.Authorization = `Bearer ${token}`;
  }

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...rest,
      headers: requestHeaders,
    });
  } catch {
    throw new ApiError(
      "Unable to reach the SwiftParcel server. Please check that the backend is running.",
      0
    );
  }

  let payload = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (response.status === 401 && auth && token) {
    if (typeof unauthorizedHandler === "function") {
      unauthorizedHandler();
    }
    throw new ApiError(
      payload?.message || "Your session has expired. Please log in again.",
      401,
      payload
    );
  }

  if (!response.ok || payload?.success === false) {
    throw new ApiError(
      payload?.message || `Request failed with status ${response.status}`,
      response.status,
      payload
    );
  }

  return payload;
};
