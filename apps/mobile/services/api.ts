import type {
  CreateTodoInput,
  UpdateTodoInput,
  TodoResponse,
} from "@todos/schema";
import { logger } from "../utils/logger";

const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL || "http://localhost:3001";

export interface ApiResponse<T> {
  success: boolean;
  data: T;
}

export class ApiError extends Error {
  constructor(
    message: string,
    public statusCode: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

/**
 * Make an API request with fetch.
 * Handles JSON serialization, error parsing, and request logging.
 */
export async function apiRequest<T>(
  endpoint: string,
  options: RequestInit = {},
): Promise<T> {
  const url = `${API_BASE_URL}${endpoint}`;
  const method = options.method || "GET";
  const startTime = Date.now();

  logger.api(method, endpoint);

  try {
    const response = await fetch(url, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...(options.headers as Record<string, string>),
      },
    });

    const duration = Date.now() - startTime;

    // Parse defensively: error responses from proxies/gateways are often
    // non-JSON (HTML, empty body). A failed parse must not bypass the
    // ApiError path below and lose the HTTP status.
    let json: unknown = null;
    try {
      json = await response.json();
    } catch {
      json = null;
    }

    const errorBody = json as { error?: { message?: string } | string } | null;

    if (!response.ok) {
      const errorMessage =
        (typeof errorBody?.error === "object"
          ? errorBody.error?.message
          : errorBody?.error) ||
        `Request failed with status ${response.status}`;
      logger.logError("API request failed", new Error(errorMessage), {
        method,
        endpoint,
        status: response.status,
        duration,
      });
      throw new ApiError(errorMessage, response.status);
    }

    logger.api(method, endpoint, response.status, duration);
    if (json === null) {
      throw new ApiError(
        `Expected JSON response but got an empty or invalid body (status ${response.status})`,
        response.status,
      );
    }
    return (json as ApiResponse<T>).data;
  } catch (error) {
    if (error instanceof ApiError) throw error;

    const duration = Date.now() - startTime;
    if (error instanceof TypeError) {
      logger.logError("Network error - is the server running?", error, {
        method,
        endpoint,
        duration,
        apiUrl: API_BASE_URL,
      });
    }
    throw error;
  }
}

export const todoApi = {
  getAll: (): Promise<TodoResponse[]> =>
    apiRequest<TodoResponse[]>("/api/todos"),

  getById: (id: string): Promise<TodoResponse> =>
    apiRequest<TodoResponse>(`/api/todos/${id}`),

  create: (data: CreateTodoInput): Promise<TodoResponse> =>
    apiRequest<TodoResponse>("/api/todos", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  update: (id: string, data: UpdateTodoInput): Promise<TodoResponse> =>
    apiRequest<TodoResponse>(`/api/todos/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),

  toggle: (id: string): Promise<TodoResponse> =>
    apiRequest<TodoResponse>(`/api/todos/${id}/toggle`, {
      method: "PATCH",
    }),

  delete: (id: string): Promise<void> =>
    apiRequest<void>(`/api/todos/${id}`, {
      method: "DELETE",
    }),
};
