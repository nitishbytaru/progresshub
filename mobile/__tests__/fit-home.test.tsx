import React from 'react';
import { Modal } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { analyze, type FitLog } from '../../src/lib/fit-stats';
import { rankMuscles } from '../src/fit-home-cards';
import { mergeWeek } from '../../src/lib/fit-coach-plan';
import { FitHomeScreen } from '../src/screens/fit-home';
import { livePlan } from '../src/week-plan';

const TODAY = '2026-12-23'; // a Wednesday
let mockData: any;
const mockNavigate = jest.fn();
jest.mock('../src/data', () => ({ ...jest.requireActual('../src/data'), localToday: () => '2026-12-23', useLoad: () => ({ data: mockData, stale: false, reload: () => undefined }) }));
jest.mock('@react-navigation/native', () => ({ ...jest.requireActual('@react-navigation/native'), useNavigation: () => ({ navigate: mockNavigate }), useFocusEffect: () => undefined }));

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

const log = (day: string, kg: number, muscles: FitLog['muscles'] = []): FitLog => ({ day, kg, gym: muscles.length > 0, muscles });
async function show(logs: FitLog[], profile: any = null) {
  mockData = { logs, gymBefore: 0, profile };
  let app!: ReactTestRenderer.ReactTestRenderer;
  await act(async () => { app = ReactTestRenderer.create(<FitHomeScreen />); });
  const labels = (): string[] => app.root.findAll(n => typeof n.props.accessibilityLabel === 'string').map(n => n.props.accessibilityLabel);
  return {
    app,
    labels,
    has: (match: RegExp) => labels().some(l => match.test(l)),
    press: (match: RegExp) => act(async () => app.root.findAll(n => n.props.onPress && match.test(n.props.accessibilityLabel ?? ''))[0].props.onPress()),
    windows: () => app.root.findAllByType(Modal).length,
    close: () => act(async () => app.unmount()),
  };
}

test('an empty account sees the empty bar, no cards', async () => {
  const p = await show([]);
  expect(p.has(/^(Weight|Train next|Gym streak)/)).toBe(false);
  expect(p.app.root.findAll(n => n.props.children === 'is empty').length).toBeGreaterThan(0);
  await p.close();
});

test('one weigh-in, no muscles, no target: every card and window still works', async () => {
  const p = await show([log(TODAY, 82.4)]);
  expect(p.has(/^Weight: 82\.4 kg\. 30 days: not enough weigh-ins yet/)).toBe(true);
  expect(p.has(/^Train next: Your pick\. No muscles logged yet/)).toBe(true);
  for (const card of [/^Weight:/, /^Train next:/, /^Gym streak: 0 weeks/]) {
    await p.press(card);
    expect(p.windows()).toBe(1);
    expect(p.has(/^To goal/)).toBe(false);
    await p.press(/^Close$/);
    expect(p.windows()).toBe(0);
  }
  await p.close();
});

test('a skipped muscle is not next until it is trained again, and can be brought back', async () => {
  const logs = [log('2026-12-22', 80, ['legs', 'abs', 'arms', 'triceps', 'biceps', 'shoulders']), log('2026-12-14', 81, ['back']), log('2026-12-10', 82, ['chest'])];
  let p = await show(logs);
  await p.press(/^Train next: Chest/);
  await p.press(/^Skip Chest/);
  expect(p.has(/^Train next: Back\./)).toBe(true);
  expect(p.has(/^Chest: .*, skipped/)).toBe(true);
  await p.close();
  // Still skipped after the app was closed.
  p = await show(logs);
  expect(p.has(/^Train next: Back\./)).toBe(true);
  await p.press(/^Train next:/);
  await act(async () => p.app.root.findAll(n => n.props.label === 'Unskip Chest')[0].props.onPress());
  expect(p.has(/^Train next: Chest/)).toBe(true);
  await p.press(/^Skip Chest/);
  await p.close();
  // Trained since: it takes its turn again, here as the one that has rested longest.
  p = await show([log(TODAY, 80, ['legs', 'abs', 'arms', 'triceps', 'biceps', 'shoulders', 'back']), log('2026-12-22', 80, ['chest'])]);
  expect(p.has(/^Train next: Chest/)).toBe(true);
  await p.close();
  await AsyncStorage.clear();
});

test('picking a muscle in the window lights it on the bar, and there is a way back', async () => {
  const p = await show([log('2026-12-22', 80, ['legs']), log('2026-12-14', 81, ['back']), log('2026-12-10', 82, ['chest'])], { goal: 'lose', target_kg: 78, gym_days_target: 4 });
  await p.press(/^Train next:/);
  await p.press(/^Legs: 1 day in 30, trained yesterday/);
  expect(p.windows()).toBe(0);
  await p.press(/^Show all muscles on the bar$/);
  expect(p.has(/^Show all muscles on the bar$/)).toBe(false);
  await p.press(/^Weight:/);
  expect(p.labels()).toEqual(expect.arrayContaining(['To goal: 2.0 kg', '30 days: down 2.0 kg']));
  await p.press(/^Edit Dec 22$/);
  expect(mockNavigate).toHaveBeenLastCalledWith('LogDay', { day: '2026-12-22' });
  expect(p.windows()).toBe(0);
  await p.close();
});

