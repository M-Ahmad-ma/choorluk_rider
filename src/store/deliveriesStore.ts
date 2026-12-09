import { create } from 'zustand';
import { deliveryService } from '../services/deliveryService';
import { summaryService } from '../services/summaryService';
import { ApiError } from '../services/http';
import { STORAGE_KEYS, storage } from '../lib/storage';
import type {
  Delivery,
  DeliveryStatus,
  FailReason,
  PendingDeliveryAction,
  RiderSummary,
} from '../types';

const isActiveStatus = (status: DeliveryStatus): boolean =>
  status === 'assigned' || status === 'picked_up';

const isFinishedStatus = (status: DeliveryStatus): boolean =>
  status === 'delivered' || status === 'failed' || status === 'cancelled';

const upsertIn = (list: Delivery[], delivery: Delivery): Delivery[] => {
  const exists = list.some(item => item.id === delivery.id);
  return exists
    ? list.map(item => (item.id === delivery.id ? delivery : item))
    : [delivery, ...list];
};

const messageOf = (error: unknown): string =>
  error instanceof Error ? error.message : 'Something went wrong.';

const persistPending = async (pending: PendingDeliveryAction[]): Promise<void> => {
  await storage.setItem(STORAGE_KEYS.pendingActions, JSON.stringify(pending));
};

let processingPending = false;

interface DeliveriesState {
  active: Delivery[];
  today: Delivery[];
  detail: Record<number, Delivery>;
  summary: RiderSummary | null;
  history: Delivery[];
  historyDate: string | null;
  pending: PendingDeliveryAction[];
  activeLoading: boolean;
  todayLoading: boolean;
  summaryLoading: boolean;
  detailLoadingId: number | null;
  historyLoading: boolean;
  lastSyncedAt: number | null;
  error: string | null;

  pollActive: () => Promise<Delivery[]>;
  fetchToday: () => Promise<void>;
  fetchSummary: () => Promise<void>;
  fetchDetail: (id: number) => Promise<Delivery>;
  fetchHistory: (date: string) => Promise<void>;
  refreshAll: () => Promise<void>;
  pickUp: (id: number) => Promise<Delivery>;
  deliver: (
    id: number,
    collected: number,
    idempotencyKey: string,
  ) => Promise<{ delivery: Delivery | null; queued: boolean }>;
  fail: (
    id: number,
    reason: FailReason,
    note: string | undefined,
    idempotencyKey: string,
  ) => Promise<{ queued: boolean }>;
  loadPending: () => Promise<void>;
  processPending: () => Promise<void>;
  isPending: (id: number) => boolean;
  upsert: (delivery: Delivery) => void;
  reset: () => void;
}

