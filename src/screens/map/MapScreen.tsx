import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Linking,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  ArrowLeft,
  LocateFixed,
  MapPin,
  MessageSquare,
  Navigation,
  Phone,
  TriangleAlert,
} from 'lucide-react-native';
import { Button, IconButton } from '../../components/ui';
import { MAP_HTML } from '../../components/map/mapTemplate';
import { useDeliveriesStore } from '../../store/deliveriesStore';
import { useLocationStore } from '../../store/locationStore';
import { geocodeService } from '../../services/geocodeService';
import { formatMoney } from '../../lib/format';
import { monoText } from '../../theme/typography';
import type { LatLng } from '../../types';
import type { MapScreenProps } from '../../navigation/types';

export function MapScreen({ navigation, route }: MapScreenProps) {
  const insets = useSafeAreaInsets();
  const deliveryId = route.params.deliveryId;

  const active = useDeliveriesStore(state => state.active);
  const today = useDeliveriesStore(state => state.today);
  const detail = useDeliveriesStore(state => state.detail[deliveryId]);
  const fetchDetail = useDeliveriesStore(state => state.fetchDetail);
  const riderPosition = useLocationStore(state => state.position);
  const riderRef = useRef(riderPosition);

  useEffect(() => {
    riderRef.current = riderPosition;
  }, [riderPosition]);

  const listed =
    active.find(item => item.id === deliveryId) ??
    today.find(item => item.id === deliveryId);
  const delivery = useMemo(
    () =>
      detail || listed
        ? { ...(detail ?? listed!), ...(listed ?? {}) }
        : undefined,
    [detail, listed],
  );

  const webRef = useRef<React.ElementRef<typeof WebView>>(null);
  const [webReady, setWebReady] = useState(false);
  const [mapError, setMapError] = useState(false);
  const [webviewKey, setWebviewKey] = useState(0);
  const [customerCoords, setCustomerCoords] = useState<LatLng | null>(null);
  const [geocoding, setGeocoding] = useState(false);
  const [geocodeFailed, setGeocodeFailed] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    if (!delivery) {
      void fetchDetail(deliveryId).catch(caught => {
        setLoadError(
          caught instanceof Error ? caught.message : 'Could not load delivery.',
        );
      });
    }
  }, [delivery, deliveryId, fetchDetail]);

  const address = delivery?.address ?? '';

  useEffect(() => {
    if (!address) {
      return;
    }
    let cancelled = false;
    setGeocoding(true);
    setGeocodeFailed(false);
    setCustomerCoords(null);

    geocodeService
      .lookupAddress(address)
      .then(coords => {
        if (cancelled) {
          return;
        }
        setCustomerCoords(coords);
        setGeocodeFailed(!coords);
        setGeocoding(false);
      })
      .catch(() => {
        if (!cancelled) {
          setGeocodeFailed(true);
          setGeocoding(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [address]);


  const inject = useCallback((script: string) => {
    webRef.current?.injectJavaScript(`${script};true;`);
  }, []);

  useEffect(() => {
    if (!webReady || !delivery) {
      return;
    }
    const payload = {
      pickup: {
        latitude: delivery.restaurant.lat,
        longitude: delivery.restaurant.lng,
      },
      drop: customerCoords,
    };
    const rider = riderRef.current
      ? `window.__choorluk.setRider(${JSON.stringify(riderRef.current)})`
      : '';
    inject(`window.__choorluk.setData(${JSON.stringify(payload)});${rider}`);
    // delivery is intentionally read through its stable id/coordinates below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    webReady,
    delivery?.id,
    delivery?.restaurant.lat,
    delivery?.restaurant.lng,
    customerCoords,
    inject,
  ]);


  useEffect(() => {
    if (webReady && riderPosition) {
      inject(`window.__choorluk.setRider(${JSON.stringify(riderPosition)})`);
    }
  }, [webReady, riderPosition, inject]);


  const openMaps = () => {
    if (!delivery) {
      return;
    }
    const customerAddress = delivery.address?.trim();
    const destination = customerCoords
      ? `${customerCoords.latitude},${customerCoords.longitude}`
      : customerAddress;

    if (!destination) {
      Alert.alert(
        'Customer location unavailable',
        'This delivery has no customer address or pin. Contact the customer or restaurant.',
      );
      return;
    }

    void Linking.openURL(
      `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
        destination,
      )}`,
    ).catch(() =>
      Alert.alert('Could not open Maps', 'Install a maps app and try again.'),
    );
  };

  const handleMessage = (event: WebViewMessageEvent) => {
    try {
      const data = JSON.parse(event.nativeEvent.data) as { type?: string };
      if (data.type === 'ready') {
        setWebReady(true);
        setMapError(false);
      }
    } catch {
      // Ignore malformed bridge messages.
    }
  };

  if (!delivery) {
    return (
      <View className="flex-1 items-center justify-center bg-paper px-8">
        <StatusBar barStyle="dark-content" />
        {loadError ? (
          <>
            <TriangleAlert color="#B45309" size={22} />
            <Text className="mt-3 text-lg font-semibold text-ink">
              Delivery unavailable
            </Text>
            <Text className="mt-1.5 text-center text-sm text-muted">
              {loadError}
            </Text>
            <Button
              label="Back"
              variant="secondary"
              fullWidth={false}
              onPress={() => navigation.goBack()}
              className="mt-5 px-6"
            />
          </>
        ) : (
          <ActivityIndicator color="#A90A14" />
        )}
      </View>
    );
  }

  return (
    <View className="flex-1 bg-paper">
      <StatusBar barStyle="dark-content" />
      <WebView
        key={webviewKey}
        ref={webRef}
        source={{ html: MAP_HTML }}
        originWhitelist={['*']}
        javaScriptEnabled
        domStorageEnabled
        onMessage={handleMessage}
        onError={() => setMapError(true)}
        onHttpError={() => setMapError(true)}
        style={styles.webview}
        containerStyle={styles.webview}
        setBuiltInZoomControls={false}
        setDisplayZoomControls={false}
        scrollEnabled={false}
        bounces={false}
        overScrollMode="never"
        allowsLinkPreview={false}
      />

      {!webReady && !mapError ? (
        <View className="absolute inset-0 items-center justify-center bg-paper">
          <ActivityIndicator color="#A90A14" />
          <Text className="mt-3 text-sm text-muted">Loading map…</Text>
        </View>
      ) : null}

      {mapError ? (
        <View className="absolute inset-0 items-center justify-center bg-paper px-8">
          <TriangleAlert color="#B45309" size={22} />
          <Text className="mt-3 text-lg font-semibold text-ink">
            Map could not load
          </Text>
          <Text className="mt-1.5 text-center text-sm text-muted">
            Check your internet connection and try again.
          </Text>
          <Button
            label="Reload map"
            variant="secondary"
            fullWidth={false}
            onPress={() => {
              setWebReady(false);
              setMapError(false);
              setWebviewKey(current => current + 1);
            }}
            className="mt-5 px-6"
          />
        </View>
      ) : null}

      <View
        style={{ paddingTop: insets.top + 10 }}
        className="absolute left-0 right-0 top-0 flex-row items-center gap-2 px-4">
        <IconButton
          icon={ArrowLeft}
          accessibilityLabel="Go back"
          onPress={() => navigation.goBack()}
          containerClassName="bg-paper/95"
        />
        <View className="flex-1 items-center rounded-xl border border-line bg-paper/95 px-3 py-2">
          <Text style={monoText} className="text-xs font-medium text-ink">
            #{delivery.bill_no}
          </Text>
          <Text className="text-[11px] text-muted">
            {delivery.status_label}
          </Text>
        </View>
        <IconButton
          icon={LocateFixed}
          accessibilityLabel="Fit markers on map"
          onPress={() => inject('window.__choorluk.fit()')}
          containerClassName="bg-paper/95"
        />
      </View>

      <View
        style={{ paddingBottom: insets.bottom + 14 }}
        className="absolute bottom-0 left-0 right-0 rounded-t-2xl border border-b-0 border-line bg-paper px-5 pt-3">
        <View className="mb-4 h-1 w-9 self-center rounded-full bg-line" />

        <Text className="text-xs text-muted">Drop at</Text>
        <Text className="mt-1 text-xl font-semibold text-ink" numberOfLines={1}>
          {delivery.customer.name}
        </Text>

        <View className="mt-2 flex-row items-start gap-2">
          <MapPin color="#A90A14" size={14} style={{ marginTop: 2 }} />
          <Text className="flex-1 text-sm leading-5 text-muted">
            {delivery.address}
          </Text>
        </View>

        {geocoding ? (
          <Text className="mt-2 text-xs text-muted">
            Looking up the customer address…
          </Text>
        ) : geocodeFailed ? (
          <View className="mt-2 rounded-lg bg-warning-soft px-3 py-2">
            <Text className="text-xs font-medium text-warning">
              Customer pin unavailable
            </Text>
            <Text className="mt-0.5 text-xs leading-4 text-warning">
              Use the address above, or tap Navigate to open it in Google Maps.
            </Text>
          </View>
        ) : (
          <Text className="mt-2 text-xs text-muted">
            Pin based on the customer address.
          </Text>
        )}


        <View className="mt-3.5 flex-row items-center justify-between rounded-xl bg-mist px-4 py-3">
          <Text className="text-xs text-muted">
            {delivery.collected !== null ? 'Collected' : 'Collect'}
          </Text>
          <Text
            style={monoText}
            className="text-base font-semibold text-brand-600">
            {formatMoney(
              delivery.collected ?? delivery.amount,
              delivery.currency,
            )}
          </Text>
        </View>

        <View className="mt-2.5 flex-row items-center gap-2">
          <IconButton
            icon={Phone}
            accessibilityLabel="Call customer"
            onPress={() =>
              Linking.openURL(
                `tel:${delivery.customer.phone.replace(/\s/g, '')}`,
              )
            }
            containerClassName="h-[50px] w-[50px]"
          />
          <IconButton
            icon={MessageSquare}
            accessibilityLabel="Message customer"
            onPress={() =>
              Linking.openURL(
                `sms:${delivery.customer.phone.replace(/\s/g, '')}`,
              )
            }
            containerClassName="h-[50px] w-[50px]"
          />
          <Button
            label="Navigate"
            variant="secondary"
            icon={Navigation}
            onPress={openMaps}
            fullWidth={false}
            className="flex-1"
          />
        </View>

        <Button
          label="Delivery details"
          onPress={() =>
            navigation.navigate('Delivery', { deliveryId: delivery.id })
          }
          className="mt-2.5"
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  webview: { flex: 1, backgroundColor: '#FFFFFF' },
});
