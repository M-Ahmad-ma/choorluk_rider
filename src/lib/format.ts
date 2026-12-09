export const formatMoney = (value: number, currency = 'PKR'): string =>
  `${currency} ${Math.round(value).toLocaleString('en-PK')}`;

export const formatAge = (seconds: number): string => {
  if (seconds < 60) {
    return 'just now';
  }
  if (seconds < 3600) {
    return `${Math.floor(seconds / 60)}m ago`;
  }
  if (seconds < 86400) {
    return `${Math.floor(seconds / 3600)}h ago`;
  }
  return `${Math.floor(seconds / 86400)}d ago`;
};

export const formatTime = (iso?: string | null): string => {
  if (!iso) {
    return '—';
  }
  return new Date(iso).toLocaleTimeString('en-PK', {
    hour: 'numeric',
    minute: '2-digit',
  });
};

export const formatDate = (iso?: string | null): string => {
  if (!iso) {
    return '—';
  }
  return new Date(iso).toLocaleDateString('en-PK', {
    day: 'numeric',
    month: 'short',
  });
};

export const initialsOf = (name: string): string =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map(part => part[0]?.toUpperCase() ?? '')
    .join('');

const pad = (value: number): string => String(value).padStart(2, '0');

export const toIsoDate = (date = new Date()): string =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

export const yesterdayIsoDate = (): string => {
  const date = new Date();
  date.setDate(date.getDate() - 1);
  return toIsoDate(date);
};
