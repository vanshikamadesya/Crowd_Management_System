import { describe, expect, it, vi } from 'vitest';
import { loginApi } from './auth';
import { apiClient } from './client';

describe('loginApi', () => {
  it.each([
    [{ token: 't1' }, 't1'],
    [{ accessToken: 't2' }, 't2'],
    [{ jwt: 't3' }, 't3'],
    [{ data: { token: 't4' } }, 't4'],
  ])('reads the token from %j', async (data, expected) => {
    vi.spyOn(apiClient, 'post').mockResolvedValue({ data });
    const result = await loginApi({ email: 'test@test.com', password: 'x' });
    expect(result.token).toBe(expected);
    expect(result.user).toEqual({ email: 'test@test.com' });
  });

  it('uses the user returned by the API', async () => {
    vi.spyOn(apiClient, 'post').mockResolvedValue({
      data: { token: 't', user: { email: 'test@test.com', name: 'Test Account' } },
    });
    expect((await loginApi({ email: 'test@test.com', password: 'x' })).user.name).toBe('Test Account');
  });

  it('fails clearly when no token comes back', async () => {
    vi.spyOn(apiClient, 'post').mockResolvedValue({ data: { message: 'ok' } });
    await expect(loginApi({ email: 'a', password: 'b' })).rejects.toThrow(/no authentication token/);
  });
});
