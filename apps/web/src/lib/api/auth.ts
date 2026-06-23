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

export async function requestPasswordReset(email: string): Promise<{ message: string }> {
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
  email: string,
  newPassword: string
): Promise<{ userId: string; email: string; message: string }> {
  let res: Response;
  try {
    res = await fetch(`${API_URL}/api/v1/auth/reset-password`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token, email, newPassword }),
    });
  } catch {
    throw new Error("CONNECTION_ERROR");
  }

  if (!res.ok) {
    throw new Error("INVALID_TOKEN");
  }

  return res.json() as Promise<{ userId: string; email: string; message: string }>;
}

export async function generateResetCode(
  userId: string
): Promise<{ code: string; expiresAt: string }> {
  let res: Response;
  try {
    res = await fetch(`${API_URL}/api/v1/auth/reset-code/generate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId }),
    });
  } catch {
    throw new Error("CONNECTION_ERROR");
  }

  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    if (res.status === 403) throw new Error("FORBIDDEN");
    if (data.error) throw new Error(data.error);
    throw new Error("GENERATE_FAILED");
  }

  return res.json() as Promise<{ code: string; expiresAt: string }>;
}

export async function verifyResetCode(
  code: string
): Promise<{ resetToken: string; email: string }> {
  let res: Response;
  try {
    res = await fetch(`${API_URL}/api/v1/auth/reset-code/verify`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code }),
    });
  } catch {
    throw new Error("CONNECTION_ERROR");
  }

  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    if (res.status === 404) throw new Error("CODE_NOT_FOUND");
    if (res.status === 410) throw new Error("CODE_EXPIRED");
    if (res.status === 409) throw new Error("CODE_ALREADY_USED");
    throw new Error(data.error || "VERIFY_FAILED");
  }

  return res.json() as Promise<{ resetToken: string; email: string }>;
}
