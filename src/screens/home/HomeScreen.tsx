import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNetInfo } from '@react-native-community/netinfo';
import {
  PackageOpen,
  Phone,
  Plus,
  RefreshCw,
  ShoppingBag,
} from 'lucide-react-native';
import {
  Avatar,
  Button,
  EmptyState,
  OrderCardSkeleton,
  Screen,
  useToast,
} from '../../components/ui';
import { CashCard } from '../../components/home/CashCard';
import { CashHistorySheet } from '../../components/home/CashHistorySheet';
import { SettingsSheet } from '../../components/home/SettingsSheet';
import { DeliveryCard } from '../../components/orders/DeliveryCard';
import { DeliveryTabs } from '../../components/orders/DeliveryTabs';
import { DeliveredSheet } from '../../components/orders/DeliveredSheet';
import { useAuthStore } from '../../store/authStore';
import { useDeliveriesStore } from '../../store/deliveriesStore';
import { useLocationStore } from '../../store/locationStore';
import { initialsOf, toIsoDate } from '../../lib/format';
import type { HomeScreenProps } from '../../navigation/types';
import type { Delivery, DeliveryRestaurant, DeliveryTab } from '../../types';

interface Group {
  restaurant: DeliveryRestaurant;
  deliveries: Delivery[];
}

