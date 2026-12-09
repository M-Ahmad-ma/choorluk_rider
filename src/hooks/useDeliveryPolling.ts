import { useEffect } from 'react';
import { AppState, Vibration } from 'react-native';
import { ACTIVE_POLL_MS } from '../config/env';
import { useDeliveriesStore } from '../store/deliveriesStore';
import { useToast } from '../components/ui';

export const useDeliveryPolling = (enabled: boolean): void => {
  const pollActive = useDeliveriesStore(state => state.pollActive);
  const fetchSummary = useDeliveriesStore(state => state.fetchSummary);
  const toast = useToast();

  useEffect(() => {
    if (!enabled) {
      return;
    }

    let alive = true;
    let timer: ReturnType<typeof setTimeout> | null = null;
    let failures = 0;
    let ticks = 0;

    const schedule = (delay: number) => {
      timer = setTimeout(run, delay);
    };

    const run = async () => {
      if (!alive) {
        return;
      }

      try {
        const fresh = await pollActive();
        if (alive && fresh.length > 0) {
          Vibration.vibrate(220);
          toast(
            fresh.length === 1
              ? `New delivery #${fresh[0].bill_no}`
              : `${fresh.length} new deliveries`,
            'info',
          );
        }
        failures = 0;
        if (ticks % 2 === 0) {
          void fetchSummary();
        }
        ticks += 1;
      } catch {
        failures = Math.min(failures + 1, 3);
      }

      if (alive) {
        const delay =
          failures === 0
            ? ACTIVE_POLL_MS
            : Math.min(60000, ACTIVE_POLL_MS * 2 ** failures);
        schedule(delay);
      }
    };

    void run();

    const subscription = AppState.addEventListener('change', state => {
      if (state === 'active' && alive) {
        if (timer) {
          clearTimeout(timer);
        }
        void run();
      }
    });

    return () => {
      alive = false;
      if (timer) {
        clearTimeout(timer);
      }
      subscription.remove();
    };
  }, [enabled, pollActive, fetchSummary, toast]);
};
