import test from 'node:test';
import assert from 'node:assert/strict';
import {
  evaluatePasswordStrength,
  validateEmail,
  validateFullName,
  validateRegistrationPassword,
} from './authValidation';

test('validateEmail accepts valid emails and rejects malformed ones', () => {
  assert.equal(validateEmail('user@example.com'), null);
  assert.ok(validateEmail('') !== null);
  assert.ok(validateEmail('not-an-email') !== null);
  assert.ok(validateEmail('missing@domain') !== null);
});

test('validateFullName enforces reasonable bounds', () => {
  assert.equal(validateFullName('Hannah Patel'), null);
  assert.ok(validateFullName('A') !== null);
  assert.ok(validateFullName(' '.repeat(3)) !== null);
});

test('evaluatePasswordStrength scores weak to strong accurately', () => {
  assert.equal(evaluatePasswordStrength('').score, 0);
  assert.equal(evaluatePasswordStrength('abc').score, 0);
  assert.equal(evaluatePasswordStrength('password1').score, 2);
  assert.equal(evaluatePasswordStrength('EcoTrack2026').score, 3);
  assert.equal(evaluatePasswordStrength('EcoTrack!2026#').score, 4);
});

test('validateRegistrationPassword verifies length, mix, and confirmation match', () => {
  assert.equal(validateRegistrationPassword('EcoTrack26', 'EcoTrack26'), null);
  assert.ok(validateRegistrationPassword('short1', 'short1') !== null);
  assert.ok(validateRegistrationPassword('onlyletters', 'onlyletters') !== null);
  assert.ok(validateRegistrationPassword('EcoTrack26', 'Different26') !== null);
});
