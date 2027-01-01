import React from 'react';
import { Text } from 'react-native';
import * as iap from 'react-native-iap';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { AuthProvider } from '../src/auth';
import { csv, exportFiles } from '../src/export';
import { ExportRow } from '../src/export-row';
import { ThemeProvider, race } from '../src/theme';
import { supabase } from '../store/sample-supabase';

jest.mock('../src/supabase', () => require('../store/sample-supabase'));
const mockSave = jest.fn(async (..._: unknown[]) => true);
jest.mock('../src/specs/NativeFiles', () => ({ __esModule: true, default: { saveZip: (...a: unknown[]) => mockSave(...a) } }));

const store = iap as unknown as Record<string, jest.Mock>;
const PRODUCT = [{ id: 'data_export', displayPrice: '$1.99' }];
const bought = (more = {}) => ({ productId: 'data_export', purchaseToken: 't', purchaseState: 'purchased', isAcknowledgedAndroid: false, ...more });
/** What Google's window answers once it opens. */
const answers = (event: 'purchaseUpdatedListener' | 'purchaseErrorListener', value: unknown) => store.requestPurchase.mockImplementation(async () => { store[event].mock.calls.at(-1)![0](value); return null; });

let app: ReactTestRenderer.ReactTestRenderer;
const settle = () => act(async () => { await new Promise<void>(done => setTimeout(done, 40)); });
const button = (label: string) => app.root.findAll(n => typeof n.props.onPress === 'function' && n.props.label === label)[0];
const press = async (label: string) => { await act(async () => { button(label).props.onPress(); }); await settle(); };
const says = (text: string) => app.root.findAllByType(Text).some(n => [n.props.children].flat().join('') === text);
const open = async () => {
  await act(async () => { app = ReactTestRenderer.create(<AuthProvider><ThemeProvider value={race}><ExportRow /></ThemeProvider></AuthProvider>); });
  await settle();
  await press('Export data');
};
beforeEach(() => {
  jest.clearAllMocks();
  store.getAvailablePurchases.mockResolvedValue([]);
  store.fetchProducts.mockResolvedValue(PRODUCT);
});
afterEach(async () => { if (app) await act(async () => app.unmount()); });

test('a cell with commas, quotes or a formula stays one piece of text', () => {
  expect(csv(['a', 'b'], [{ a: 'Rice, "white"', b: '=1+1' }, { a: null, b: -2 }, { a: ['chest', 'back'], b: false }])).toBe('\uFEFFa,b\r\n"Rice, ""white""",\'=1+1\r\n,-2\r\n"chest, back",false\r\n');
});

test('only your own rows, all of them, past the first thousand', async () => {
  const before = (await supabase.from('weight_logs').select('*').eq('user_id', 'me')).data.length;
  const many = Array.from({ length: 1000 }, (_, i) => ({ user_id: 'me', day: new Date(Date.UTC(2010, 0, 1 + i)).toISOString().slice(0, 10), kg: 70, gym: false, muscles: [] }));
  await supabase.from('weight_logs').insert(many);
  const files = new Map((await exportFiles('me')).map(f => [f.name, f.text]));
  const lines = (name: string) => files.get(name)!.trim().split('\r\n').slice(1);
  expect(lines('weight-and-gym-days.csv')).toHaveLength(before + 1000);
  expect(new Set(lines('weight-and-gym-days.csv')).size).toBe(before + 1000);
  const mine = (await supabase.from('progress_entries').select('*').eq('user_id', 'me')).data.length;
  expect(lines('x-impressions.csv')).toHaveLength(mine);
  expect(files.get('workout-sets.csv')).toContain('Bench press');
  expect(files.get('coach-chats.csv')).toContain(',coach,');
  await supabase.from('weight_logs').delete().lte('day', '2013-01-01');
});

test('buying confirms the purchase, then saves the file', async () => {
  answers('purchaseUpdatedListener', bought());
  await open();
  expect(mockSave).not.toHaveBeenCalled();
  await press('Buy · $1.99');
  expect(store.finishTransaction).toHaveBeenCalledWith({ purchase: bought(), isConsumable: false });
  expect(mockSave).toHaveBeenCalledTimes(1);
  expect(says('Saved.')).toBe(true);
  expect(button('Save file')).toBeTruthy();
});

test('closing, failing or waiting on the payment gives no file', async () => {
  await open();
  for (const code of ['user-cancelled', 'service-error']) {
    answers('purchaseErrorListener', { code });
    await press('Buy · $1.99');
  }
  expect(says("The payment didn't go through. Try again.")).toBe(true);
  answers('purchaseUpdatedListener', bought({ purchaseState: 'pending' }));
  await press('Buy · $1.99');
  expect(button('Buy').props.disabled).toBe(true);
  expect(store.finishTransaction).not.toHaveBeenCalled();
  expect(mockSave).not.toHaveBeenCalled();
});

test('someone who owns it saves without paying, and a closed picker is not an error', async () => {
  store.getAvailablePurchases.mockResolvedValue([bought({ isAcknowledgedAndroid: true })]);
  mockSave.mockResolvedValueOnce(false);
  await open();
  await press('Save file');
  expect(store.requestPurchase).not.toHaveBeenCalled();
  expect(says('Saved.')).toBe(false);
});

test('with nothing on sale there is nothing to buy', async () => {
  store.fetchProducts.mockResolvedValue([]);
  await open();
  expect(button('Buy').props.disabled).toBe(true);
  expect(says("Export isn't on sale yet.")).toBe(true);
});
