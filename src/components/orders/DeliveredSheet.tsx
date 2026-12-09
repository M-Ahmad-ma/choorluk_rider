import React, { useEffect, useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { CheckCircle2 } from 'lucide-react-native';
import { Button, Sheet } from '../ui';
import { newIdempotencyKey } from '../../lib/idempotency';
import { formatMoney } from '../../lib/format';
import { monoText } from '../../theme/typography';
import type { Delivery } from '../../types';

interface DeliveredSheetProps {
  delivery: Delivery | null;
  onClose: () => void;
  onConfirm: (collected: number, idempotencyKey: string) => Promise<void>;
}

export function DeliveredSheet({
  delivery,
  onClose,
  onConfirm,
}: DeliveredSheetProps) {
  const [collected, setCollected] = useState('');
  const [key, setKey] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (delivery) {
      setCollected(String(delivery.amount));
      setKey(newIdempotencyKey());
      setError(null);
      setSubmitting(false);
    }
  }, [delivery]);

  if (!delivery) {
    return null;
  }

  const submit = async () => {
    if (!collected.trim()) {
      setError('Enter the amount you collected.');
      return;
    }
    const amount = Number(collected);
    if (!Number.isFinite(amount) || amount < 0) {
      setError('Enter a valid amount.');
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      await onConfirm(Math.round(amount), key);
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : 'Could not confirm delivery.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Sheet
      visible={Boolean(delivery)}
      onClose={onClose}
      title="Confirm delivery"
      subtitle={`#${delivery.bill_no} · ${delivery.customer.name}`}>
      <View className="flex-row items-center justify-between rounded-xl border border-line bg-mist px-4 py-3.5">
        <View>
          <Text className="text-sm text-muted">Amount to collect</Text>
          <Text style={monoText} className="mt-1 text-2xl font-semibold text-ink">
            {formatMoney(delivery.amount, delivery.currency)}
          </Text>
        </View>
        <Text className="text-xs text-muted">{delivery.currency} · cash</Text>
      </View>

      <View className="mt-5">
        <Text className="mb-1.5 text-sm font-medium text-ink">
          Cash collected
        </Text>
        <View
          className={`h-14 flex-row items-center gap-3 rounded-xl border bg-paper px-4 ${
            error ? 'border-brand-500' : 'border-line'
          }`}>
          <Text style={monoText} className="text-sm text-muted">
            {delivery.currency}
          </Text>
          <TextInput
            value={collected}
            onChangeText={value => {
              setCollected(value.replace(/[^0-9]/g, ''));
              setError(null);
            }}
            keyboardType="number-pad"
            placeholder="0"
            placeholderTextColor="#9CA3AF"
            selectionColor="#A90A14"
            style={monoText}
            className="flex-1 text-xl font-semibold text-ink"
          />
        </View>
        {error ? (
          <Text className="mt-1.5 text-xs text-brand-600">{error}</Text>
        ) : (
          <Text className="mt-1.5 text-xs text-muted">
            The restaurant confirms the bill on its next sync.
          </Text>
        )}
      </View>

      <View className="mt-6 flex-row gap-2.5">
        <Button
          label="Back"
          variant="ghost"
          onPress={onClose}
          fullWidth={false}
          className="flex-1"
        />
        <Button
          label="Confirm"
          icon={CheckCircle2}
          loading={submitting}
          onPress={submit}
          fullWidth={false}
          className="flex-[1.4]"
        />
      </View>
    </Sheet>
  );
}
