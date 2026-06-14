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
    roles: string[];
    tenantId: string;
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

export async function acceptInvite(
  email: string,
  token: string,
  newPassword: string
): Promise<{ email: string; tenantId: string; userId: string }> {
  let res: Response;
  try {
    res = await fetch(`${API_URL}/api/v1/auth/invite/accept`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, token, newPassword }),
    });
  } catch {
    throw new Error("CONNECTION_ERROR");
  }

  if (res.status === 400) {
    const data = (await res.json()) as { error?: string };
    if (data.error?.toLowerCase().includes("expired")) throw new Error("INVITE_EXPIRED");
    throw new Error("INVITE_INVALID");
  }

  if (!res.ok) {
    throw new Error("INVITE_INVALID");
  }

  return res.json() as Promise<{
    email: string;
    tenantId: string;
    userId: string;
  }>;
}

export async function forgotPassword(email: string): Promise<{ message: string }> {
  let res: Response;
  try {
    res = await fetch(`${API_URL}/api/v1/auth/forgot-password`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });
  } catch {
    throw new Error("CONNECTION_ERROR");
  }

  if (!res.ok) {
    throw new Error("REQUEST_FAILED");
  }

  return res.json() as Promise<{ message: string }>;
}

export async function resetPassword(
  token: string,
  newPassword: string
): Promise<{ message: string }> {
  let res: Response;
  try {
    res = await fetch(`${API_URL}/api/v1/auth/reset-password`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token, newPassword }),
    });
  } catch {
    throw new Error("CONNECTION_ERROR");
  }

  if (res.status === 400) {
    const data = (await res.json()) as { error?: string };
    if (data.error?.toLowerCase().includes("expired")) throw new Error("TOKEN_EXPIRED");
    throw new Error("TOKEN_INVALID");
  }

  if (!res.ok) {
    throw new Error("RESET_FAILED");
  }

  return res.json() as Promise<{ message: string }>;
}
