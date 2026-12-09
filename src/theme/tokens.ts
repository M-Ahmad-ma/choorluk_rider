/**
 * Tokens extracted from https://choorluk.com
 *
 * Light-first, matching the site: white surfaces, black hero sections and a
 * single deep-red signal (#A90A14). Tailwind config mirrors these values for
 * className usage; this file is for SVG, Leaflet and programmatic styles.
 */
export const palette = {
  brand50: '#FDF2F3',
  brand100: '#FBE3E5',
  brand200: '#F6C7CB',
  brand300: '#ED9AA1',
  brand400: '#DE5B67',
  brand500: '#A90A14',
  brand600: '#8A0810',
  brand700: '#6E060D',

  coal: '#0B0B0C',
  paper: '#FFFFFF',
  mist: '#F5F5F5',
  line: '#E5E5E5',
  ink: '#111111',
  muted: '#6B7280',

  success: '#15803D',
  successSoft: '#DCFCE7',
  warning: '#B45309',
  warningSoft: '#FEF3C7',
  info: '#1D4ED8',
  infoSoft: '#DBEAFE',
} as const;

export const statusMeta = {
  assigned: { label: 'Assigned', tone: 'warning' },
  picked_up: { label: 'On the way', tone: 'info' },
  delivered: { label: 'Delivered', tone: 'success' },
  failed: { label: 'Not delivered', tone: 'brand' },
  cancelled: { label: 'Cancelled', tone: 'neutral' },
} as const;
