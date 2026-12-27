/**
 * @format
 */
import * as Keychain from 'react-native-keychain';

jest.mock('@/api/services', () => ({ authService: { login: jest.fn(), refresh: jest.fn(), logout: jest.fn(), me: jest.fn() } }));
jest.mock('@/api/client', () => ({
  ...jest.requireActual('@/api/client'),
  setRefreshHandler: jest.fn(),
  setAccountDeactivatedHandler: jest.fn(),
}));

import { authService } from '@/api/services';
import { setAccountDeactivatedHandler, setRefreshHandler } from '@/api/client';
import { useAuthStore } from '@/state/authStore';
import { createWriteQueue } from '@/shared/offline/writeQueue';
import type { QueuedWrite, QueueStorage } from '@/shared/offline/types';

const refresh = (setRefreshHandler as jest.Mock).mock.calls[0][0] as () => Promise<string>;
const deactivated = (setAccountDeactivatedHandler as jest.Mock).mock.calls[0][0] as () => void;
const INACTIVE = { status: 403, message: 'Your account has been deactivated.', details: { code: 'account_inactive' } };
const user = { id: 'u1', email: 'a@b.c', displayName: null, username: null, role: 'branch_manager' as const, branchId: 'b1', branchName: 'B', mustChangePassword: false };

describe('authStore — a deactivated account', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (Keychain.getGenericPassword as jest.Mock).mockResolvedValue({ username: 'refreshToken', password: 'r' });
    useAuthStore.setState({ status: 'signedIn', user, accessToken: 'a', accountDeactivated: false });
  });
  const expectOut = () => {
    expect(useAuthStore.getState()).toMatchObject({ status: 'signedOut', user: null, accessToken: null, accountDeactivated: true });
    expect(Keychain.resetGenericPassword).toHaveBeenCalled();
  };

  it('is signed out when a request is refused', () => {
    deactivated();
    expectOut();
  });
  it('is signed out when a token renewal is refused', async () => {
    (authService.refresh as jest.Mock).mockRejectedValue(INACTIVE);
    await expect(refresh()).resolves.toBe('rejected');
    expectOut();
  });
  it('is told why at the next launch, and the message goes once a sign-in works', async () => {
    useAuthStore.setState({ user: null, accessToken: null });
    (authService.refresh as jest.Mock).mockRejectedValue(INACTIVE);
    await useAuthStore.getState().bootstrap();
    expectOut();
    (authService.login as jest.Mock).mockResolvedValue({ accessToken: 'n', refreshToken: 'n', user });
    await useAuthStore.getState().login('a@b.c', 'pw', false);
    expect(useAuthStore.getState().accountDeactivated).toBe(false);
  });
});

describe('write queue — entries belong to whoever made them', () => {
  function setup(executor: jest.Mock) {
    const rows = new Map<string, QueuedWrite>();
    const storage: QueueStorage = {
      insert: async (w) => void rows.set(w.id, w),
      update: async (id, patch) => void rows.set(id, { ...rows.get(id)!, ...patch }),
      remove: async (id) => void rows.delete(id),
      all: async () => [...rows.values()],
    };
    const who = { id: 'u1' as string | null };
    const queue = createWriteQueue({ storage, executor, currentUserId: () => who.id });
    const add = (key: string) => queue.enqueue({ endpoint: '/sales', method: 'post', payload: {}, idempotencyKey: key });
    return { queue, who, add };
  }

  it('keeps a deactivated user’s entries, never sends them as someone else, and sends them after reactivation', async () => {
    const executor = jest.fn().mockRejectedValueOnce(INACTIVE).mockResolvedValue(undefined);
    const t = setup(executor);
    await t.add('mine');
    await t.queue.flush();
    // Refused because of the account, not the entry: still waiting, no attempt spent.
    expect(await t.queue.all()).toEqual([expect.objectContaining({ id: 'mine', status: 'pending', attempts: 0, ownerId: 'u1' })]);

    t.who.id = null;
    await t.queue.flush();
    t.who.id = 'u2';
    await t.add('theirs');
    await t.queue.flush();
    expect(executor.mock.calls.map(([w]) => w.id)).toEqual(['mine', 'theirs']);
    expect((await t.queue.all()).map((w) => w.id)).toEqual(['mine']);

    t.who.id = 'u1';
    await t.queue.flush();
    expect(await t.queue.all()).toEqual([]);
  });

  it('stops part-way when the account is deactivated during a sync', async () => {
    const executor = jest.fn();
    const t = setup(executor);
    executor.mockImplementation(async () => { t.who.id = null; throw INACTIVE; });
    await t.add('one');
    await t.add('two');
    await t.queue.flush();
    expect(executor).toHaveBeenCalledTimes(1);
    expect((await t.queue.all()).map((w) => w.status)).toEqual(['pending', 'pending']);
  });
});