export function HomeScreen({ navigation }: HomeScreenProps) {
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const netInfo = useNetInfo();

  const rider = useAuthStore(state => state.rider);
  const setDuty = useAuthStore(state => state.setDuty);
  const logout = useAuthStore(state => state.logout);
  const refreshMe = useAuthStore(state => state.refreshMe);
  const sessionWarning = useAuthStore(state => state.sessionWarning);
  const permission = useLocationStore(state => state.permission);

  const active = useDeliveriesStore(state => state.active);
  const today = useDeliveriesStore(state => state.today);
  const summary = useDeliveriesStore(state => state.summary);
  const pending = useDeliveriesStore(state => state.pending);
  const history = useDeliveriesStore(state => state.history);
  const historyDate = useDeliveriesStore(state => state.historyDate);
  const historyLoading = useDeliveriesStore(state => state.historyLoading);
  const todayLoading = useDeliveriesStore(state => state.todayLoading);
  const summaryLoading = useDeliveriesStore(state => state.summaryLoading);
  const lastSyncedAt = useDeliveriesStore(state => state.lastSyncedAt);
  const error = useDeliveriesStore(state => state.error);

  const fetchToday = useDeliveriesStore(state => state.fetchToday);
  const fetchSummary = useDeliveriesStore(state => state.fetchSummary);
  const pollActive = useDeliveriesStore(state => state.pollActive);
  const fetchHistory = useDeliveriesStore(state => state.fetchHistory);
  const refreshAll = useDeliveriesStore(state => state.refreshAll);
  const pickUp = useDeliveriesStore(state => state.pickUp);
  const deliver = useDeliveriesStore(state => state.deliver);

  const [tab, setTab] = useState<DeliveryTab>('active');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [cashOpen, setCashOpen] = useState(false);
  const [dutyBusy, setDutyBusy] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [deliveredTarget, setDeliveredTarget] = useState<Delivery | null>(null);

  useFocusEffect(
    useCallback(() => {
      void refreshMe().catch(() => undefined);
      void fetchSummary();
      void pollActive().catch(() => undefined);
    }, [refreshMe, fetchSummary, pollActive]),
  );

  useEffect(() => {
    if (tab === 'today') {
      void fetchToday();
    }
  }, [tab, fetchToday]);

  useEffect(() => {
    if (tab !== 'today') {
      return;
    }
    if (!today.some(delivery => delivery.waiting_for_restaurant)) {
      return;
    }
    const timer = setInterval(() => {
      void fetchToday();
    }, 15000);
    return () => clearInterval(timer);
  }, [tab, today, fetchToday]);

  const groups = useMemo<Group[]>(() => {
    const map = new Map<string, Group>();
    for (const delivery of active) {
      const key = delivery.restaurant.slug;
      const existing = map.get(key);
      if (existing) {
        existing.deliveries.push(delivery);
      } else {
        map.set(key, {
          restaurant: delivery.restaurant,
          deliveries: [delivery],
        });
      }
    }
    return Array.from(map.values());
  }, [active]);

  const counts = useMemo(
    () => ({ active: active.length, today: today.length }),
    [active.length, today.length],
  );

  if (!rider) {
    return null;
  }

  const handleDuty = async () => {
    setDutyBusy(true);
    try {
      await setDuty(!rider.on_duty);
      toast(
        rider.on_duty ? 'Shift ended.' : 'Shift started.',
        'info',
      );
      void fetchSummary();
    } catch (caught) {
      toast(
        caught instanceof Error ? caught.message : 'Could not update shift.',
        'error',
      );
    } finally {
      setDutyBusy(false);
    }
  };

  const handlePrimary = async (delivery: Delivery) => {
    if (pending.some(action => action.id === delivery.id)) {
      toast('This delivery is waiting to sync.', 'info');
      return;
    }

    if (delivery.status === 'assigned') {
      try {
        await pickUp(delivery.id);
        toast('Marked as picked up.', 'info');
      } catch (caught) {
        toast(
          caught instanceof Error ? caught.message : 'Could not update.',
          'error',
        );
      }
      return;
    }

    if (delivery.status === 'picked_up') {
      setDeliveredTarget(delivery);
    }
  };

  const handleDelivered = async (collected: number, key: string) => {
    if (!deliveredTarget) {
      return;
    }
    try {
      const result = await deliver(deliveredTarget.id, collected, key);
      setDeliveredTarget(null);
      toast(
        result.queued
          ? 'Saved — will sync when you are back online.'
          : 'Delivery confirmed. Waiting for the restaurant.',
        'info',
      );
      void fetchSummary();
      void fetchToday();
      return;
    } catch (caught) {
      void refreshAll();
      throw caught;
    }
  };


  const openLedger = () => {
    setCashOpen(true);
    void fetchHistory(historyDate ?? toIsoDate());
  };

  const showSkeletons =
    tab === 'active'
      ? lastSyncedAt === null && !error
      : todayLoading && today.length === 0;
  const list = tab === 'active' ? active : today;

  return (
    <Screen edges={['bottom']} statusBarStyle="light-content">
      <View className="bg-coal px-5 pb-4" style={{ paddingTop: insets.top + 12 }}>
        <View className="flex-row items-center justify-between">
          <View className="flex-1 pr-3">
            <Text className="text-xs text-white/50">
              {rider.restaurants.length === 0
                ? 'No restaurants connected'
                : `${rider.restaurants.length} restaurant${
                    rider.restaurants.length === 1 ? '' : 's'
                  }`}
            </Text>
            <Text
              className="mt-1 text-2xl font-semibold text-white"
              numberOfLines={1}>
              {rider.name}
            </Text>
          </View>

          <View className="flex-row items-center gap-2.5">
            <Pressable
              onPress={handleDuty}
              disabled={dutyBusy}
              accessibilityRole="button"
              accessibilityLabel={
                rider.on_duty ? 'End shift' : 'Start shift'
              }
              className="flex-row items-center gap-1.5 rounded-full bg-white/10 px-3 py-2 active:bg-white/15">
              {dutyBusy ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <View
                  className={`h-1.5 w-1.5 rounded-full ${
                    rider.on_duty ? 'bg-success' : 'bg-white/40'
                  }`}
                />
              )}
              <Text className="text-xs font-medium text-white/80">
                {rider.on_duty ? 'End shift' : 'Start shift'}
              </Text>
            </Pressable>
            <Pressable
              onPress={() => navigation.navigate('Pair', { mode: 'add' })}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Add restaurant"
              className="h-9 w-9 items-center justify-center rounded-full bg-white/10 active:bg-white/15">
              <Plus color="#FFFFFF" size={18} />
            </Pressable>
            <Pressable
              onPress={() => {
                void refreshMe().catch(() => undefined);
                setSettingsOpen(true);
              }}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel="Open settings"
              className="active:opacity-80">
              <Avatar
                initials={initialsOf(rider.name)}
                online={rider.on_duty}
              />
            </Pressable>
          </View>
        </View>
      </View>

      <ScrollView
        className="flex-1 bg-paper"
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={async () => {
              setRefreshing(true);
              try {
                await refreshAll();
              } finally {
                setRefreshing(false);
              }
            }}
            tintColor="#A90A14"
            colors={['#A90A14']}
            progressBackgroundColor="#FFFFFF"
          />
        }
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingTop: 16,
          paddingBottom: 32,
        }}>
        <CashCard
          summary={summary}
          activeCount={active.length}
          loading={summaryLoading || summary === null}
          onDetails={openLedger}
        />

        {sessionWarning ? (
          <View className="mt-3 rounded-lg bg-brand-50 px-3 py-2.5">
            <Text className="text-xs leading-4 text-brand-600">
              {sessionWarning}
            </Text>
          </View>
        ) : null}

        {netInfo.isConnected === false ? (
          <View className="mt-3 flex-row items-center gap-2 rounded-lg bg-warning-soft px-3 py-2.5">
            <View className="h-1.5 w-1.5 rounded-full bg-warning" />
            <Text className="flex-1 text-xs text-warning">
              Offline. Deliveries will sync when you reconnect.
            </Text>
          </View>
        ) : null}

        {rider.on_duty && permission === 'denied' ? (
          <Pressable
            onPress={() => void Linking.openSettings()}
            className="mt-3 flex-row items-center gap-2 rounded-lg bg-warning-soft px-3 py-2.5">
            <View className="h-1.5 w-1.5 rounded-full bg-warning" />
            <Text className="flex-1 text-xs text-warning">
              Location is off. Dispatch can’t see you. Tap to open settings.
            </Text>
          </Pressable>
        ) : null}

        {error ? (
          <View className="mt-3 flex-row items-center gap-2 rounded-lg bg-brand-50 px-3 py-2.5">
            <Text className="flex-1 text-xs text-brand-600" numberOfLines={2}>
              {error}
            </Text>
            <Pressable
              onPress={() => void refreshAll()}
              className="flex-row items-center gap-1">
              <RefreshCw color="#A90A14" size={12} />
              <Text className="text-xs font-medium text-brand-600">Retry</Text>
            </Pressable>
          </View>
        ) : null}

        <View className="mb-3 mt-6 flex-row items-center justify-between">
          <Text className="text-lg font-semibold text-ink">Deliveries</Text>
        </View>

        <DeliveryTabs value={tab} counts={counts} onChange={setTab} />

        <View className="mt-3">
          {showSkeletons ? (
            <>
              <OrderCardSkeleton />
              <OrderCardSkeleton />
            </>
          ) : list.length === 0 ? (
            <EmptyState
              icon={tab === 'active' ? PackageOpen : ShoppingBag}
              title={
                tab === 'active' ? 'No active deliveries' : 'Nothing today'
              }
              description={
                tab === 'active'
                  ? 'The counter assigns deliveries to you. Pull down to check again.'
                  : 'Finished deliveries will appear here once the restaurant confirms them.'
              }
              action={
                tab === 'active' ? (
                  <Button
                    label="Refresh"
                    variant="ghost"
                    size="sm"
                    icon={RefreshCw}
                    onPress={() => void refreshAll()}
                  />
                ) : undefined
              }
            />
          ) : tab === 'active' ? (
            groups.map(group => (
              <View key={group.restaurant.slug} className="mb-2">
                <View className="mb-2 flex-row items-center justify-between">
                  <View className="flex-row items-center gap-1.5">
                    <Text className="text-sm font-semibold text-ink">
                      {group.restaurant.name}
                    </Text>
                    <Text className="text-xs text-muted">
                      {group.deliveries.length}
                    </Text>
                  </View>
                  {group.restaurant.phone ? (
                    <Pressable
                      onPress={() =>
                        Linking.openURL(
                          `tel:${group.restaurant.phone.replace(/\s/g, '')}`,
                        )
                      }
                      hitSlop={8}
                      accessibilityRole="button"
                      accessibilityLabel={`Call ${group.restaurant.name}`}
                      className="flex-row items-center gap-1">
                      <Phone color="#6B7280" size={12} />
                      <Text className="text-xs text-muted">Call</Text>
                    </Pressable>
                  ) : null}
                </View>
                {group.deliveries.map(delivery => (
                  <DeliveryCard
                    key={delivery.id}
                    delivery={delivery}
                    pending={pending.some(action => action.id === delivery.id)}
                    onOpen={item =>
                      navigation.navigate('Delivery', { deliveryId: item.id })
                    }
                    onPrimary={item => void handlePrimary(item)}
                    onMap={item =>
                      navigation.navigate('Map', { deliveryId: item.id })
                    }
                  />
                ))}
              </View>
            ))
          ) : (
            today.map(delivery => (
              <DeliveryCard
                key={delivery.id}
                delivery={delivery}
                pending={false}
                onOpen={item =>
                  navigation.navigate('Delivery', { deliveryId: item.id })
                }
                onPrimary={() => undefined}
                onMap={item =>
                  navigation.navigate('Map', { deliveryId: item.id })
                }
              />
            ))
          )}
        </View>
      </ScrollView>

      <DeliveredSheet
        delivery={deliveredTarget}
        onClose={() => setDeliveredTarget(null)}
        onConfirm={handleDelivered}
      />

      <CashHistorySheet
        visible={cashOpen}
        summary={summary}
        history={history}
        historyDate={historyDate}
        historyLoading={historyLoading}
        onClose={() => setCashOpen(false)}
        onDateChange={date => void fetchHistory(date)}
        onOpenDelivery={delivery => {
          setCashOpen(false);
          navigation.navigate('Delivery', { deliveryId: delivery.id });
        }}
      />

      <SettingsSheet
        visible={settingsOpen}
        rider={rider}
        onClose={() => setSettingsOpen(false)}
        onAddRestaurant={() => {
          setSettingsOpen(false);
          navigation.navigate('Pair', { mode: 'add' });
        }}
        onLogout={() => {
          setSettingsOpen(false);
          void logout();
        }}
      />
    </Screen>
  );
}
