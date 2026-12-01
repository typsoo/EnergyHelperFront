import type {
  ApiProblemDetail,
  ChargerDto,
  DailyEnergyMixDto,
  OptimalWindowDto,
  ReservationDto,
  ReservationRequest,
  ReservationsFilter,
} from "./types";

const rawBaseUrl =
  import.meta.env.VITE_API_URL?.trim() || "http://localhost:8080";
export const API_BASE_URL = rawBaseUrl.replace(/\/+$/, "");

export class ApiError extends Error {
  readonly status: number;
  readonly problem: ApiProblemDetail;

  constructor(status: number, problem: ApiProblemDetail) {
    const message = problem.errors?.length
      ? problem.errors.join(", ")
      : problem.detail || problem.title || `HTTP ${status} error`;
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.problem = problem;
  }

  get isTimeSlotOverlap(): boolean {
    return this.status === 409 || this.problem.reason === "TIME_SLOT_OVERLAP";
  }

  get isServiceUnavailable(): boolean {
    return this.status === 503;
  }

  get isValidationError(): boolean {
    return this.status === 400;
  }
}

export function getUserErrorMessage(
  error: unknown,
  fallback = "Something went wrong. Please try again.",
): string {
  if (error instanceof ApiError) {
    return error.message;
  }
  if (error instanceof TypeError) {
    return "Cannot reach the EnergyHelper backend. Check that the API server is running.";
  }
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return fallback;
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: {
      Accept: "application/json, application/problem+json",
      ...(init?.body ? { "Content-Type": "application/json" } : {}),
      ...init?.headers,
    },
  });

  if (!response.ok) {
    const problem: ApiProblemDetail = await response.json().catch(() => ({
      type: "about:blank",
      title: response.statusText || "Request Failed",
      status: response.status,
      detail: `HTTP ${response.status} error`,
    }));
    throw new ApiError(response.status, problem);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

export interface RequestOptions {
  signal?: AbortSignal;
}

export const energyHelperApi = {
  getEnergyMix: (options?: RequestOptions) =>
    request<DailyEnergyMixDto[]>("/api/v1/energy-mix", {
      signal: options?.signal,
    }),

  getOptimalWindow: (hours: number, options?: RequestOptions) =>
    request<OptimalWindowDto>(
      `/api/v1/energy-mix/optimal-window?hours=${hours}`,
      {
        signal: options?.signal,
      },
    ),

  getChargers: (options?: RequestOptions) =>
    request<ChargerDto[]>("/api/v1/chargers", { signal: options?.signal }),

  getReservations: (filters?: ReservationsFilter, options?: RequestOptions) => {
    const params = new URLSearchParams();
    if (filters?.chargerId != null)
      params.set("chargerId", String(filters.chargerId));
    if (filters?.from) params.set("from", filters.from);
    if (filters?.to) params.set("to", filters.to);
    const query = params.toString();
    return request<ReservationDto[]>(
      `/api/v1/reservations${query ? `?${query}` : ""}`,
      {
        signal: options?.signal,
      },
    );
  },

  createReservation: (payload: ReservationRequest) =>
    request<ReservationDto>("/api/v1/reservations", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  cancelReservation: (id: number) =>
    request<void>(`/api/v1/reservations/${id}`, {
      method: "DELETE",
    }),
};
