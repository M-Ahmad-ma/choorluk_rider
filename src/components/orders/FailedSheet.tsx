import React, { useEffect, useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { Check, XCircle } from 'lucide-react-native';
import { Button, Sheet } from '../ui';
import { newIdempotencyKey } from '../../lib/idempotency';
import type { Delivery, FailReason } from '../../types';

const REASONS: Array<{ value: FailReason; label: string }> = [
  { value: 'customer_unreachable', label: 'Customer unreachable' },
  { value: 'wrong_address', label: 'Wrong or incomplete address' },
  { value: 'customer_refused', label: 'Customer refused the order' },
  { value: 'vehicle_problem', label: 'Vehicle problem' },
  { value: 'other', label: 'Other' },
];

interface FailedSheetProps {
  delivery: Delivery | null;
  onClose: () => void;
  onConfirm: (
    reason: FailReason,
    note: string | undefined,
    idempotencyKey: string,
  ) => Promise<void>;
}

export function FailedSheet({
  delivery,
  onClose,
  onConfirm,
}: FailedSheetProps) {
  const [reason, setReason] = useState<FailReason | null>(null);
  const [note, setNote] = useState('');
  const [key, setKey] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (delivery) {
      setReason(null);
      setNote('');
      setKey(newIdempotencyKey());
      setError(null);
      setSubmitting(false);
    }
  }, [delivery]);

  if (!delivery) {
    return null;
  }

  const submit = async () => {
    if (!reason) {
      setError('Choose a reason.');
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      await onConfirm(reason, note.trim() || undefined, key);
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : 'Could not update delivery.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Sheet
      visible={Boolean(delivery)}
      onClose={onClose}
      title="Couldn’t deliver"
      subtitle={`#${delivery.bill_no} · ${delivery.customer.name}`}>
      <View className="overflow-hidden rounded-xl border border-line">
        {REASONS.map((option, index) => {
          const selected = option.value === reason;
          return (
            <Pressable
              key={option.value}
              onPress={() => {
                setReason(option.value);
                setError(null);
              }}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              className={`flex-row items-center justify-between px-4 py-3.5 active:bg-mist ${
                index > 0 ? 'border-t border-line' : ''
              }`}>
              <Text
                className={`flex-1 text-sm ${
                  selected ? 'font-medium text-ink' : 'text-muted'
                }`}>
                {option.label}
              </Text>
              <View
                className={`h-5 w-5 items-center justify-center rounded-full border ${
                  selected ? 'border-brand-500 bg-brand-500' : 'border-line'
                }`}>
                {selected ? (
                  <Check color="#FFFFFF" size={12} strokeWidth={3} />
                ) : null}
              </View>
            </Pressable>
          );
        })}
      </View>

      <View className="mt-4">
        <Text className="mb-1.5 text-sm font-medium text-ink">
          Note (optional)
        </Text>
        <TextInput
          value={note}
          onChangeText={value => setNote(value.slice(0, 200))}
          placeholder="e.g. Phone switched off"
          placeholderTextColor="#9CA3AF"
          selectionColor="#A90A14"
          maxLength={200}
          multiline
          className="min-h-[72px] rounded-xl border border-line bg-paper px-4 py-3 text-sm text-ink"
          textAlignVertical="top"
        />
        <Text className="mt-1 text-right text-[11px] text-muted">
          {note.length}/200
        </Text>
      </View>

      {error ? (
        <Text className="mt-3 text-sm text-brand-600">{error}</Text>
      ) : null}

      <Button
        label="Confirm"
        variant="danger"
        icon={XCircle}
        loading={submitting}
        disabled={!reason}
        onPress={submit}
        className="mt-4"
      />
      <Text className="mt-2.5 text-center text-xs text-muted">
        Return the food to the restaurant.
      </Text>
    </Sheet>
  );
}
