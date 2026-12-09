import React from 'react';
import { Badge, type Tone } from '../ui/Badge';
import { statusMeta } from '../../theme/tokens';
import type { DeliveryStatus } from '../../types';

const toneByStatus: Record<DeliveryStatus, Tone> = {
  assigned: 'warning',
  picked_up: 'info',
  delivered: 'success',
  failed: 'brand',
  cancelled: 'neutral',
};

export function StatusPill({
  status,
  label,
}: {
  status: DeliveryStatus;
  label?: string;
}) {
  return (
    <Badge label={label ?? statusMeta[status].label} tone={toneByStatus[status]} />
  );
}
