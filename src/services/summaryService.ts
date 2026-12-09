import { apiRequest } from './http';
import type { Delivery, RiderSummary } from '../types';

export const summaryService = {
  get(): Promise<RiderSummary> {
    return apiRequest<RiderSummary>('/summary');
  },

  history(date: string): Promise<Delivery[]> {
    return apiRequest<Delivery[]>(`/history?date=${encodeURIComponent(date)}`);
  },
};
