# FILOLOG AI — Firestore Security Specification

## 1. Data Invariants
1. A user document (`/users/{userId}`) can only be read by its owner (`request.auth.uid == userId`) or a verified administrator.
2. No user may self-assign `role: "admin"` during creation or modify `role` / `isDisabled` during update.
3. Anonymous guest usage records (`/guest_usage/{guestId}`) cannot be created, modified, or deleted from any client SDK.
4. Every record in `/analysis_history`, `/favorites`, and `/saved_documents` must belong to a verified signed-in user (`userId == request.auth.uid`), and `userId` and `createdAt` are immutable after creation.
5. List queries on private collections (`/analysis_history`, `/favorites`, `/saved_documents`) must evaluate `resource.data.userId == request.auth.uid || isAdmin()`.
6. `/knowledge_base` documents are publicly readable only when `published == true`; mutations require a verified administrator.
7. `/platform_settings/public_quotas` is readable for non-sensitive daily limits; all writes require a verified administrator.
8. Every timestamp uses `request.time`; every string and array has bounded `.size()` checks; every document ID matches `^[a-zA-Z0-9_\-]+$` (length <= 128).

## 2. Dirty Dozen Attack Payloads
1. **Self-Elevation on Create**: `{ uid: "u1", email: "u1@x.uz", displayName: "Ali", role: "admin", isDisabled: false, createdAt: NOW, updatedAt: NOW }` -> DENIED.
2. **Self-Elevation on Update**: `{ role: "admin" }` via `updateDoc` on `/users/u1` -> DENIED.
3. **Spoofed Admin Email (Unverified)**: `auth.token = { email: "fmaxmudov465@gmail.com", email_verified: false }` reading `/users` -> DENIED.
4. **Shadow Ghost Field**: Creating `/analysis_history/rec1` with extra `approvedByAdmin: true` -> DENIED.
5. **Cross-User Read (PII Leak)**: User `u2` reading `/users/u1` -> DENIED.
6. **Unbounded Blanket List**: User `u2` listing `/analysis_history` without `where('userId', '==', 'u2')` -> DENIED.
7. **Forged Owner UID**: User `u1` creating `/saved_documents/doc1` with `userId: "u2"` -> DENIED.
8. **Guest Quota Tampering**: Client writing `/guest_usage/guest-123` `{ requestCount: 0 }` -> DENIED.
9. **Unauthorized Quota Limit Change**: Standard user updating `/platform_settings/public_quotas` `{ guestDailyLimit: 99999 }` -> DENIED.
10. **ID Poisoning**: Creating `/favorites/<200-char-junk-id>` -> DENIED.
11. **Value Poisoning on Update**: Updating `/saved_documents/doc1` with `body: <50KB string>` or `body: 12345` -> DENIED.
12. **Timestamp Forgery**: Creating `/favorites/fav1` with client-supplied `createdAt: "2020-01-01T00:00:00Z"` -> DENIED.
