import * as Keychain from 'react-native-keychain';

const SERVICE = 'com.choorluk.rider.session';

export const saveToken = async (token: string): Promise<void> => {
  await Keychain.setGenericPassword('rider', token, {
    service: SERVICE,
    accessible: Keychain.ACCESSIBLE.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
  });
};

export const readToken = async (): Promise<string | null> => {
  const credentials = await Keychain.getGenericPassword({ service: SERVICE });
  return credentials ? credentials.password : null;
};

export const clearToken = async (): Promise<void> => {
  try {
    await Keychain.resetGenericPassword({ service: SERVICE });
  } catch {
    // Nothing stored.
  }
};
