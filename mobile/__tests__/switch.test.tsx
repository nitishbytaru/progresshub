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
const TO_FIT = 'progresshub X. Switch to Fit';
const TO_X = 'progresshub FIT. Switch to X';
const message = () => app.root.findAllByType(TextInput).find(n => n.props.accessibilityLabel === 'Message Coach Dumbo')!;

beforeEach(() => AsyncStorage.clear());
afterEach(() => act(async () => app.unmount()));

test('the chooser shows once, then the app opens on the last one used', async () => {
  await open();
  await press('Open progresshub fit');
  expect(byLabel('Open progresshub fit')).toHaveLength(0);
  expect(await AsyncStorage.getItem('product')).toBe('Fit');
  await cross(TO_X);
  expect(await AsyncStorage.getItem('product')).toBe('X');
  await act(async () => app.unmount());
  await open();
  expect(byLabel('Open progresshub fit')).toHaveLength(0);
  expect(byLabel(TO_FIT).length).toBeGreaterThan(0);
});

test('switching away and back keeps the open tab and a half-typed message', async () => {
  await AsyncStorage.setItem('product', 'Fit');
  await open();
  const coach = app.root.findAll(n => n.props.onPress && /^Coach(,|$)/.test(String(n.props['aria-label'] ?? n.props.accessibilityLabel ?? '')));
  await act(async () => { coach[0].props.onPress({ preventDefault() {}, defaultPrevented: false }); });
  await settle();
  await act(async () => { message().props.onChangeText('Why legs'); });
  await cross(TO_X);
  expect(await AsyncStorage.getItem('product')).toBe('X');
  await cross(TO_FIT);
  expect(await AsyncStorage.getItem('product')).toBe('Fit');
  expect(message().props.value).toBe('Why legs');
});

test('the switch works from the account screen', async () => {
  await AsyncStorage.setItem('product', 'X');
  await open();
  await press('Profile');
  const account = () => app.root.findAll(n => n.props.accessibilityLabel === 'Public profile').length;
  expect(account()).toBeGreaterThan(0);
  // The header of the screen on top comes last in the tree.
  await cross(TO_FIT, byLabel(TO_FIT).length - 1);
  expect(await AsyncStorage.getItem('product')).toBe('Fit');
  expect(account()).toBe(0);
});

test('a double tap crosses once', async () => {
  await AsyncStorage.setItem('product', 'X');
  await open();
  mockPlay.mockClear();
  const fit = byLabel(TO_FIT)[0].props.onPress;
  await act(async () => { fit(); fit(); });
  for (let i = 0; crossing() && i < 80; i++) await settle();
  expect(crossing()).toBe(false);
  expect(mockPlay.mock.calls).toEqual([['to_fit']]);
  expect(await AsyncStorage.getItem('product')).toBe('Fit');
});
