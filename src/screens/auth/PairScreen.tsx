import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  ArrowLeft,
  ArrowRight,
  Bike,
  KeyRound,
  Phone,
} from 'lucide-react-native';
import { Button, Screen, TextField, useToast } from '../../components/ui';
import { useAuthStore } from '../../store/authStore';
import { ApiError } from '../../services/http';
import { normalizePhone } from '../../lib/phone';
import type { PairScreenProps } from '../../navigation/types';

const deviceName = (): string =>
  Platform.OS === 'ios' ? 'iPhone' : 'Android phone';

export function PairScreen({ navigation, route }: PairScreenProps) {
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const mode = route.params?.mode === 'add' ? 'add' : 'pair';
  const isAdd = mode === 'add';

  const pair = useAuthStore(state => state.pair);
  const addRestaurant = useAuthStore(state => state.addRestaurant);
  const busy = useAuthStore(state => state.busy);
  const rider = useAuthStore(state => state.rider);

  const [phone, setPhone] = useState(isAdd ? rider?.phone ?? '' : '');
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    const normalizedPhone = normalizePhone(phone);
    if (!normalizedPhone) {
      setError('Enter the phone number the restaurant saved for you.');
      return;
    }
    if (!/^\d{6}$/.test(code.trim())) {
      setError('Enter the 6-digit code from the restaurant screen.');
      return;
    }

    setError(null);
    try {
      if (isAdd) {
        const name = await addRestaurant(normalizedPhone, code.trim(), deviceName());
        toast(`Added ${name}`);
        navigation.goBack();
      } else {
        await pair(normalizedPhone, code.trim(), deviceName());
      }
    } catch (caught) {
      if (caught instanceof ApiError) {
        setError(caught.message);
      } else {
        setError('Could not connect. Try again.');
      }
    }
  };

  return (
    <Screen edges={['bottom']} statusBarStyle="light-content">
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          className="flex-1"
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ flexGrow: 1 }}>
          <View
            className="bg-coal px-6 pb-9"
            style={{ paddingTop: insets.top + 12 }}>
            <View className="flex-row items-center justify-between">
              <View className="flex-row items-center gap-2.5">
                {isAdd && navigation.canGoBack() ? (
                  <Pressable
                    onPress={() => navigation.goBack()}
                    hitSlop={10}
                    accessibilityRole="button"
                    accessibilityLabel="Go back"
                    className="mr-1 h-9 w-9 items-center justify-center rounded-lg bg-white/10 active:bg-white/20">
                    <ArrowLeft color="#FFFFFF" size={18} />
                  </Pressable>
                ) : null}
                <View className="h-9 w-9 items-center justify-center rounded-lg bg-brand-500">
                  <Bike color="#FFFFFF" size={18} strokeWidth={2.2} />
                </View>
                <View>
                  <Text className="text-lg font-semibold text-white">
                    choorluk
                  </Text>
                  <Text className="text-[11px] font-medium text-brand-300">
                    rider
                  </Text>
                </View>
              </View>
              <Text className="text-xs text-white/50">v1</Text>
            </View>

            <Text className="mt-10 text-[32px] font-semibold leading-9 tracking-tight text-white">
              {isAdd ? 'Add another restaurant' : 'Connect a restaurant'}
            </Text>
            <Text className="mt-2 max-w-[310px] text-sm leading-5 text-white/60">
              {isAdd
                ? 'Use the code from this restaurant’s Connect app screen. Your phone is pre-filled.'
                : 'Ask the counter for a pairing code. You can add more restaurants later from the home header.'}
            </Text>
          </View>

          <View className="flex-1 px-6 pb-5 pt-7">
            <TextField
              label="Phone number"
              icon={Phone}
              value={phone}
              onChangeText={value => {
                setPhone(value);
                setError(null);
              }}
              placeholder="0300 1234567"
              keyboardType="phone-pad"
              autoComplete="tel"
              returnKeyType="next"
              autoFocus={!isAdd}
              containerClassName="mb-4"
            />

            <TextField
              label="6-digit code"
              icon={KeyRound}
              value={code}
              onChangeText={value => {
                setCode(value.replace(/[^0-9]/g, '').slice(0, 6));
                setError(null);
              }}
              placeholder="108230"
              keyboardType="number-pad"
              maxLength={6}
              returnKeyType="done"
              autoFocus={isAdd}
              onSubmitEditing={submit}
              style={{ letterSpacing: 6, fontSize: 20 }}
            />

            {error ? (
              <Text className="mt-4 text-sm text-brand-600">{error}</Text>
            ) : null}

            <Button
              label={isAdd ? 'Add restaurant' : 'Connect restaurant'}
              icon={ArrowRight}
              size="lg"
              loading={busy}
              onPress={submit}
              className="mt-6"
            />

            <Text className="mt-4 text-center text-xs leading-4 text-muted">
              {isAdd
                ? 'Each restaurant gives you its own 6-digit code.'
                : 'The code is valid for 10 minutes and can only be used once.'}
            </Text>

            <Text className="mt-auto pt-10 text-center text-xs text-muted">
              Your phone is your rider ID across Choorluk restaurants.
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}
