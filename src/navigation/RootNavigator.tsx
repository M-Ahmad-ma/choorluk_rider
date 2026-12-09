import React, { useEffect } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { DefaultTheme, NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Bike, WifiOff } from 'lucide-react-native';
import { RootStackParamList } from './types';
import { useAuthStore } from '../store/authStore';
import { useDeliveriesStore } from '../store/deliveriesStore';
import { useLocationStore } from '../store/locationStore';
import { useAppStateActive } from '../hooks/useAppStateActive';
import { useDeliveryPolling } from '../hooks/useDeliveryPolling';
import { useLocationSender } from '../hooks/useLocationSender';
import { usePendingSync } from '../hooks/usePendingSync';
import { PairScreen } from '../screens/auth/PairScreen';
import { HomeScreen } from '../screens/home/HomeScreen';
import { DeliveryScreen } from '../screens/delivery/DeliveryScreen';
import { MapScreen } from '../screens/map/MapScreen';
import { Button, Screen } from '../components/ui';

const Stack = createNativeStackNavigator<RootStackParamList>();

const theme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    background: '#FFFFFF',
    card: '#FFFFFF',
    border: '#E5E5E5',
    primary: '#A90A14',
    text: '#111111',
  },
};

function BootScreen() {
  return (
    <View className="flex-1 items-center justify-center bg-paper">
      <View className="mb-5 h-14 w-14 items-center justify-center rounded-xl bg-brand-500">
        <Bike color="#FFFFFF" size={26} strokeWidth={2.1} />
      </View>
      <Text className="text-lg font-semibold text-ink">choorluk rider</Text>
      <ActivityIndicator color="#A90A14" className="mt-4" />
    </View>
  );
}

function OfflineScreen() {
  const retryBootstrap = useAuthStore(state => state.retryBootstrap);
  const clearSession = useAuthStore(state => state.clearSession);
  const error = useAuthStore(state => state.error);

  return (
    <Screen>
      <View className="flex-1 items-center justify-center px-8">
        <View className="mb-4 h-12 w-12 items-center justify-center rounded-full bg-mist">
          <WifiOff color="#6B7280" size={22} />
        </View>
        <Text className="text-lg font-semibold text-ink">Can’t reach Choorluk</Text>
        <Text className="mt-1.5 text-center text-sm leading-5 text-muted">
          {error ?? 'Check your internet connection and try again.'}
        </Text>
        <Button
          label="Retry"
          fullWidth={false}
          onPress={() => void retryBootstrap()}
          className="mt-6 px-8"
        />
        <Button
          label="Use another phone"
          variant="ghost"
          fullWidth={false}
          onPress={() => void clearSession()}
          className="mt-2.5 px-8"
        />
      </View>
    </Screen>
  );
}

function SignedInApp() {
  const appActive = useAppStateActive();
  const rider = useAuthStore(state => state.rider);
  const activeCount = useDeliveriesStore(state => state.active.length);

  useDeliveryPolling(appActive);
  useLocationSender(
    appActive && Boolean(rider?.on_duty || activeCount > 0),
  );
  usePendingSync(true);

  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        animation: 'fade',
        contentStyle: { backgroundColor: '#FFFFFF' },
      }}>
      <Stack.Screen name="Home" component={HomeScreen} />
      <Stack.Screen
        name="Delivery"
        component={DeliveryScreen}
        options={{ animation: 'slide_from_right' }}
      />
      <Stack.Screen
        name="Map"
        component={MapScreen}
        options={{ animation: 'slide_from_right' }}
      />
      <Stack.Screen
        name="Pair"
        component={PairScreen}
        initialParams={{ mode: 'add' }}
        options={{ animation: 'slide_from_bottom' }}
      />
    </Stack.Navigator>
  );
}

export function RootNavigator() {
  const status = useAuthStore(state => state.status);
  const bootstrap = useAuthStore(state => state.bootstrap);

  useEffect(() => {
    void bootstrap();
  }, [bootstrap]);

  useEffect(() => {
    if (status === 'signed_out') {
      useDeliveriesStore.getState().reset();
      useLocationStore.getState().reset();
    }
  }, [status]);

  if (status === 'booting') {
    return <BootScreen />;
  }

  if (status === 'offline') {
    return <OfflineScreen />;
  }

  return (
    <NavigationContainer theme={theme} fallback={<BootScreen />}>
      {status === 'signed_out' ? (
        <Stack.Navigator
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: '#FFFFFF' },
          }}>
          <Stack.Screen name="Pair" component={PairScreen} />
        </Stack.Navigator>
      ) : (
        <SignedInApp />
      )}
    </NavigationContainer>
  );
}
