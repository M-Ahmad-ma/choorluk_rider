import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { ArrowUpRight } from 'lucide-react-native';
import { Skeleton } from '../ui';
import { formatMoney } from '../../lib/format';
import { monoText } from '../../theme/typography';
import type { RiderSummary } from '../../types';

interface CashCardProps {
  summary: RiderSummary | null;
  activeCount: number;
  loading: boolean;
  onDetails: () => void;
}

export function CashCard({
  summary,
  activeCount,
  loading,
  onDetails,
}: CashCardProps) {
  const currency = summary?.restaurants[0]?.currency ?? 'PKR';
  const deliveredToday =
    summary?.restaurants.reduce(
      (total, restaurant) => total + restaurant.delivered_today,
      0,
    ) ?? 0;

  return (
    <View className="rounded-xl border border-line bg-paper p-4">
      <View className="flex-row items-center justify-between">
        <Text className="text-sm text-muted">Cash in hand</Text>
        <Pressable
          onPress={onDetails}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Open cash and history"
          className="flex-row items-center gap-1 active:opacity-60">
          <Text className="text-sm font-medium text-brand-500">Ledger</Text>
          <ArrowUpRight color="#A90A14" size={14} />
        </Pressable>
      </View>

      {loading && !summary ? (
        <Skeleton className="mt-3 h-9 w-40" />
      ) : (
        <Text
          style={monoText}
          className="mt-2 text-[32px] font-semibold leading-9 tracking-tight text-ink">
          {formatMoney(summary?.cash_in_hand_total ?? 0, currency)}
        </Text>
      )}

      <View className="mt-4 flex-row border-t border-line pt-3">
        <View className="flex-1">
          <Text className="text-xs text-muted">Active</Text>
          <Text
            style={monoText}
            className="mt-1 text-base font-semibold text-ink">
            {String(activeCount).padStart(2, '0')}
          </Text>
        </View>
        <View className="flex-1">
          <Text className="text-xs text-muted">Delivered today</Text>
          <Text
            style={monoText}
            className="mt-1 text-base font-semibold text-ink">
            {String(deliveredToday).padStart(2, '0')}
          </Text>
        </View>
        {summary && summary.restaurants.length > 1 ? (
          <View className="flex-1">
            <Text className="text-xs text-muted">Restaurants</Text>
            <Text
              style={monoText}
              className="mt-1 text-base font-semibold text-ink">
              {String(summary.restaurants.length).padStart(2, '0')}
            </Text>
          </View>
        ) : null}
      </View>
    </View>
  );
}
