import uuid from 'react-native-uuid';

export const newIdempotencyKey = (): string => String(uuid.v4());
