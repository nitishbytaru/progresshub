import React from 'react';
import { Modal } from 'react-native';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { addDays, withDeltas } from '../../src/lib/progress';
import { PaceDials } from '../src/pace';
import { Forecasts } from '../src/screens/analytics';

// The meters light up on a timer.
beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

test('a tap on a meter opens the details of that pace, and they add up', async () => {
  // Ten days at 1,000, then a missed day, then one log 3,000 up.
  const rows = withDeltas([...Array.from({ length: 10 }, (_, i) => ({ date: `2026-11-${String(i + 1).padStart(2, '0')}`, total: 1000 * (i + 1) })), { date: '2026-11-12', total: 13000 }]);
  let app!: ReactTestRenderer.ReactTestRenderer;
  await act(async () => { app = ReactTestRenderer.create(<PaceDials rows={rows} />); });
  const press = (match: RegExp) => act(async () => app.root.findAll(n => n.props.onPress && match.test(n.props.accessibilityLabel ?? ''))[0].props.onPress());
  const labels = () => app.root.findAll(n => typeof n.props.accessibilityLabel === 'string').map(n => n.props.accessibilityLabel);
  expect(app.root.findAllByType(Modal)).toHaveLength(0);
  await press(/^Last 7 days/);
  expect(labels()).toEqual(expect.arrayContaining(['Gained: +8,000', 'Logged: 6/7', 'To go: 487,000']));
  await press(/^Close/);
  expect(app.root.findAllByType(Modal)).toHaveLength(0);
  await press(/^Last 28 days/);
  expect(labels()).toEqual(expect.arrayContaining(['Gained: +12,000', 'Logged: 11/28']));
  await act(async () => app.unmount());
});

test('the switch shows 7 days, 30 days, or everything', async () => {
  const rows = withDeltas(Array.from({ length: 60 }, (_, i) => ({ date: addDays('2026-10-01', i), total: 1000 * (i + 1) })));
  let app!: ReactTestRenderer.ReactTestRenderer;
  await act(async () => { app = ReactTestRenderer.create(<Forecasts rows={rows} />); });
  const find = (match: RegExp) => app.root.findAll(n => match.test(n.props.accessibilityLabel ?? ''))[0];
  const from = () => find(/^Impressions from/).props.accessibilityLabel.match(/from ([\d,]+)/)[1];
  const seen = [from()];
  for (const label of [/^Last 7 days$/, /^Last 30 days$/, /^All days$/]) {
    await act(async () => find(label).props.onPress());
    await act(async () => { jest.advanceTimersByTime(1500); });
    seen.push(from());
  }
  expect(seen).toEqual(['1,000', '54,000', '31,000', '1,000']);
  await act(async () => app.unmount());
});