export const useDeliveriesStore = create<DeliveriesState>()((set, get) => ({
  active: [],
  today: [],
  detail: {},
  summary: null,
  history: [],
  historyDate: null,
  pending: [],
  activeLoading: false,
  todayLoading: false,
  summaryLoading: false,
  detailLoadingId: null,
  historyLoading: false,
  lastSyncedAt: null,
  error: null,

  pollActive: async () => {
    if (get().activeLoading) {
      return [];
    }
    const firstLoad = get().lastSyncedAt === null;
    const previousIds = new Set(get().active.map(delivery => delivery.id));
    set({ activeLoading: true });
    try {
      const next = await deliveryService.active();
      const fresh = firstLoad
        ? []
        : next.filter(delivery => !previousIds.has(delivery.id));
      set({
        active: next,
        activeLoading: false,
        lastSyncedAt: Date.now(),
        error: null,
      });
      return fresh;
    } catch (error) {
      set({ activeLoading: false, error: messageOf(error) });
      throw error;
    }
  },

  fetchToday: async () => {
    set({ todayLoading: true });
    try {
      const today = await deliveryService.today();
      set({ today, todayLoading: false });
    } catch (error) {
      set({ todayLoading: false, error: messageOf(error) });
    }
  },

  fetchSummary: async () => {
    set({ summaryLoading: true });
    try {
      const summary = await summaryService.get();
      set({ summary, summaryLoading: false });
    } catch (error) {
      set({ summaryLoading: false, error: messageOf(error) });
    }
  },

  fetchDetail: async id => {
    set({ detailLoadingId: id });
    try {
      const delivery = await deliveryService.detail(id);
      set(state => ({
        detail: { ...state.detail, [id]: delivery },
        detailLoadingId: null,
      }));
      return delivery;
    } catch (error) {
      set({ detailLoadingId: null, error: messageOf(error) });
      throw error;
    }
  },

  fetchHistory: async date => {
    set({ historyLoading: true, historyDate: date });
    try {
      const history = await summaryService.history(date);
      set({ history, historyLoading: false });
    } catch (error) {
      set({ historyLoading: false, error: messageOf(error) });
    }
  },

  refreshAll: async () => {
    await Promise.allSettled([
      get().pollActive(),
      get().fetchToday(),
      get().fetchSummary(),
    ]);
  },

  pickUp: async id => {
    const delivery = await deliveryService.pickedUp(id);
    get().upsert(delivery);
    return delivery;
  },

  deliver: async (id, collected, idempotencyKey) => {
    try {
      const delivery = await deliveryService.delivered(
        id,
        collected,
        idempotencyKey,
      );
      get().upsert(delivery);
      return { delivery, queued: false };
    } catch (error) {
      if (error instanceof ApiError && error.isNetworkError) {
        const action: PendingDeliveryAction = {
          id,
          kind: 'delivered',
          collected,
          idempotencyKey,
          createdAt: Date.now(),
        };
        const pending = [...get().pending, action];
        set({ pending });
        await persistPending(pending);
        return { delivery: null, queued: true };
      }
      throw error;
    }
  },

  fail: async (id, reason, note, idempotencyKey) => {
    try {
      const delivery = await deliveryService.failed(
        id,
        reason,
        note,
        idempotencyKey,
      );
      get().upsert(delivery);
      return { queued: false };
    } catch (error) {
      if (error instanceof ApiError && error.isNetworkError) {
        const action: PendingDeliveryAction = {
          id,
          kind: 'failed',
          reason,
          note,
          idempotencyKey,
          createdAt: Date.now(),
        };
        const pending = [...get().pending, action];
        set({ pending });
        await persistPending(pending);
        return { queued: true };
      }
      throw error;
    }
  },

  loadPending: async () => {
    const raw = await storage.getItem(STORAGE_KEYS.pendingActions);
    if (!raw) {
      return;
    }
    try {
      const parsed = JSON.parse(raw) as PendingDeliveryAction[];
      if (Array.isArray(parsed)) {
        set({ pending: parsed });
      }
    } catch {
      set({ pending: [] });
    }
  },

  processPending: async () => {
    if (processingPending || get().pending.length === 0) {
      return;
    }
    processingPending = true;
    try {
      for (const action of [...get().pending]) {
        try {
          const delivery =
            action.kind === 'delivered'
              ? await deliveryService.delivered(
                  action.id,
                  action.collected ?? 0,
                  action.idempotencyKey,
                )
              : await deliveryService.failed(
                  action.id,
                  action.reason ?? 'other',
                  action.note,
                  action.idempotencyKey,
                );
          get().upsert(delivery);
          const pending = get().pending.filter(
            item => item.idempotencyKey !== action.idempotencyKey,
          );
          set({ pending, error: null });
          await persistPending(pending);
        } catch (error) {
          if (error instanceof ApiError && error.isNetworkError) {
            break;
          }
          const pending = get().pending.filter(
            item => item.idempotencyKey !== action.idempotencyKey,
          );
          set({ pending, error: messageOf(error) });
          await persistPending(pending);

          if (error instanceof ApiError && error.data) {
            const maybeDelivery = error.data as Delivery;
            if (
              typeof maybeDelivery === 'object' &&
              maybeDelivery !== null &&
              typeof maybeDelivery.id === 'number'
            ) {
              get().upsert(maybeDelivery);
            }
          }
        }
      }
    } finally {
      processingPending = false;
    }
  },

  isPending: id => get().pending.some(action => action.id === id),

  upsert: delivery => {
    set(state => ({
      active: isActiveStatus(delivery.status)
        ? upsertIn(state.active, delivery)
        : state.active.filter(item => item.id !== delivery.id),
      today: isFinishedStatus(delivery.status)
        ? upsertIn(state.today, delivery)
        : state.today.filter(item => item.id !== delivery.id),
      detail: { ...state.detail, [delivery.id]: delivery },
    }));
  },

  reset: () => {
    set({
      active: [],
      today: [],
      detail: {},
      summary: null,
      history: [],
      historyDate: null,
      pending: [],
      activeLoading: false,
      todayLoading: false,
      summaryLoading: false,
      detailLoadingId: null,
      historyLoading: false,
      lastSyncedAt: null,
      error: null,
    });
    void persistPending([]);
  },
}));
