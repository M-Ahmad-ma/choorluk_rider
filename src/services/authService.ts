import { apiRequest } from './http';
import type { PairResponse, Rider } from '../types';

export interface PairInput {
  phone: string;
  code: string;
  deviceName?: string;
}

export const authService = {
  pair(input: PairInput): Promise<PairResponse> {
    return apiRequest<PairResponse>('/pair', {
      method: 'POST',
      body: {
        phone: input.phone,
        code: input.code,
        device_name: input.deviceName,
      },
    });
  },

  me(): Promise<Rider> {
    return apiRequest<Rider>('/me');
  },

  logout(): Promise<{ ok: boolean }> {
    return apiRequest<{ ok: boolean }>('/logout', { method: 'POST' });
  },
};
