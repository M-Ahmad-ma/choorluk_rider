import { apiRequest } from './http';
import type { LatLng } from '../types';

export const shiftService = {
  setDuty(onDuty: boolean): Promise<{ on_duty: boolean }> {
    return apiRequest<{ on_duty: boolean }>('/duty', {
      method: 'POST',
      body: { on_duty: onDuty },
    });
  },

  sendLocation(
    position: LatLng,
    accuracy?: number | null,
  ): Promise<{ ok: boolean }> {
    return apiRequest<{ ok: boolean }>('/location', {
      method: 'POST',
      body: {
        lat: position.latitude,
        lng: position.longitude,
        accuracy:
          typeof accuracy === 'number' ? Math.round(accuracy) : undefined,
      },
    });
  },
};
