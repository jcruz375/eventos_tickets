import * as SecureStore from 'expo-secure-store';
import {
  clearWalletTickets,
  loadWalletTickets,
  removeWalletTicket,
  saveWalletTickets,
  type ICachedWalletTicket,
} from './offlineWalletStorage';

jest.mock('expo-secure-store', () => {
  const store = new Map<string, string>();
  return {
    setItemAsync: jest.fn(async (key: string, value: string) => {
      store.set(key, value);
    }),
    getItemAsync: jest.fn(async (key: string) => store.get(key) ?? null),
    deleteItemAsync: jest.fn(async (key: string) => {
      store.delete(key);
    }),
  };
});

const SAMPLE_TICKET: ICachedWalletTicket = {
  id: 't-1',
  eventId: 'e-1',
  eventTitle: 'Festival',
  eventVenueName: 'Arena',
  eventStartsAt: '2026-12-20T20:00:00.000Z',
  sectorId: 's-1',
  sectorName: 'Pista',
  seatCode: null,
  ownerName: 'Alice',
  pricingTier: 'FULL',
  status: 'ACTIVE',
  transferVersion: 1,
  totpSecret: 'SECRET_1',
};

describe('offlineWalletStorage', () => {
  beforeEach(async () => {
    await clearWalletTickets();
    jest.clearAllMocks();
  });

  it('saves, loads, and removes tickets from expo-secure-store', async () => {
    await saveWalletTickets([SAMPLE_TICKET]);
    expect(SecureStore.setItemAsync).toHaveBeenCalledTimes(1);

    const loaded = await loadWalletTickets();
    expect(loaded).toHaveLength(1);
    expect(loaded[0]?.totpSecret).toBe('SECRET_1');

    await removeWalletTicket('t-1');
    const afterRemove = await loadWalletTickets();
    expect(afterRemove).toHaveLength(0);
  });
});
