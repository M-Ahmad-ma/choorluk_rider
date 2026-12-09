import { create } from 'zustand';
import type { LatLng } from '../types';

export type PermissionState = 'unknown' | 'granted' | 'denied';

interface LocationState {
  position: LatLng | null;
  accuracy: number | null;
  permission: PermissionState;
  lastSentAt: number | null;
  reset: () => void;
  setPosition: (position: LatLng, accuracy?: number | null) => void;
  setPermission: (permission: PermissionState) => void;
  setLastSentAt: (timestamp: number) => void;
}

export const useLocationStore = create<LocationState>()(set => ({
  position: null,
  accuracy: null,
  permission: 'unknown',
  lastSentAt: null,

  reset: () =>
    set({
      position: null,
      accuracy: null,
      permission: 'unknown',
      lastSentAt: null,
    }),

  setPosition: (position, accuracy = null) =>
    set({ position, accuracy }),

  setPermission: permission => set({ permission }),

  setLastSentAt: timestamp => set({ lastSentAt: timestamp }),
}));
