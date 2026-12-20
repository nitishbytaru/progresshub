import React from 'react';
import { TextInput } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import ReactTestRenderer, { act } from 'react-test-renderer';
import App from '../App';

// Made-up account, no network.
jest.mock('../src/supabase', () => require('../store/sample-supabase'));
const mockPlay = jest.fn();
jest.mock('../src/specs/NativeSounds', () => ({ __esModule: true, default: { play: (name: string) => mockPlay(name) } }));

let app: ReactTestRenderer.ReactTestRenderer;
const settle = () => act(async () => { await new Promise<void>(done => setTimeout(done, 50)); });
const open = async () => {
  await act(async () => { app = ReactTestRenderer.create(<App />); });
  await settle();
};
const byLabel = (label: string) => app.root.findAll(n => n.props.accessibilityLabel === label && typeof n.props.onPress === 'function');
const press = async (label: string, at = 0) => {
  await act(async () => { byLabel(label)[at].props.onPress(); });
  await settle();
};
const crossing = () => app.root.findAll(n => n.props.testID === 'crossing').length > 0;
/** Switches app and waits for the animation to clear. */
const cross = async (label: string, at = 0) => {
  await act(async () => { byLabel(label)[at].props.onPress(); });
  expect(crossing()).toBe(true);
  for (let i = 0; crossing() && i < 80; i++) await settle();
  expect(crossing()).toBe(false);
};
const weight = () => app.root.findAllByType(TextInput).find(n => String(n.props.accessibilityLabel).startsWith('Body weight'))!;

beforeEach(() => AsyncStorage.clear());
afterEach(() => act(async () => app.unmount()));

test('the chooser shows once, then the app opens on the last one used', async () => {
  await open();
  await press('Open progresshub fit');
  expect(byLabel('Open progresshub fit')).toHaveLength(0);
  expect(await AsyncStorage.getItem('product')).toBe('Fit');
  await cross('X impressions');
  expect(await AsyncStorage.getItem('product')).toBe('X');
  await act(async () => app.unmount());
  await open();
  expect(byLabel('Open progresshub fit')).toHaveLength(0);
  expect(app.root.findAll(n => n.props.accessibilityLabel === 'Fitness' && n.props.accessibilityState?.checked === false).length).toBeGreaterThan(0);
});

test('switching away and back keeps a half-typed log', async () => {
  await AsyncStorage.setItem('product', 'Fit');
  await open();
  const log = app.root.findAll(n => n.props.onPress && /^Log(,|$)/.test(String(n.props['aria-label'] ?? n.props.accessibilityLabel ?? '')));
  await act(async () => { log[0].props.onPress({ preventDefault() {}, defaultPrevented: false }); });
  await settle();
  await act(async () => { weight().props.onChangeText('81.3'); });
  await cross('X impressions');
  expect(await AsyncStorage.getItem('product')).toBe('X');
  await cross('Fitness');
  expect(await AsyncStorage.getItem('product')).toBe('Fit');
  expect(weight().props.value).toBe('81.3');
});

test('the switch works from the account screen', async () => {
  await AsyncStorage.setItem('product', 'X');
  await open();
  await press('Profile');
  const account = () => app.root.findAll(n => n.props.accessibilityLabel === 'Public profile').length;
  expect(account()).toBeGreaterThan(0);
  // The header of the screen on top comes last in the tree.
  await cross('Fitness', byLabel('Fitness').length - 1);
  expect(await AsyncStorage.getItem('product')).toBe('Fit');
  expect(account()).toBe(0);
});

test('a double tap crosses once, and tapping the open app plays nothing', async () => {
  await AsyncStorage.setItem('product', 'X');
  await open();
  await press('X impressions');
  expect(crossing()).toBe(false);
  mockPlay.mockClear();
  const fit = byLabel('Fitness')[0].props.onPress;
  await act(async () => { fit(); fit(); });
  for (let i = 0; crossing() && i < 80; i++) await settle();
  expect(crossing()).toBe(false);
  expect(mockPlay.mock.calls).toEqual([['to_fit']]);
  expect(await AsyncStorage.getItem('product')).toBe('Fit');
});
