import React, { useCallback, useEffect, useState } from 'react';
import {
  Linking,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  ArrowLeft,
  MapPin,
  MessageSquare,
  Navigation,
  Phone,
  Store,
  TriangleAlert,
} from 'lucide-react-native';
import {
  Button,
  IconButton,
  Screen,
  Skeleton,
  useToast,
} from '../../components/ui';
import { StatusPill } from '../../components/orders/StatusPill';
import { DeliveredSheet } from '../../components/orders/DeliveredSheet';
import { FailedSheet } from '../../components/orders/FailedSheet';
import { useDeliveriesStore } from '../../store/deliveriesStore';
import { formatAge, formatMoney, formatTime } from '../../lib/format';
import { monoText } from '../../theme/typography';
import type { Delivery, FailReason } from '../../types';
import type { DeliveryScreenProps } from '../../navigation/types';

const mapsDirectionsUrl = (address: string): string =>
  `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
    address,
  )}`;

export function DeliveryScreen({ navigation, route }: DeliveryScreenProps) {
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const deliveryId = route.params.deliveryId;

  const active = useDeliveriesStore(state => state.active);
  const today = useDeliveriesStore(state => state.today);
  const detail = useDeliveriesStore(state => state.detail[deliveryId]);
  const detailLoadingId = useDeliveriesStore(state => state.detailLoadingId);
  const pending = useDeliveriesStore(state =>
    state.pending.some(action => action.id === deliveryId),
  );
  const fetchDetail = useDeliveriesStore(state => state.fetchDetail);
  const fetchSummary = useDeliveriesStore(state => state.fetchSummary);
  const refreshAll = useDeliveriesStore(state => state.refreshAll);
  const pickUp = useDeliveriesStore(state => state.pickUp);
  const deliver = useDeliveriesStore(state => state.deliver);
  const fail = useDeliveriesStore(state => state.fail);

  const [loadError, setLoadError] = useState<string | null>(null);
  const [deliveredOpen, setDeliveredOpen] = useState(false);
  const [failedOpen, setFailedOpen] = useState(false);
  const [pickingUp, setPickingUp] = useState(false);

  const listed =
    active.find(item => item.id === deliveryId) ??
    today.find(item => item.id === deliveryId);
  const cached: Delivery | undefined =
    detail || listed
      ? ({ ...(detail ?? listed!), ...(listed ?? {}) } as Delivery)
      : undefined;

  useFocusEffect(
    useCallback(() => {
      setLoadError(null);
      void fetchDetail(deliveryId).catch(caught => {
        setLoadError(
          caught instanceof Error ? caught.message : 'Could not load delivery.',
        );
      });
    }, [deliveryId, fetchDetail]),
  );

  useEffect(() => {
    if (cached?.status === 'delivered' && cached.waiting_for_restaurant) {
      const timer = setInterval(() => {
        void fetchDetail(deliveryId).catch(() => undefined);
      }, 15000);
      return () => clearInterval(timer);
    }
    return undefined;
  }, [cached?.status, cached?.waiting_for_restaurant, deliveryId, fetchDetail]);

  if (!cached) {
    return (
      <Screen>
        <View className="flex-row items-center px-5 py-4">
          <IconButton
            icon={ArrowLeft}
            accessibilityLabel="Go back"
            onPress={() => navigation.goBack()}
          />
          <Text className="ml-3 text-lg font-semibold text-ink">Delivery</Text>
        </View>
        {detailLoadingId === deliveryId ? (
          <View className="px-5">
            <Skeleton className="mb-3 h-6 w-32" />
            <Skeleton className="mb-3 h-24 w-full" />
            <Skeleton className="mb-3 h-40 w-full" />
          </View>
        ) : (
          <View className="flex-1 items-center justify-center px-8">
            <TriangleAlert color="#B45309" size={22} />
            <Text className="mt-3 text-lg font-semibold text-ink">
              Delivery unavailable
            </Text>
            <Text className="mt-1.5 text-center text-sm text-muted">
              {loadError ?? 'It may have been taken back by the restaurant.'}
            </Text>
            <Button
              label="Back to deliveries"
              variant="secondary"
              fullWidth={false}
              onPress={() => navigation.goBack()}
              className="mt-5 px-6"
            />
          </View>
        )}
      </Screen>
    );
  }

  const activeStatus =
    cached.status === 'assigned' || cached.status === 'picked_up';

  const handlePickup = async () => {
    setPickingUp(true);
    try {
      await pickUp(cached.id);
      toast('Marked as picked up.', 'info');
      void fetchSummary();
    } catch (caught) {
      toast(
        caught instanceof Error ? caught.message : 'Could not update delivery.',
        'error',
      );
    } finally {
      setPickingUp(false);
    }
  };

  const handleDelivered = async (collected: number, key: string) => {
    try {
      const result = await deliver(cached.id, collected, key);
      setDeliveredOpen(false);
      toast(
        result.queued
          ? 'Saved — will sync when you are back online.'
          : 'Delivery confirmed. Waiting for the restaurant.',
        'info',
      );
      void fetchSummary();
      void refreshAll();
      navigation.goBack();
    } catch (caught) {
      void refreshAll();
      void fetchDetail(cached.id).catch(() => undefined);
      throw caught;
    }
  };

  const handleFailed = async (
    reason: FailReason,
    note: string | undefined,
    key: string,
  ) => {
    try {
      const result = await fail(cached.id, reason, note, key);
      setFailedOpen(false);
      toast(
        result.queued
          ? 'Saved — will sync when you are back online.'
          : 'Marked as not delivered.',
        'info',
      );
      void refreshAll();
      navigation.goBack();
    } catch (caught) {
      void refreshAll();
      void fetchDetail(cached.id).catch(() => undefined);
      throw caught;
    }
  };

  return (
    <Screen edges={['top']}>
      <View className="flex-row items-center gap-3 border-b border-line px-5 py-3">
        <IconButton
          icon={ArrowLeft}
          accessibilityLabel="Go back"
          onPress={() => navigation.goBack()}
        />
        <View className="flex-1">
          <Text style={monoText} className="text-sm font-semibold text-ink">
            #{cached.bill_no}
          </Text>
          <Text className="text-xs text-muted">{cached.order_label}</Text>
        </View>
        <StatusPill status={cached.status} label={cached.status_label} />
      </View>

      <ScrollView
        className="flex-1"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ padding: 20, paddingBottom: 28 }}>
        {loadError ? (
          <Text className="mb-3 rounded-lg bg-brand-50 px-3 py-2 text-xs text-brand-600">
            {loadError}
          </Text>
        ) : null}

        {pending ? (
          <Text className="mb-3 rounded-lg bg-warning-soft px-3 py-2 text-xs text-warning">
            This action is saved and will sync when you're online.
          </Text>
        ) : null}

        {cached.waiting_for_restaurant ? (
          <Text className="mb-3 rounded-lg bg-warning-soft px-3 py-2 text-xs text-warning">
            Waiting for the restaurant to confirm this delivery.
          </Text>
        ) : null}

        {cached.message ? (
          <Text className="mb-3 rounded-lg bg-brand-50 px-3 py-2 text-xs text-brand-600">
            {cached.message}
          </Text>
        ) : null}

        {cached.status === 'failed' && cached.fail_reason ? (
          <Text className="mb-3 rounded-lg bg-mist px-3 py-2 text-xs text-muted">
            Reason: {cached.fail_reason.replace(/_/g, ' ')}
          </Text>
        ) : null}

        <View className="rounded-xl border border-line p-4">
          <Text className="text-xs text-muted">Customer</Text>
          <Text className="mt-1 text-lg font-semibold text-ink">
            {cached.customer.name}
          </Text>
          <View className="mt-3 flex-row gap-2">
            <Button
              label="Call"
              variant="secondary"
              icon={Phone}
              size="sm"
              fullWidth={false}
              onPress={() =>
                Linking.openURL(
                  `tel:${cached.customer.phone.replace(/\s/g, '')}`,
                )
              }
              className="flex-1"
            />
            <Button
              label="Message"
              variant="secondary"
              icon={MessageSquare}
              size="sm"
              fullWidth={false}
              onPress={() =>
                Linking.openURL(
                  `sms:${cached.customer.phone.replace(/\s/g, '')}`,
                )
              }
              className="flex-1"
            />
          </View>

          <View className="mt-4 flex-row items-start gap-2 border-t border-line pt-3">
            <MapPin color="#A90A14" size={14} style={{ marginTop: 2 }} />
            <View className="flex-1">
              <Text className="text-sm leading-5 text-ink">{cached.address}</Text>
              <View className="mt-2 flex-row gap-2">
                <Button
                  label="Open in maps"
                  variant="ghost"
                  icon={Navigation}
                  size="sm"
                  fullWidth={false}
                  onPress={() => {
                    const destination = cached.address?.trim();
                    if (!destination) {
                      toast('No customer address on this delivery.', 'error');
                      return;
                    }
                    void Linking.openURL(
                      mapsDirectionsUrl(destination),
                    ).catch(() =>
                      toast('Could not open a maps app.', 'error'),
                    );
                  }}
                />
                <Button
                  label="Map"
                  variant="ghost"
                  size="sm"
                  fullWidth={false}
                  onPress={() =>
                    navigation.navigate('Map', { deliveryId: cached.id })
                  }
                />
              </View>
            </View>
          </View>
        </View>

        <View className="mt-3 rounded-xl border border-line p-4">
          <View className="flex-row items-center gap-2">
            <Store color="#6B7280" size={15} />
            <Text className="flex-1 text-sm font-semibold text-ink">
              {cached.restaurant.name}
            </Text>
            {cached.restaurant.phone ? (
              <Pressable
                onPress={() =>
                  Linking.openURL(
                    `tel:${cached.restaurant.phone.replace(/\s/g, '')}`,
                  )
                }
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel="Call restaurant">
                <Phone color="#111111" size={15} />
              </Pressable>
            ) : null}
          </View>
          <Text className="mt-1 text-xs leading-4 text-muted">
            {cached.restaurant.address}
          </Text>
          <Text className="mt-1 text-xs text-muted">
            Assigned {formatAge(cached.assigned_age_seconds)}
          </Text>
        </View>

        {cached.note ? (
          <View className="mt-3 rounded-xl bg-mist px-4 py-3">
            <Text className="text-xs text-muted">Note</Text>
            <Text className="mt-1 text-sm leading-5 text-ink">{cached.note}</Text>
          </View>
        ) : null}

        <View className="mt-3 rounded-xl border border-line">
          <View className="border-b border-line px-4 py-3">
            <Text className="text-sm font-semibold text-ink">Items</Text>
          </View>
          {cached.items && cached.items.length > 0 ? (
            cached.items.map((item, index) => (
              <View
                key={`${item.name}-${index}`}
                className={`flex-row items-start gap-3 px-4 py-3 ${
                  index > 0 ? 'border-t border-line' : ''
                }`}>
                <Text style={monoText} className="text-sm font-semibold text-ink">
                  {item.qty}×
                </Text>
                <View className="flex-1">
                  <Text className="text-sm text-ink">{item.name}</Text>
                  {item.note ? (
                    <Text className="mt-0.5 text-xs text-muted">{item.note}</Text>
                  ) : null}
                </View>
              </View>
            ))
          ) : (
            <Text className="px-4 py-3 text-sm text-muted">
              Items unavailable yet.
            </Text>
          )}
        </View>

        <View className="mt-3 flex-row items-center justify-between rounded-xl bg-mist px-4 py-3.5">
          <View>
            <Text className="text-xs text-muted">
              {cached.collected !== null ? 'Collected' : 'Amount to collect'}
            </Text>
            <Text style={monoText} className="mt-1 text-2xl font-semibold text-ink">
              {formatMoney(cached.collected ?? cached.amount, cached.currency)}
            </Text>
          </View>
          <Text className="text-xs text-muted">{cached.currency} · cash</Text>
        </View>

        {cached.delivered_at ? (
          <Text className="mt-3 text-xs text-muted">
            Delivered {formatTime(cached.delivered_at)}
            {cached.settled ? ' · cash settled' : ''}
          </Text>
        ) : null}
      </ScrollView>

      {activeStatus ? (
        <View
          className="border-t border-line bg-paper px-5 pt-3"
          style={{ paddingBottom: Math.max(insets.bottom, 12) }}>
          {cached.status === 'assigned' ? (
            <Button
              label="Picked up"
              variant="secondary"
              loading={pickingUp}
              disabled={pending}
              onPress={handlePickup}
              className="mb-2"
            />
          ) : null}
          <View className="flex-row gap-2">
            <Button
              label="Couldn’t deliver"
              variant="danger"
              disabled={pending}
              onPress={() => setFailedOpen(true)}
              fullWidth={false}
              className="flex-1"
            />
            <Button
              label="Delivered"
              disabled={pending}
              onPress={() => setDeliveredOpen(true)}
              fullWidth={false}
              className="flex-[1.3]"
            />
          </View>
        </View>
      ) : (
        <View
          className="border-t border-line bg-paper px-5 pt-3"
          style={{ paddingBottom: Math.max(insets.bottom, 12) }}>
          <Button
            label="Back to deliveries"
            variant="secondary"
            onPress={() => navigation.goBack()}
          />
        </View>
      )}

      <DeliveredSheet
        delivery={deliveredOpen ? cached : null}
        onClose={() => setDeliveredOpen(false)}
        onConfirm={handleDelivered}
      />

      <FailedSheet
        delivery={failedOpen ? cached : null}
        onClose={() => setFailedOpen(false)}
        onConfirm={handleFailed}
      />
    </Screen>
  );
}
