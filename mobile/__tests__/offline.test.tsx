import React from 'react';
import { Text } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { AuthProvider, useSession } from '../src/auth';
import { signOut } from '../src/data';
import { saveDay } from '../src/fit-data';
import { putWorkout, readCarried, readWorkout, syncWorkout, type Workout } from '../src/workout';
import { addDays, forecast } from '../../src/lib/progress';
import { numText, rowKg } from '../../src/lib/fit-sheet';

const mockAuth = { stored: null as unknown, asked: 0, listener: (_event: string, _session: unknown) => {} };
jest.mock('../src/supabase', () => {
  const sample = require('../store/sample-supabase');
  return {
    ...sample,
    storedSession: async () => mockAuth.stored,
    supabase: { ...sample.supabase, from: sample.supabase.from.bind(sample.supabase), auth: { ...sample.supabase.auth, getSession: () => { mockAuth.asked++; return mockAuth.stored ? new Promise(() => {}) : Promise.resolve({ data: { session: { user: { id: 'me' } } } }); }, onAuthStateChange: (fn: typeof mockAuth.listener) => { mockAuth.listener = fn; return { data: { subscription: { unsubscribe() {} } } }; } } },
  };
});
jest.mock('../src/fit-data', () => ({ ...jest.requireActual('../src/fit-data'), saveDay: jest.fn() }));

const settle = () => act(async () => { await new Promise<void>(done => setTimeout(done, 20)); });
beforeEach(() => AsyncStorage.clear());

test('an expired login with no signal opens the app; only a sign-out closes it', async () => {
  mockAuth.stored = { refresh_token: 'r', user: { id: 'me' } };
  const Who = () => { const { session, ready } = useSession(); return <Text>{ready ? session?.user.id ?? 'sign in' : 'loading'}</Text>; };
  let app!: ReactTestRenderer.ReactTestRenderer;
  await act(async () => { app = ReactTestRenderer.create(<AuthProvider><Who /></AuthProvider>); });
  await settle();
  const shows = () => app.root.findByType(Text).props.children;
  expect(shows()).toBe('me');
  await act(async () => mockAuth.listener('INITIAL_SESSION', null));
  expect(shows()).toBe('me');
  await act(async () => mockAuth.listener('SIGNED_OUT', null));
  expect(shows()).toBe('sign in');
  await act(async () => app.unmount());
  mockAuth.stored = null;
});

const day = '2026-12-20';
const workout: Workout = { day, at: 1, rev: 'a', unit: 'kg', gym: true, muscles: ['chest'], kept: ['chest'], blocks: [], removed: [], queue: [], kg: null, carry: 70, own: [], cur: null, entries: {}, short: null, live: false, open: false, pending: true };

test('a carried weight is remembered when only the sets failed', async () => {
  putWorkout('me', workout);
  (saveDay as jest.Mock).mockResolvedValueOnce({ error: 'offline', carried: true }).mockResolvedValueOnce({ error: null, carried: false });
  expect(await syncWorkout('me', day)).toBe('offline');
  expect(await syncWorkout('me', day)).toBeNull();
  expect(await readCarried('me')).toEqual([day]);
});

test("deleting an account leaves another account's unsent workout alone", async () => {
  putWorkout('me', workout);
  putWorkout('other', workout);
  await readWorkout('me', day);
  await signOut(true);
  expect(await readWorkout('me', day)).toBeNull();
  expect(await readWorkout('other', day)).not.toBeNull();
});

test('a pace that would take centuries is no forecast', () => {
  expect(forecast(1001, 1 / 7, '2026-12-24')).toBeNull();
  expect(forecast(499_000, 1, '2026-12-24')).toEqual({ daysLeft: 1000, etaDate: addDays('2026-12-24', 1000) });
});

test('pound plates read back as they were typed', () => {
  for (let lb = 2.5; lb <= 1320; lb += 2.5) expect(numText(rowKg({ weight: String(lb) }, 'lb'), 'lb')).toBe(String(lb));
});
