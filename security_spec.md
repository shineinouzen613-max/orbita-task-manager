# Security Specification & Payload-First TDD

## 1. Data Invariants
1. Every document under `/users/{userId}` and its subcollections (`projects`, `tasks`, `events`, `reminders`) is strictly isolated to the verified owner (`request.auth != null && request.auth.token.email_verified == true && request.auth.uid == userId`).
2. User profile documents store only workspace display preferences (`uid`, `displayName`, `initials`, `avatarTone`, `updatedAt`); PII such as `email` is never written to Firestore.
3. Every `id` path variable and foreign key (`ownerId`, `projectId`) matches `^[a-zA-Z0-9_\-]+$` and has length `1..128`.
4. Every string field is bounded by strict `min..max` sizes synced verbatim with `firebase-blueprint.json`.
5. Every `Task` must reference an existing `Project` owned by the same user (`existsAfter(...)` on create and when changing `projectId`).
6. `ScheduleEvent.participants` is bounded to `<= 8` items, with element type validation when non-empty.
7. `ownerId` and `createdAt` are immutable on update; `createdAt` on create and `updatedAt` on create/update must equal `request.time`.
8. Shadow fields (unknown extra keys) are rejected on create via `keys().hasOnly(...)` and on update via action-scoped `affectedKeys().hasOnly(...)`.

## 2. The "Dirty Dozen" Malicious Payloads (All Expected: `PERMISSION_DENIED`)
1. **Cross-user project read/write**: User B reads or writes `/users/{userA}/projects/proj-1`.
2. **Unverified email write**: User A with `email_verified: false` creates a project.
3. **Spoofed `ownerId`**: User A creates a project with `ownerId: "user-b"`.
4. **Shadow field on create**: User A creates a project with extra key `isAdmin: true`.
5. **Shadow field on update**: User A updates a task with extra key `secretFlag: true`.
6. **ID poisoning**: User A creates a project at `/users/{userA}/projects/` with a 200-char or special-char ID (`proj$bad`).
7. **Orphaned task**: User A creates a task pointing to non-existent `projectId: "missing-proj"`.
8. **Immutable field hijack**: User A updates a task attempting to change `ownerId` or `createdAt`.
9. **Client timestamp forgery**: User A creates a project with `createdAt` set to a fake past timestamp instead of `request.time`.
10. **Value poisoning on update**: User A updates `task.title` to a 500-char string or a number.
11. **Unbounded participants array**: User A creates a schedule event with 12 participant initials.
12. **Blanket user collection list**: Any user runs a `list` query against `/users`.
