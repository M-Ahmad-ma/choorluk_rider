import { create } from 'zustand';
import { configureHttp } from '../services/http';
import { authService } from '../services/authService';
import { shiftService } from '../services/shiftService';
import { clearLegacySession } from '../lib/storage';
import {
  clearToken,
  readToken,
  saveToken,
} from '../lib/secureToken';
import type { PairResponse, Rider } from '../types';

export type AuthStatus = 'booting' | 'signed_out' | 'signed_in' | 'offline';

interface AuthState {
  token: string | null;
  rider: Rider | null;
  status: AuthStatus;
  busy: boolean;
  error: string | null;
  sessionWarning: string | null;
  bootstrap: () => Promise<void>;
  retryBootstrap: () => Promise<void>;
  pair: (phone: string, code: string, deviceName?: string) => Promise<PairResponse>;
  addRestaurant: (
    phone: string,
    code: string,
    deviceName?: string,
  ) => Promise<string>;
  logout: () => Promise<void>;
  clearSession: () => Promise<void>;
  refreshMe: () => Promise<void>;
  setDuty: (onDuty: boolean) => Promise<void>;
  setOnDuty: (onDuty: boolean) => void;
}

const messageOf = (error: unknown): string =>
  error instanceof Error ? error.message : 'Something went wrong.';

let bootstrapInFlight: Promise<void> | null = null;

export const useAuthStore = create<AuthState>()((set, get) => ({
  token: null,
  rider: null,
  status: 'booting',
  busy: false,
  error: null,
  sessionWarning: null,

  bootstrap: async () => {
    if (bootstrapInFlight) {
      return bootstrapInFlight;
    }

    bootstrapInFlight = (async () => {
      set({ status: 'booting', error: null });
      await clearLegacySession();

      let token: string | null = null;
      try {
        token = await readToken();
      } catch {
        token = null;
      }

      if (!token) {
        set({ token: null, rider: null, status: 'signed_out', sessionWarning: null });
        return;
      }

      set({ token, status: 'booting' });
      try {
        const rider = await authService.me();
        set({ rider, status: 'signed_in', error: null });
      } catch (error) {
        if (
          error instanceof Error &&
          'status' in error &&
          (error as { status?: number }).status === 401
        ) {
          await clearToken();
          set({ token: null, rider: null, status: 'signed_out', sessionWarning: null });
          return;
        }
        set({
          status: 'offline',
          error: messageOf(error),
        });
      }
    })();

    try {
      await bootstrapInFlight;
    } finally {
      bootstrapInFlight = null;
    }
  },

  retryBootstrap: async () => {
    await get().bootstrap();
  },

  pair: async (phone, code, deviceName) => {
    set({ busy: true, error: null });
    try {
      const response = await authService.pair({ phone, code, deviceName });
      let sessionWarning: string | null = null;
      if (response.token) {
        try {
          await saveToken(response.token);
        } catch {
          sessionWarning =
            'Secure storage is unavailable in this build. This session will end when the app closes — rebuild the app after installing native dependencies.';
        }
        set({ token: response.token });
      } else if (!get().token) {
        throw new Error(
          'Pairing did not return a token. Ask the restaurant for a new code.',
        );
      }
      set({
        rider: response.rider,
        status: 'signed_in',
        error: null,
        sessionWarning,
      });
      return response;
    } catch (error) {
      set({ error: messageOf(error) });
      throw error;
    } finally {
      set({ busy: false });
    }
  },

  addRestaurant: async (phone, code, deviceName) => {
    set({ busy: true, error: null });
    try {
      const response = await authService.pair({ phone, code, deviceName });
      // Adding a restaurant returns token: null; never overwrite the session.
      set({ rider: response.rider, error: null });
      return response.restaurant.name;
    } catch (error) {
      set({ error: messageOf(error) });
      throw error;
    } finally {
      set({ busy: false });
    }
  },

  logout: async () => {
    const rider = get().rider;
    set({ busy: true });
    try {
      if (rider?.on_duty) {
        await shiftService.setDuty(false).catch(() => undefined);
      }
      await authService.logout().catch(() => undefined);
    } finally {
      await clearToken();
      set({
        token: null,
        rider: null,
        status: 'signed_out',
        busy: false,
        error: null,
        sessionWarning: null,
      });
    }
  },

  clearSession: async () => {
    if (get().status === 'signed_out') {
      return;
    }
    await clearToken();
    set({
      token: null,
      rider: null,
      status: 'signed_out',
      error: null,
      sessionWarning: null,
    });
  },

  refreshMe: async () => {
    try {
      const rider = await authService.me();
      set({ rider, status: 'signed_in', error: null });
    } catch (error) {
      if (
        error instanceof Error &&
        'status' in error &&
        (error as { status?: number }).status === 401
      ) {
        await get().clearSession();
        return;
      }
      throw error;
    }
  },

  setDuty: async onDuty => {
    const rider = await shiftService.setDuty(onDuty);
    set(state => ({
      rider: state.rider
        ? { ...state.rider, on_duty: rider.on_duty }
        : state.rider,
    }));
  },

  setOnDuty: onDuty => {
    set(state => ({
      rider: state.rider
        ? { ...state.rider, on_duty: onDuty }
        : state.rider,
    }));
  },
}));

configureHttp({
  getToken: () => useAuthStore.getState().token,
  onUnauthorized: () => {
    void useAuthStore.getState().clearSession();
  },
});

export const selectIsSignedIn = (state: AuthState): boolean =>
  state.status === 'signed_in' && Boolean(state.token);
