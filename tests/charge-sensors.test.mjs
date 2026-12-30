import assert from 'node:assert/strict';
import test from 'node:test';
import { matchesChargeSensor } from '../src/data/car-device-entities.ts';

const sensors = [
  { entity_id: 'number.target', translation_key: 'max_soc', state: 100 },
  { entity_id: 'sensor.limit', translation_key: 'max_soc', original_name: 'Maximaler Ladezustand', state: 100 },
  { entity_id: 'sensor.battery', translation_key: 'soc', original_name: 'Ladezustand', state: 40 },
];

test('translated and renamed sensors are independent of registry order', () => {
  for (const entries of [sensors, [...sensors].reverse()]) {
    assert.equal(entries.find((e) => matchesChargeSensor(e, 'soc'))?.state, 40);
    assert.equal(entries.find((e) => matchesChargeSensor(e, 'maxSoc'))?.entity_id, 'sensor.limit');
  }
});

test('missing charge sensor is not replaced by a limit or target', () => {
  assert.equal(sensors.slice(0, 2).some((e) => matchesChargeSensor(e, 'soc')), false);
  assert.equal(matchesChargeSensor(sensors[0], 'maxSoc'), false);
});

test('VIN-based unique IDs distinguish charge from maximum when translation keys are absent', () => {
  const entry = { entity_id: 'sensor.custom', translation_key: null };
  assert.ok(matchesChargeSensor({ ...entry, unique_id: 'demo123_soc' }, 'soc'));
  assert.ok(matchesChargeSensor({ ...entry, unique_id: 'demo123_max_soc' }, 'maxSoc'));
  assert.equal(matchesChargeSensor({ ...entry, unique_id: 'demo123_max_soc' }, 'soc'), false);
  assert.equal(matchesChargeSensor({ ...entry, unique_id: 'demo123_min_soc' }, 'soc'), false);
});

test('legacy English names still work and cannot override stable keys', () => {
  const entry = { entity_id: 'sensor.custom', original_name: 'State of Charge' };
  assert.ok(matchesChargeSensor(entry, 'soc'));
  assert.ok(matchesChargeSensor({ ...entry, original_name: 'Max State of Charge' }, 'maxSoc'));
  assert.equal(matchesChargeSensor({ ...entry, translation_key: 'max_soc' }, 'soc'), false);
});
