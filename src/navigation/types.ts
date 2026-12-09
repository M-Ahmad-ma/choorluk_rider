import type { NativeStackScreenProps } from '@react-navigation/native-stack';

export type RootStackParamList = {
  Pair: { mode?: 'pair' | 'add' } | undefined;
  Home: undefined;
  Delivery: { deliveryId: number };
  Map: { deliveryId: number };
};

export type PairScreenProps = NativeStackScreenProps<RootStackParamList, 'Pair'>;
export type HomeScreenProps = NativeStackScreenProps<RootStackParamList, 'Home'>;
export type DeliveryScreenProps = NativeStackScreenProps<
  RootStackParamList,
  'Delivery'
>;
export type MapScreenProps = NativeStackScreenProps<RootStackParamList, 'Map'>;
