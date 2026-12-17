import type { LoginRequest, LoginResponse, LoginResult } from '../types/api';
import { apiClient } from './client';

function resolveToken(data: LoginResponse): string | null {
  const candidates = [
    data.token,
    data.accessToken,
    data.jwt,
    data.data?.token,
    data.data?.accessToken,
  ];
  for (const candidate of candidates) {
    if (typeof candidate === 'string' && candidate.trim().length > 0) {
      return candidate;
    }
  }
  return null;
}

export async function loginApi(payload: LoginRequest): Promise<LoginResult> {
  const response = await apiClient.post<LoginResponse>('/auth/login', payload);
  const token = resolveToken(response.data);

  if (!token) {
    throw new Error('Login succeeded but no authentication token was returned.');
  }

  const user = response.data.user ??
    response.data.data?.user ?? {
      email: payload.email,
    };

  return { token, user };
}
