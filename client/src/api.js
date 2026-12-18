const API_URL = "http://localhost:5000";

export async function apiRequest(endpoint, method = "GET", data = null) {
  const response = await fetch(`${API_URL}${endpoint}`, {
    method: method,
    headers: {
      "Content-Type": "application/json"
    },
    credentials: "include",
    body: data ? JSON.stringify(data) : undefined
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || "Something went wrong");
  }

  return result;
}