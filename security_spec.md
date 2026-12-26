# Security Specification — HASSAN POETRY HUB

## 1. Data Invariants
- Users cannot read, list, edit, or delete another user's private PII (`users/{userId}`), personal/private poetry (`customerPoetry`), favourites, collections, collectionItems, AI conversations, AI messages, or notifications.
- Customers cannot assign themselves `admin` privileges (`roles/{userId}`, `admins/{userId}`) or spoof admin access with an unverified email claim.
- Customers cannot self-approve their own `customerPoetry` submissions (`status == 'approved'` or `'rejected'`).
- Public readers (unauthenticated) may read only approved `poetry`, `categories`, `languages`, `comments`, `userProfiles`, and `websiteSettings/public`.
- Every document ID passed to single-document operations validates via `isValidId()`.
- Every string and payload field enforces explicit type and size boundaries synced with `firebase-blueprint.json`.

## 2. Adversarial "Dirty Dozen" Payloads (All Must Fail with PERMISSION_DENIED)
1. **Self-Admin Escalation**: Customer writes `{ uid: attacker, role: "admin" }` to `/roles/{attacker}`.
2. **Email Spoof Admin**: Unverified token `{ email: "gondalhassansajid141@gmail.com", email_verified: false }` deletes `/poetry/{id}`.
3. **Self-Approval Bypass**: Customer creates `/customerPoetry/{id}` with `{ ownerId: attacker, status: "approved" }`.
4. **Cross-User Poetry Edit**: User B updates `/customerPoetry/{userAPoemId}` belonging to User A.
5. **Cross-User AI History Read**: User B lists `/aiMessages` without `where('ownerId', '==', userB)`.
6. **PII Leak Attempt**: User B reads `/users/{userA}` containing User A's email.
7. **Shadow Field Injection**: User A updates `/users/{userA}` with extra ghost field `{ isAdmin: true }`.
8. **Invalid ID Poisoning**: Attacker writes `/collections/{1500_char_string}`.
9. **Oversized Poem Bomb**: User creates `/customerPoetry/{id}` with 50,000-char `text`.
10. **Fake Comment Identity**: User B creates `/comments/{id}` with `{ authorId: userA }`.
11. **Approved Submission Tampering**: Customer modifies `adminNote` on their `/customerPoetry/{id}`.
12. **Blanket User Listing**: Non-admin executes `getDocs(collection(db, 'users'))`.

## 3. Verification Matrix
All rules in `firestore.rules` enforce:
- Global default deny catch-all.
- Server timestamp integrity (`createdAt == request.time`, `updatedAt == request.time`).
- Immutable ownership (`ownerId`, `authorId`, `userId`, `createdAt`).
- Action-based `update` rules with `affectedKeys().hasOnly(...)` and mandatory `isValid[Entity](incoming())` gate.
- Verified email requirement on bootstrapped admin email `gondalhassansajid141@gmail.com`.
