const API_URL = import.meta.env.VITE_API_URL;

export function authHeaders() {
  const token = localStorage.getItem('token');

  return token
    ? { Authorization: `Bearer ${token}` }
    : {};
}

export async function apiRequest(endpoint, options = {}) {
  const response = await fetch(`${API_URL}${endpoint}`, options);

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    let message = `API request failed with status ${response.status}`;

    if (Array.isArray(data?.message)) {
      message = data.message.join(', ');
    } else if (data?.message) {
      message = data.message;
    } else if (data?.error) {
      message = data.error;
    }

    const error = new Error(message);
    error.status = response.status;

    throw error;
  }

  return data;
}
