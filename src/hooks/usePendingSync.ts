import { useEffect } from 'react';
import { AppState } from 'react-native';
import NetInfo from '@react-native-community/netinfo';
import { useDeliveriesStore } from '../store/deliveriesStore';

export const usePendingSync = (enabled: boolean): void => {
  const loadPending = useDeliveriesStore(state => state.loadPending);
  const processPending = useDeliveriesStore(state => state.processPending);
  const pendingCount = useDeliveriesStore(state => state.pending.length);

  useEffect(() => {
    if (!enabled) {
      return;
    }

    void loadPending().then(() => processPending());

    const netSubscription = NetInfo.addEventListener(state => {
      if (state.isConnected) {
        void processPending();
      }
    });

    const appSubscription = AppState.addEventListener('change', state => {
      if (state === 'active') {
        void processPending();
      }
    });

    return () => {
      netSubscription();
      appSubscription.remove();
    };
  }, [enabled, loadPending, processPending]);

  useEffect(() => {
    if (!enabled || pendingCount === 0) {
      return;
    }
    const timer = setInterval(() => {
      void processPending();
    }, 30000);
    return () => clearInterval(timer);
  }, [enabled, pendingCount, processPending]);
};
