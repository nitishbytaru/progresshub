import React from 'react';
import { Modal } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { NavigationContainer } from '@react-navigation/native';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { addDays, withDeltas } from '../../src/lib/progress';
import { DailyGains } from '../src/daily-gains';
import { Deadline, Forecasts } from '../src/screens/analytics';

let app: ReactTestRenderer.ReactTestRenderer;
const render = (ui: React.ReactElement) => act(async () => { app = ReactTestRenderer.create(ui); });
const labels = () => app.root.findAll(n => typeof n.props.accessibilityLabel === 'string').map(n => n.props.accessibilityLabel as string);
const press = (match: RegExp) => act(async () => app.root.findAll(n => n.props.onPress && match.test(n.props.accessibilityLabel ?? n.props.label ?? ''))[0].props.onPress());
const windows = () => app.root.findAllByType(Modal).length;
beforeEach(() => { jest.useFakeTimers(); });
afterEach(async () => { await act(async () => app.unmount()); jest.useRealTimers(); });

// Monday Nov 30 to Wednesday Dec 9: 1,000 a day, then 2,000 a day.
const rows = withDeltas(Array.from({ length: 10 }, (_, i) => ({ date: addDays('2026-11-30', i), total: 1000 * (i + 1) + 1000 * Math.max(0, i - 6) })));

test('daily gains: the card says the week, its window has each day and the weeks before', async () => {
  await render(<DailyGains rows={rows} today="2026-12-09" />);
  expect(labels()).toContain('Daily gains, Dec 7 – 13: +6,000, up 200% on the week before. Show each day');
  expect(windows()).toBe(0);
  await press(/^Daily gains/);
  expect(labels()).toEqual(expect.arrayContaining(['A day: 2,000', 'Dec 8: +2,000, best day']));
  await press(/^Nov 30 – Dec 6/);
  expect(labels()).toEqual(expect.arrayContaining(['A day: 1,000', 'Dec 1: +1,000, good day']));
  await press(/^Close/);
  expect(windows()).toBe(0);
});

test('daily gains: today only joins the comparison once it is logged', async () => {
  // Thursday, not logged yet: three days against the same three, not four.
  const steady = withDeltas(Array.from({ length: 10 }, (_, i) => ({ date: addDays('2026-11-30', i), total: 1000 * (i + 1) })));
  await render(<DailyGains rows={steady} today="2026-12-10" />);
  // The very first log has no gain, so the week before counts two of its three days.
  expect(labels()).toContain('Daily gains, Dec 7 – 13: +3,000, up 50% on the week before. Show each day');
});

test('your road: the title opens the numbers behind the graph', async () => {
  await render(<Forecasts rows={rows} />);
  await press(/^Your road/);
  expect(labels()).toEqual(expect.arrayContaining(['Start, Nov 30: 1,000', 'Latest, Dec 9: 13,000', 'Best day, Dec 7: +2,000']));
  expect(labels().some(l => /^Next stop 25,000, 12,000 to go/.test(l))).toBe(true);
});

test('deadline: the window has the plan, and a new day is saved', async () => {
  await AsyncStorage.clear();
  const share = jest.fn();
  await render(<NavigationContainer><Deadline uid="me" total={13000} from="2026-12-09" today="2026-12-09" pace={1000} onShare={share} /></NavigationContainer>);
  expect(labels()).toContain('Beat your deadline, Dec 31, 2026, 22 days left: 465K short. Show the plan or change the day');
  await press(/^Beat your deadline/);
  expect(labels()).toEqual(expect.arrayContaining(['Days left: 22', 'To go: 487,000', 'Your pace: +1,000 a day, 465K short']));
  await press(/^Target day/);
  await press(/^Dec 30, 2026/);
  expect(await AsyncStorage.getItem('cache:me:target')).toBe('2026-12-30');
  expect(labels()).toContain('Days left: 21');
  await press(/^Share your target/);
  expect(share).toHaveBeenCalled();
  expect(windows()).toBe(0);
});
