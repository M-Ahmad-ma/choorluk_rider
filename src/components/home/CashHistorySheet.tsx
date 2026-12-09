import React from 'react';
import {
  Dimensions,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { Sheet } from '../ui';
import { StatusPill } from '../orders/StatusPill';
import { monoText } from '../../theme/typography';
import {
  formatMoney,
  toIsoDate,
  yesterdayIsoDate,
} from '../../lib/format';
import type { Delivery, RiderSummary } from '../../types';

interface CashHistorySheetProps {
  visible: boolean;
  summary: RiderSummary | null;
  history: Delivery[];
  historyDate: string | null;
  historyLoading: boolean;
  onClose: () => void;
  onDateChange: (date: string) => void;
  onOpenDelivery: (delivery: Delivery) => void;
}

export function CashHistorySheet({
  visible,
  summary,
  history,
  historyDate,
  historyLoading,
  onClose,
  onDateChange,
  onOpenDelivery,
}: CashHistorySheetProps) {
  const today = toIsoDate();
  const yesterday = yesterdayIsoDate();
  const selected = historyDate ?? today;

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title="Cash & history"
      subtitle="Cash is handed in at the counter">
      <ScrollView
        style={{
          maxHeight: Math.min(560, Dimensions.get('window').height * 0.74),
        }}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 4 }}>
        <View className="mb-2 flex-row items-center justify-between">
          <Text className="text-sm font-medium text-muted">Cash in hand</Text>
          <Text style={monoText} className="text-sm font-semibold text-ink">
            {formatMoney(
              summary?.cash_in_hand_total ?? 0,
              summary?.restaurants[0]?.currency ?? 'PKR',
            )}
          </Text>
        </View>
        <View className="mb-5 overflow-hidden rounded-xl border border-line">
          {summary && summary.restaurants.length > 0 ? (
            summary.restaurants.map((restaurant, index) => (
              <View
                key={restaurant.restaurant.slug}
                className={`px-4 py-3 ${
                  index > 0 ? 'border-t border-line' : ''
                }`}>
                <View className="flex-row items-center justify-between">
                  <Text className="text-sm font-medium text-ink">
                    {restaurant.restaurant.name}
                  </Text>
                  <Text
                    style={monoText}
                    className="text-sm font-semibold text-brand-600">
                    {formatMoney(restaurant.cash_in_hand, restaurant.currency)}
                  </Text>
                </View>
                <Text className="mt-0.5 text-xs text-muted">
                  {restaurant.active} active · {restaurant.delivered_today}{' '}
                  delivered today
                </Text>
              </View>
            ))
          ) : (
            <Text className="px-4 py-3.5 text-sm text-muted">
              No cash in hand.
            </Text>
          )}
        </View>

        <View className="mb-2 flex-row items-center justify-between">
          <Text className="text-sm font-medium text-muted">History</Text>
          <View className="flex-row gap-2">
            {[
              { key: today, label: 'Today' },
              { key: yesterday, label: 'Yesterday' },
            ].map(option => {
              const active = selected === option.key;
              return (
                <Pressable
                  key={option.key}
                  onPress={() => onDateChange(option.key)}
                  className={`rounded-md px-2.5 py-1 ${
                    active ? 'bg-brand-50' : 'bg-mist'
                  }`}>
                  <Text
                    className={`text-xs font-medium ${
                      active ? 'text-brand-600' : 'text-muted'
                    }`}>
                    {option.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View className="overflow-hidden rounded-xl border border-line">
          {historyLoading ? (
            <Text className="px-4 py-3.5 text-sm text-muted">Loading…</Text>
          ) : history.length === 0 ? (
            <Text className="px-4 py-3.5 text-sm text-muted">
              Nothing on this day.
            </Text>
          ) : (
            history.map((delivery, index) => (
              <Pressable
                key={delivery.id}
                onPress={() => onOpenDelivery(delivery)}
                className={`flex-row items-center gap-3 px-4 py-3 active:bg-mist ${
                  index > 0 ? 'border-t border-line' : ''
                }`}>
                <View className="flex-1">
                  <Text style={monoText} className="text-xs text-muted">
                    #{delivery.bill_no}
                  </Text>
                  <Text className="mt-0.5 text-sm text-ink" numberOfLines={1}>
                    {delivery.customer.name}
                  </Text>
                </View>
                <StatusPill
                  status={delivery.status}
                  label={delivery.status_label}
                />
                <Text
                  style={monoText}
                  className="text-sm font-semibold text-ink">
                  {formatMoney(
                    delivery.collected ?? delivery.amount,
                    delivery.currency,
                  )}
                </Text>
              </Pressable>
            ))
          )}
        </View>

        <Text className="mt-4 text-xs leading-4 text-muted">
          Wait for the counter to receive the cash; this list updates on the
          next sync.
        </Text>
      </ScrollView>
    </Sheet>
  );
}
