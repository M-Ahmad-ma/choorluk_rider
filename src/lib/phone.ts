/**
 * The API accepts several phone formats, but the restaurant may have saved the
 * 11-digit local form. Normalise common Pakistani inputs before pairing so the
 * rider does not have to guess whether to type the leading 0 or +92.
 */
export const normalizePhone = (input: string): string => {
  const digits = input.replace(/\D/g, '');
  if (!digits) {
    return '';
  }
  if (digits.length === 10 && digits.startsWith('3')) {
    return `0${digits}`;
  }
  if (digits.length === 12 && digits.startsWith('92')) {
    return `0${digits.slice(2)}`;
  }
  return digits;
};
