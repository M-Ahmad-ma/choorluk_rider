import { useEffect } from 'react';
import { PermissionsAndroid, Platform } from 'react-native';
import Geolocation, {
  type GeolocationOptions,
} from '@react-native-community/geolocation';
import {
  LOCATION_INTERVAL_MS,
  LOCATION_MIN_AGE_MS,
} from '../config/env';
import { shiftService } from '../services/shiftService';
import { ApiError } from '../services/http';
import { useLocationStore } from '../store/locationStore';

Geolocation.setRNConfiguration({
  skipPermissionRequests: true,
  authorizationLevel: 'whenInUse',
  locationProvider: 'auto',
  enableBackgroundLocationUpdates: false,
});

const options: GeolocationOptions = {
  enableHighAccuracy: true,
  timeout: 20000,
  maximumAge: 10000,
  distanceFilter: 20,
  interval: LOCATION_INTERVAL_MS,
  fastestInterval: 15000,
};

const requestPermission = async (): Promise<boolean> => {
  if (Platform.OS === 'android') {
    const result = await PermissionsAndroid.request(
      PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
    );
    if (result === PermissionsAndroid.RESULTS.GRANTED) {
      return true;
    }
    // Android 12+ lets the rider grant approximate location only.
    const coarse = await PermissionsAndroid.check(
      PermissionsAndroid.PERMISSIONS.ACCESS_COARSE_LOCATION,
    );
    return coarse;
  }

  return new Promise(resolve => {
    Geolocation.requestAuthorization(
      () => resolve(true),
      () => resolve(false),
    );
  });
};

/**
 * Sends the rider's position every 25s while the app is open, on duty, or
 * carrying a delivery. Background tracking is a documented follow-up.
 */
export const useLocationSender = (enabled: boolean): void => {
  useEffect(() => {
    if (!enabled) {
      return;
    }

    let alive = true;
    let watchId: number | null = null;
    let interval: ReturnType<typeof setInterval> | null = null;
    let blocked = false;

    const {
      setPosition,
      setPermission,
      setLastSentAt,
    } = useLocationStore.getState();

    const send = async () => {
      if (!alive || blocked) {
        return;
      }
      const state = useLocationStore.getState();
      if (!state.position) {
        return;
      }
      if (
        state.lastSentAt &&
        Date.now() - state.lastSentAt < LOCATION_MIN_AGE_MS
      ) {
        return;
      }

      try {
        await shiftService.sendLocation(state.position, state.accuracy);
        setLastSentAt(Date.now());
      } catch (error) {
        if (error instanceof ApiError && error.status === 409) {
          // Off duty with nothing in hand: stop until the shift changes.
          blocked = true;
        }
      }
    };

    const start = async () => {
      const granted = await requestPermission();
      if (!alive) {
        return;
      }
      setPermission(granted ? 'granted' : 'denied');
      if (!granted) {
        return;
      }

      Geolocation.getCurrentPosition(
        position => {
          if (!alive) {
            return;
          }
          setPosition(
            {
              latitude: position.coords.latitude,
              longitude: position.coords.longitude,
            },
            position.coords.accuracy,
          );
          void send();
        },
        () => undefined,
        options,
      );

      watchId = Geolocation.watchPosition(
        position => {
          if (!alive) {
            return;
          }
          setPosition(
            {
              latitude: position.coords.latitude,
              longitude: position.coords.longitude,
            },
            position.coords.accuracy,
          );
        },
        () => undefined,
        options,
      );

      interval = setInterval(() => {
        void send();
      }, LOCATION_INTERVAL_MS);
    };

    void start();

    return () => {
      alive = false;
      if (watchId !== null) {
        Geolocation.clearWatch(watchId);
      }
      if (interval) {
        clearInterval(interval);
      }
    };
  }, [enabled]);
};
