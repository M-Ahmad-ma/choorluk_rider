import React from 'react';
import { Linking, Pressable, Text, View } from 'react-native';
import { MapPin, Phone, Store } from 'lucide-react-native';
import { Button, IconButton } from '../ui';
import { StatusPill } from './StatusPill';
import { formatAge, formatMoney } from '../../lib/format';
import { monoText } from '../../theme/typography';
import type { Delivery } from '../../types';

interface DeliveryCardProps {
  delivery: Delivery;
  pending: boolean;
  onOpen: (delivery: Delivery) => void;
  onPrimary: (delivery: Delivery) => void;
  onMap: (delivery: Delivery) => void;
}

const primaryLabel: Record<string, string> = {
  assigned: 'Picked up',
  picked_up: 'Delivered',
};

export function DeliveryCard({
  delivery,
  pending,
  onOpen,
  onPrimary,
  onMap,
}: DeliveryCardProps) {
  const active =
    delivery.status === 'assigned' || delivery.status === 'picked_up';
  const actionLabel = primaryLabel[delivery.status];
  const canAct = active && !delivery.waiting_for_restaurant && !pending;

  return (
    <View className="mb-3 rounded-xl border border-line bg-paper p-4">
      <Pressable
        onPress={() => onOpen(delivery)}
        accessibilityRole="button"
        accessibilityLabel={`Open delivery ${delivery.bill_no}`}
        className="active:opacity-70">
        <View className="flex-row items-center justify-between">
          <Text style={monoText} className="text-xs font-medium text-muted">
            #{delivery.bill_no}
          </Text>
          <View className="flex-row items-center gap-2">
            {delivery.app_order_code ? (
              <Text style={monoText} className="text-[10px] text-muted">
                {delivery.app_order_code}
              </Text>
            ) : null}
            <StatusPill
              status={delivery.status}
              label={delivery.status_label}
            />
          </View>
        </View>

        <Text className="mt-2.5 text-base font-semibold text-ink">
          {delivery.customer.name}
        </Text>
        <View className="mt-1 flex-row items-start gap-1.5">
          <MapPin color="#6B7280" size={14} style={{ marginTop: 2 }} />
          <Text
            className="flex-1 text-sm leading-5 text-muted"
            numberOfLines={2}>
            {delivery.address}
          </Text>
        </View>

        <View className="mt-2.5 flex-row items-center gap-1.5">
          <Store color="#6B7280" size={13} />
          <Text
            className="flex-1 text-xs text-muted"
            numberOfLines={1}>
            {delivery.restaurant.name}
          </Text>
          <Text className="text-xs text-muted">
            {formatAge(delivery.assigned_age_seconds)}
          </Text>
        </View>

        {delivery.waiting_for_restaurant ? (
          <Text className="mt-2 text-xs text-warning">
            Waiting for restaurant to confirm
          </Text>
        ) : delivery.message ? (
          <Text className="mt-2 text-xs text-muted">{delivery.message}</Text>
        ) : pending ? (
          <Text className="mt-2 text-xs text-warning">Syncing when online…</Text>
        ) : null}
      </Pressable>

      <View className="mt-3 flex-row items-end justify-between border-t border-line pt-3">
        <View>
          <Text className="text-xs text-muted">
            {delivery.collected !== null ? 'Collected' : 'Collect'}
          </Text>
          <Text
            style={monoText}
            className={`mt-0.5 text-lg font-semibold ${
              active ? 'text-ink' : 'text-muted'
            }`}>
            {formatMoney(
              delivery.collected ?? delivery.amount,
              delivery.currency,
            )}
          </Text>
        </View>

        <View className="flex-row items-center gap-2">
          <IconButton
            icon={Phone}
            size={16}
            accessibilityLabel={`Call ${delivery.customer.name}`}
            onPress={() =>
              Linking.openURL(
                `tel:${delivery.customer.phone.replace(/\s/g, '')}`,
              )
            }
            containerClassName="h-9 w-9"
          />
          <IconButton
            icon={MapPin}
            size={16}
            accessibilityLabel={`Open map for delivery ${delivery.bill_no}`}
            onPress={() => onMap(delivery)}
            containerClassName="h-9 w-9"
          />
          {canAct && actionLabel ? (
            <Button
              label={actionLabel}
              size="sm"
              onPress={() => onPrimary(delivery)}
              fullWidth={false}
            />
          ) : null}
        </View>
      </View>
    </View>
  );
}
