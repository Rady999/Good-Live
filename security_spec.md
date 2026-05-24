# Security Specification: نظم حياتي

## 1. Data Invariants
- **Owner Invariant**: Every document in the `tasks` collection must have a `userId` field matching the authenticated user's UID (`request.auth.uid`).
- **Input Character Limits**: Task titles must be strings of size <= 200 characters. Task descriptions must be <= 1000 characters.
- **Date Invariant**: Day must be an integer between 1 and 31. Month must be an integer between 1 and 12. Year must be 2026.
- **Priority Invariant**: Priority must be one of `low`, `medium`, or `high`.
- **Category Invariant**: Category must be one of the pre-defined ID values (e.g., `work`, `study`, `personal`, `health`, `family`, `shopping`).
- **Immutability Invariant**: The `userId` and `createdAt` fields must never be modified after creation.

## 2. The "Dirty Dozen" Payloads
The following payloads are designed to challenge our Firestore security constraints. All must be rejected with `PERMISSION_DENIED`:

1. **Anonymous Writing**: Attempt to store a task without being signed in.
2. **Identity Spoofing**: Attempt to create a task with a `userId` field of `'some_other_victim_uid'`.
3. **Privilege Escalation**: Attempt to bypass owner restrictions and query another user's tasks.
4. **Giant ID Attack**: Attempt to write a task with a document identifier of 1.5KB size.
5. **NoSQL Injection / Trash ID**: Attempt to write a task document ID containing special characters like `$/\?*`.
6. **Title Overflow**: Attempt to set a task title larger than 200 characters.
7. **Description Overflow**: Attempt to inject a 1MB string into the description field.
8. **Invalid Date range (Day)**: Task day is set to 32 or 0.
9. **Invalid Date range (Month)**: Task month is set to 13.
10. **Priority Hijacking**: Setting the priority field to `'critical_administrator'` instead of `high`/`medium`/`low`.
11. **Immutability Violation**: Attempting to update `userId` of an existing task to another ID.
12. **Malicious Sibling Query**: Attempting to list all tasks in the root collection without specifying the correct matching `where("userId", "==", request.auth.uid)` filter.

## 3. Recommended Tests Draft
These tests verify that security barriers are functional:
- Verify that read operations are denied for unauthenticated users.
- Verify that `allow list` checks `resource.data.userId == request.auth.uid` to query tasks.
