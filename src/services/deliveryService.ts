import { apiRequest } from './http';
import type { Delivery, FailReason } from '../types';

const withStatus = (status: 'active' | 'today', restaurant?: string): string => {
  const query = `status=${status}`;
  return restaurant
    ? `${query}&restaurant=${encodeURIComponent(restaurant)}`
    : query;
};

export const deliveryService = {
  active(restaurant?: string): Promise<Delivery[]> {
    return apiRequest<Delivery[]>(`/deliveries?${withStatus('active', restaurant)}`);
  },

  today(restaurant?: string): Promise<Delivery[]> {
    return apiRequest<Delivery[]>(`/deliveries?${withStatus('today', restaurant)}`);
  },

  detail(id: number): Promise<Delivery> {
    return apiRequest<Delivery>(`/deliveries/${id}`);
  },

  pickedUp(id: number): Promise<Delivery> {
    return apiRequest<Delivery>(`/deliveries/${id}/picked-up`, {
      method: 'POST',
    });
  },

  delivered(
    id: number,
    collected: number,
    idempotencyKey: string,
  ): Promise<Delivery> {
    return apiRequest<Delivery>(`/deliveries/${id}/delivered`, {
      method: 'POST',
      body: {
        collected,
        idempotency_key: idempotencyKey,
      },
    });
  },

  failed(
    id: number,
    reason: FailReason,
    note: string | undefined,
    idempotencyKey: string,
  ): Promise<Delivery> {
    return apiRequest<Delivery>(`/deliveries/${id}/failed`, {
      method: 'POST',
      body: {
        reason,
        ...(note ? { note } : {}),
        idempotency_key: idempotencyKey,
      },
    });
  },
};
