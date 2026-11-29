import test from 'node:test';
import assert from 'node:assert/strict';
import { BLOOD_GROUPS, DISTRICTS, canDonate, donorsFor, eligibility, recipientsFor } from './blood.js';

test('O- is the universal red-cell donor, AB+ the universal recipient', () => {
  assert.deepEqual(recipientsFor('O-').sort(), [...BLOOD_GROUPS].sort());
  assert.deepEqual(donorsFor('AB+').sort(), [...BLOOD_GROUPS].sort());
  assert.deepEqual(recipientsFor('AB+'), ['AB+']);
  assert.deepEqual(donorsFor('O-'), ['O-']);
});

test('Rh negative patients only receive Rh negative blood', () => {
  for (const r of BLOOD_GROUPS.filter((g) => g.endsWith('-'))) {
    assert.ok(donorsFor(r).every((d) => d.endsWith('-')), r);
  }
  assert.equal(canDonate('A+', 'A-'), false);
  assert.equal(canDonate('A-', 'A+'), true);
  assert.equal(canDonate('B+', 'A+'), false);
  assert.equal(canDonate('O+', 'AB+'), true);
});

test('donorsFor and recipientsFor agree', () => {
  for (const d of BLOOD_GROUPS) for (const r of BLOOD_GROUPS) {
    assert.equal(recipientsFor(d).includes(r), donorsFor(r).includes(d));
  }
});

test('eligibility uses a 90-day gap', () => {
  const now = new Date('2026-11-29T00:00:00Z');
  assert.equal(eligibility(null, now).eligible, true);
  assert.equal(eligibility(new Date('2026-10-01T00:00:00Z'), now).eligible, false);
  assert.equal(eligibility(new Date('2026-10-01T00:00:00Z'), now).daysLeft, 31);
  assert.equal(eligibility(new Date('2026-08-31T00:00:00Z'), now).eligible, true);
});

test('all 77 districts are listed once', () => {
  assert.equal(DISTRICTS.length, 77);
  assert.equal(new Set(DISTRICTS).size, 77);
});
