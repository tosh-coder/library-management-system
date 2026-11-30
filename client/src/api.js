const API_URL = import.meta.env.VITE_API_URL;

export async function apiRequest(endpoint, options = {}) {
  const response = await fetch(`${API_URL}${endpoint}`, options);

  if (!response.ok) {
    const error = new Error(
      `API request failed with status ${response.status}`
    );

    error.status = response.status;
    throw error;
  }

  return response.json();
}
