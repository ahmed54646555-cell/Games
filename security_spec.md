# BrainArena Firestore Security Specification

## 1. Data Invariants
1. **PII Isolation**: Email addresses live only in `/users/{uid}`, `/contactMessages/{messageId}`, and `/admins/{uid}`. Public leaderboards read from `/publicProfiles/{uid}` which contains zero PII.
2. **No Self-Assigned Privileges**: Users creating `/users/{uid}` must have `role == 'player'` and `isBanned == false`. Only admins (`isAdmin()`) may modify `role`, `isBanned`, `/games/*`, `/dailyChallenges/*`, `/siteSettings/*`, `/admins/*`, or resolve `/reports/*`.
3. **Immutable Ownership & Timestamps**: `uid`, `createdAt`, and `sessionToken` cannot be reassigned after creation. All `createdAt`, `updatedAt`, `unlockedAt`, and `grantedAt` fields must match `request.time`.
4. **Score Bounds**: Client-submitted `/scores/{scoreId}` writes must include a server-issued `sessionToken`, `score >= 0 && score <= 10000`, `accuracy >= 0 && accuracy <= 100`, `durationMs >= 1000 && durationMs <= 3600000`, and `xpEarned >= 0 && xpEarned <= 1000`.
5. **Verified Identity**: Authenticated writes require `request.auth != null && request.auth.token.email_verified == true`.

## 2. Adversarial Payloads Blocked by Rules
1. Unauthenticated read of `/users/{uid}` -> `PERMISSION_DENIED`
2. Non-owner `get` or `list` on `/users/{otherUid}` -> `PERMISSION_DENIED`
3. User creating `/users/{uid}` with `role: "admin"` -> `PERMISSION_DENIED`
4. User updating `/users/{uid}` to set `role: "admin"` or `isBanned: false` -> `PERMISSION_DENIED`
5. User creating `/users/{uid}` with extra ghost field `isVerified: true` -> `PERMISSION_DENIED`
6. Unverified email (`email_verified: false`) pretending to match admin email -> `PERMISSION_DENIED`
7. Oversized path ID (> 128 chars or invalid chars) on `/scores/{scoreId}` -> `PERMISSION_DENIED`
8. Forged `/scores/{scoreId}` with `uid != request.auth.uid` -> `PERMISSION_DENIED`
9. Tampered `/scores/{scoreId}` with `score: 9999999` or negative `durationMs` -> `PERMISSION_DENIED`
10. Updating `/scores/{scoreId}` after creation (scores are immutable append-only records) -> `PERMISSION_DENIED`
11. Non-admin updating `/games/{gameId}` or `/siteSettings/global` -> `PERMISSION_DENIED`
12. Non-owner reading `/reports/{reportId}` or `/contactMessages/{messageId}` -> `PERMISSION_DENIED`
