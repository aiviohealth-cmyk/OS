const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";

const COMPOSITE_ID_REGEX = /^\d+:\d+$/;

export interface LoginResponse {
  accessToken: string;
  refreshToken: string;
  user: {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    role: string;
    tenantId: string;
    isDemoTenant?: boolean;
  };
}

export async function login(identifier: string, password: string): Promise<LoginResponse> {
  const body = COMPOSITE_ID_REGEX.test(identifier)
    ? { compositeId: identifier, password }
    : { email: identifier, password };

  let res: Response;
  try {
    res = await fetch(`${API_URL}/api/v1/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error("CONNECTION_ERROR");
  }

  if (res.status === 401) {
    throw new Error("INVALID_CREDENTIALS");
  }

  if (!res.ok) {
    throw new Error("LOGIN_FAILED");
  }

  return res.json() as Promise<LoginResponse>;
}
