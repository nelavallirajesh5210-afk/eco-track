import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MAX_AVATAR_BYTES,
  computeSquareCrop,
  formatFileSize,
  getInitials,
  isOwnedStorageAvatarUrl,
  validateAvatarFile,
} from './avatar';

test('validateAvatarFile accepts jpg, jpeg, png, and webp within 5 MB', () => {
  assert.equal(validateAvatarFile({ name: 'a.jpg', type: 'image/jpeg', size: 200_000 }), null);
  assert.equal(validateAvatarFile({ name: 'b.jpeg', type: 'image/jpeg', size: 500_000 }), null);
  assert.equal(validateAvatarFile({ name: 'c.png', type: 'image/png', size: 1_000_000 }), null);
  assert.equal(validateAvatarFile({ name: 'd.webp', type: 'image/webp', size: MAX_AVATAR_BYTES }), null);
});

test('validateAvatarFile rejects unsupported types, empty files, and > 5 MB', () => {
  assert.ok(validateAvatarFile({ name: 'a.gif', type: 'image/gif', size: 1000 }) !== null);
  assert.ok(validateAvatarFile({ name: 'a.svg', type: 'image/svg+xml', size: 1000 }) !== null);
  assert.ok(validateAvatarFile({ name: 'a.pdf', type: 'application/pdf', size: 1000 }) !== null);
  assert.ok(validateAvatarFile({ name: 'a.png', type: 'image/png', size: 0 }) !== null);
  assert.ok(validateAvatarFile({ name: 'big.jpg', type: 'image/jpeg', size: MAX_AVATAR_BYTES + 1 }) !== null);
});

test('getInitials handles full names, single names, and empty strings', () => {
  assert.equal(getInitials('Hannah Patel'), 'HP');
  assert.equal(getInitials('Jordan'), 'JO');
  assert.equal(getInitials('Mary Jane Watson'), 'MW');
  assert.equal(getInitials('   '), 'ET');
});

test('computeSquareCrop centers square region for landscape and portrait images', () => {
  assert.deepEqual(computeSquareCrop(1200, 800), { sx: 200, sy: 0, size: 800 });
  assert.deepEqual(computeSquareCrop(600, 1000), { sx: 0, sy: 200, size: 600 });
  assert.deepEqual(computeSquareCrop(512, 512), { sx: 0, sy: 0, size: 512 });
});

test('isOwnedStorageAvatarUrl strictly matches only the user avatar in the app bucket', () => {
  const bucket = 'coral-freedom-8dtd0.firebasestorage.app';
  const uid = 'user-123';
  const ownUrl = `https://firebasestorage.googleapis.com/v0/b/${bucket}/o/users%2F${uid}%2Fprofile%2Favatar?alt=media&token=abc`;
  const otherUserUrl = `https://firebasestorage.googleapis.com/v0/b/${bucket}/o/users%2Fuser-999%2Fprofile%2Favatar?alt=media&token=abc`;
  const otherFileUrl = `https://firebasestorage.googleapis.com/v0/b/${bucket}/o/users%2F${uid}%2Fdocs%2Ffile.png?alt=media&token=abc`;
  const googleUrl = 'https://lh3.googleusercontent.com/a/ACg8ocL12345=s96-c';
  const otherBucketUrl = `https://firebasestorage.googleapis.com/v0/b/evil-bucket/o/users%2F${uid}%2Fprofile%2Favatar?alt=media&token=abc`;

  assert.equal(isOwnedStorageAvatarUrl(ownUrl, uid, bucket), true);
  assert.equal(isOwnedStorageAvatarUrl(otherUserUrl, uid, bucket), false);
  assert.equal(isOwnedStorageAvatarUrl(otherFileUrl, uid, bucket), false);
  assert.equal(isOwnedStorageAvatarUrl(googleUrl, uid, bucket), false);
  assert.equal(isOwnedStorageAvatarUrl(otherBucketUrl, uid, bucket), false);
  assert.equal(isOwnedStorageAvatarUrl(null, uid, bucket), false);
});

test('formatFileSize formats KB and MB cleanly', () => {
  assert.equal(formatFileSize(0), '0 KB');
  assert.equal(formatFileSize(15_360), '15 KB');
  assert.equal(formatFileSize(2 * 1024 * 1024), '2.00 MB');
});
