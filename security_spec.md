# EcoTrack Firestore Security Specification

## 1. Data Invariants
1. **Strict Ownership**: Every document under `/users/{userId}` (profile, private account, activities, budgets, dailySummaries, monthlyAnalytics) is owned exclusively by `userId == request.auth.uid` with `email_verified == true`.
2. **PII Isolation**: User email is isolated inside `/users/{userId}/private/account` and readable only by the owner.
3. **Master Gate**: Subcollection writes require the parent `/users/{userId}` profile document to exist.
4. **Immutable Identity & Timestamps**: `ownerId` and `createdAt` can never change on update; `createdAt` on create and `updatedAt` on create/update must equal `request.time`.
5. **No Shadow Fields or Unbounded Values**: All creates enforce `hasAll` + `hasOnly`, all updates enforce `affectedKeys().hasOnly(...)` inside the validation wrapper, all strings enforce `.size()`, and all numbers enforce finite non-negative bounds.
6. **Verified List Queries**: All `allow list` rules explicitly verify `resource.data.ownerId == request.auth.uid`.

## 2. The "Dirty Dozen" Attack Payloads
1. Unauthenticated read of `/users/alice/activities/a1` -> `PERMISSION_DENIED`.
2. Cross-user read by `bob` of `/users/alice/private/account` -> `PERMISSION_DENIED`.
3. Cross-user list query by `bob` on `/users/alice/activities` -> `PERMISSION_DENIED`.
4. Unverified email user writing `/users/alice` (`email_verified: false`) -> `PERMISSION_DENIED`.
5. Spoofed `ownerId` on create (`ownerId: "bob"` inside `/users/alice/activities/a1`) -> `PERMISSION_DENIED`.
6. Shadow/ghost field on create (`{ ..., isAdmin: true }`) -> `PERMISSION_DENIED`.
7. Client-forged timestamp (`createdAt: new Date('2020-01-01')` instead of `serverTimestamp()`) -> `PERMISSION_DENIED`.
8. Mutating immutable `ownerId` during activity or budget update -> `PERMISSION_DENIED`.
9. Negative CO2 or oversized quantity (`co2Kg: -50` or `quantity: 9999999`) -> `PERMISSION_DENIED`.
10. Invalid category enum (`category: "aviation"`) -> `PERMISSION_DENIED`.
11. Oversized document ID / ID poisoning (`activityId` length > 128 or containing spaces/slashes) -> `PERMISSION_DENIED`.
12. Value poisoning on allowed update field (`monthlyTargetKg: "unlimited"` or `notes` length > 240) -> `PERMISSION_DENIED`.

## 3. Red Team Audit Checklist
- Identity spoofing: blocked by `ownerId == request.auth.uid` and path check `isOwner(userId)`.
- State/field injection: blocked by strict `hasAll` + `hasOnly` on create and `affectedKeys().hasOnly(...)` on update.
- Type/size poisoning: blocked by `isValid*` helper wrapping every `create` and `update`.
- PII leak: blocked by private subcollection + owner-only `get`, no blanket `isSignedIn()` reads.
- Query scraping: blocked by `resource.data.ownerId == request.auth.uid` on every `allow list`.
