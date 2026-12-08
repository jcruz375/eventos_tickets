import * as SecureStore from 'expo-secure-store';
import { SECURE_STORAGE_KEYS } from './constants';

export interface IStoredTokens {
  accessToken: string;
  refreshToken: string;
}

export interface ITokenStorage {
  getTokens(): Promise<IStoredTokens | null>;
  setTokens(tokens: IStoredTokens): Promise<void>;
  clearTokens(): Promise<void>;
}

export const secureTokenStorage: ITokenStorage = {
  async getTokens(): Promise<IStoredTokens | null> {
    const [accessToken, refreshToken] = await Promise.all([
      SecureStore.getItemAsync(SECURE_STORAGE_KEYS.ACCESS_TOKEN),
      SecureStore.getItemAsync(SECURE_STORAGE_KEYS.REFRESH_TOKEN),
    ]);
    if (!accessToken || !refreshToken) {
      return null;
    }
    return { accessToken, refreshToken };
  },

  async setTokens(tokens: IStoredTokens): Promise<void> {
    await Promise.all([
      SecureStore.setItemAsync(SECURE_STORAGE_KEYS.ACCESS_TOKEN, tokens.accessToken),
      SecureStore.setItemAsync(SECURE_STORAGE_KEYS.REFRESH_TOKEN, tokens.refreshToken),
    ]);
  },

  async clearTokens(): Promise<void> {
    await Promise.all([
      SecureStore.deleteItemAsync(SECURE_STORAGE_KEYS.ACCESS_TOKEN),
      SecureStore.deleteItemAsync(SECURE_STORAGE_KEYS.REFRESH_TOKEN),
    ]);
  },
};