test('the streak window shows a month of plates, turns to another month and opens a day', async () => {
  const p = await show([log('2026-12-22', 80, ['legs']), log('2026-12-15', 80, ['back', 'biceps']), log('2026-11-10', 82, ['chest'])]);
  await p.press(/^Gym streak: 2 weeks\. Since Dec 14\. This week done/);
  expect(p.labels()).toEqual(expect.arrayContaining(['December: 2 gym days', 'Dec 15: Back + Biceps', 'Dec 16: not logged', 'Dec 31: coming up']));
  await p.press(/^Earlier month$/);
  expect(p.has(/^Nov 10: Chest$/)).toBe(true);
  await p.press(/^Later month$/);
  await p.press(/^Dec 15:/);
  expect(mockNavigate).toHaveBeenLastCalledWith('LogDay', { day: '2026-12-15' });
  expect(p.windows()).toBe(0);
  await p.close();
});

test('the longest wait comes first', () => {
  const every = (day: string, ...m: FitLog['muscles']) => log(day, 80, m);
  const s = analyze([every('2026-12-22', 'legs', 'abs', 'arms', 'triceps'), every('2026-12-15', 'back', 'biceps', 'shoulders'), every('2026-12-01', 'back'), every('2026-12-09', 'chest')], TODAY);
  const ranked = rankMuscles(s.muscles).ranked.map(m => m.muscle);
  expect(ranked[0]).toBe('chest');
  expect(ranked.indexOf('back')).toBe(3); // same wait as biceps and shoulders, but more days in 30
  const next = (logs: FitLog[]) => rankMuscles(analyze(logs, TODAY).muscles).next;
  expect(next([every('2026-12-22', 'biceps', 'back', 'abs'), every('2026-12-21', 'chest', 'triceps', 'shoulders'), every('2026-12-18', 'legs')])).toBe('legs'); // never ticked arms, but they worked yesterday
  expect(next([])).toBe(null);
});

test('with a plan for the week, Home names the same next session as Coach', async () => {
  const p = await show([log('2026-12-22', 80, ['legs']), log('2026-12-10', 82, ['chest'])]);
  await p.close();
  mockData.plan = { week_start: '2026-12-21', generated_at: TODAY, days: [{ day: TODAY, muscles: [], rest: true, note: '' }, { day: '2026-12-24', muscles: ['back', 'biceps'], rest: false, note: '' }] };
  let app!: ReactTestRenderer.ReactTestRenderer;
  await act(async () => { app = ReactTestRenderer.create(<FitHomeScreen />); });
  expect(app.root.findAll(n => /^Train next: Back \+ Biceps\. Tomorrow\. Today is rest\./.test(String(n.props.accessibilityLabel))).length).toBeGreaterThan(0);
  await act(async () => app.unmount());
});

test('a plan fits itself around what was really done, and arms count biceps days', async () => {
  // Legs were planned for tomorrow, but trained today instead of resting.
  const plan = { week_start: '2026-12-21', generated_at: TODAY, days: [{ day: TODAY, muscles: [], rest: true, note: '' }, { day: '2026-12-24', muscles: ['legs' as const], rest: false, note: '' }] };
  const logs = [log(TODAY, 80, ['legs']), log('2026-12-22', 80, ['back', 'biceps'])];
  const live = livePlan(plan, logs, TODAY, 4);
  const week = mergeWeek(live.plan, logs, TODAY);
  expect(live.changed).toBe(true);
  expect(week.needsUpdate).toBe(false);
  expect(week.days.find(d => d.day === '2026-12-24')!.muscles).not.toContain('legs');
  expect(livePlan(plan, [log('2026-12-22', 80, ['back'])], TODAY, 4).plan!.days).toBeDefined();
  const p = await show(logs, { goal: 'lose', target_kg: 78, gym_days_target: 4 });
  expect(p.has(/^2 of 4 gym days$/)).toBe(true);
  await p.press(/^Train next:/);
  expect(p.has(/^Arms: 1 day in 30, trained yesterday/)).toBe(true);
  await p.close();
});

test('a tap on a plate of the week bar opens the log of its day, on both sides', async () => {
  const p = await show([log('2026-12-22', 80, ['legs']), log('2026-12-21', 80, ['back', 'biceps'])]);
  await act(async () => p.app.root.findAll(n => typeof n.type === 'string' && n.props.onLayout).forEach(n => n.props.onLayout({ persist: () => undefined, nativeEvent: { layout: { x: 0, y: 0, width: 340, height: 148 } } })));
  const plates = p.app.root.findAll(n => typeof n.type !== 'string' && n.props.onPress && /^plate-/.test(n.props.testID ?? ''));
  for (const day of ['2026-12-21', '2026-12-22']) {
    const both = plates.filter(n => n.props.testID === `plate-${day}`);
    expect(both.length).toBeGreaterThanOrEqual(2);
    for (const n of both) {
      mockNavigate.mockClear();
      await act(async () => n.props.onPress());
      expect(mockNavigate).toHaveBeenLastCalledWith('LogDay', { day });
    }
  }
  await p.close();
});
