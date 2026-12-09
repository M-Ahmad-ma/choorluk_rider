export interface LatLng {
  latitude: number;
  longitude: number;
}

export interface Restaurant {
  slug: string;
  name: string;
  phone: string;
  address: string;
  lat: number;
  lng: number;
  paired_at?: string;
}

export interface Rider {
  id: number;
  name: string;
  phone: string;
  on_duty: boolean;
  restaurants: Restaurant[];
}

export type DeliveryStatus =
  | 'assigned'
  | 'picked_up'
  | 'delivered'
  | 'failed'
  | 'cancelled';

export type FailReason =
  | 'customer_unreachable'
  | 'wrong_address'
  | 'customer_refused'
  | 'vehicle_problem'
  | 'other';

export interface DeliveryRestaurant {
  name: string;
  slug: string;
  phone: string;
  address: string;
  lat: number;
  lng: number;
}

export interface DeliveryCustomer {
  name: string;
  phone: string;
}

export interface DeliveryItem {
  name: string;
  qty: number;
  note?: string | null;
}

export interface Delivery {
  id: number;
  status: DeliveryStatus;
  status_label: string;
  restaurant: DeliveryRestaurant;
  order_label: string;
  bill_no: number;
  customer: DeliveryCustomer;
  address: string;
  note: string | null;
  amount: number;
  collected: number | null;
  currency: string;
  app_order_code: string | null;
  waiting_for_restaurant: boolean;
  message: string | null;
  assigned_age_seconds: number;
  delivered_at: string | null;
  items?: DeliveryItem[];
  fail_reason?: string | null;
  settled?: boolean;
}

export interface SummaryRestaurant {
  restaurant: { slug: string; name: string };
  currency: string;
  active: number;
  delivered_today: number;
  cash_in_hand: number;
}

export interface RiderSummary {
  on_duty: boolean;
  cash_in_hand_total: number;
  restaurants: SummaryRestaurant[];
}

export interface PairResponse {
  token: string | null;
  restaurant: { slug: string; name: string };
  rider: Rider;
}

export type DeliveryTab = 'active' | 'today';

export type PendingActionKind = 'delivered' | 'failed';

export interface PendingDeliveryAction {
  id: number;
  kind: PendingActionKind;
  collected?: number;
  reason?: FailReason;
  note?: string;
  idempotencyKey: string;
  createdAt: number;
}
