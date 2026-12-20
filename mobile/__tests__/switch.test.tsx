import React from 'react';
import { TextInput } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import ReactTestRenderer, { act } from 'react-test-renderer';
import App from '../App';

// Made-up account, no network.
jest.mock('../src/supabase', () => require('../store/sample-supabase'));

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
const weight = () => app.root.findAllByType(TextInput).find(n => String(n.props.accessibilityLabel).startsWith('Body weight'))!;

beforeEach(() => AsyncStorage.clear());
afterEach(() => act(async () => app.unmount()));

test('the chooser shows once, then the app opens on the last one used', async () => {
  await open();
  await press('Open progresshub fit');
  expect(byLabel('Open progresshub fit')).toHaveLength(0);
  expect(await AsyncStorage.getItem('product')).toBe('Fit');
  await press('X impressions');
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
  await press('X impressions');
  expect(await AsyncStorage.getItem('product')).toBe('X');
  await press('Fitness');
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
  await press('Fitness', byLabel('Fitness').length - 1);
  expect(await AsyncStorage.getItem('product')).toBe('Fit');
  expect(account()).toBe(0);
});
