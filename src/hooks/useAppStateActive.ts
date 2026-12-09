import { useEffect, useState } from 'react';
import { AppState, type AppStateStatus } from 'react-native';

export const useAppStateActive = (): boolean => {
  const [active, setActive] = useState<boolean>(
    AppState.currentState === 'active',
  );

  useEffect(() => {
    const subscription = AppState.addEventListener(
      'change',
      (state: AppStateStatus) => setActive(state === 'active'),
    );
    return () => subscription.remove();
  }, []);

  return active;
};
