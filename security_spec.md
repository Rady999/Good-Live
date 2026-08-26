# Security Specification: نظم حياتي

## 1. Data Invariants

### Task documents (`tasks/{taskId}`)
- **Owner Invariant**: Every task document must have a `userId` field matching the authenticated user's UID (`request.auth.uid`).
- **Input Character Limits**: Task titles must be strings of size 1..200 characters. Descriptions (optional) must be <= 1000 characters.
- **Date Invariant**: Day must be an integer between 1 and 31. Month must be between 1 and 12. Year must be an integer between 2024 and 2032.
- **Priority Invariant**: Priority must be one of `low`, `medium`, or `high`.
- **Category Invariant**: Category must be a string of size <= 64 (predefined keys: `work`, `study`, `personal`, `health`, `family`, `shopping`, `finance`, `social`, `home`, `other`).
- **Recurrence Invariant**: `recurrence` must be one of `none`, `daily`, `weekly`, `monthly`. Materialized occurrences share `recurrenceGroup`.
- **Duration Invariant**: `duration` (optional) must be an integer between 1 and 1440 minutes.
- **Immutability Invariant**: `userId` and `createdAt` must never be modified after creation.
- **Update Whitelist**: Updates may only touch `title, description, day, month, year, completed, priority, category, goalId, recurrence, duration, completedAt, updatedAt` (enforced with `affectedKeys().hasOnly(...)`).

### Goal documents (`goals/{goalId}`)
- **Owner Invariant**: `userId` must equal `request.auth.uid`.
- **Limits**: `title` 1..120 chars; `description` <= 500; `targetDate`/`color`/`icon` <= 32 chars; `completed` must be a boolean.
- **Immutability Invariant**: `userId` and `createdAt` immutable.
- **Update Whitelist**: `title, description, targetDate, color, icon, completed, updatedAt`.

## 2. The "Dirty Dozen" Payloads
The following payloads challenge the Firestore security constraints. All must be rejected with `PERMISSION_DENIED`:

1. **Anonymous Writing**: Attempt to store a task without being signed in.
2. **Identity Spoofing**: Attempt to create a task with a `userId` field of `'some_other_victim_uid'`.
3. **Privilege Escalation**: Attempt to bypass owner restrictions and query another user's tasks.
4. **Giant ID Attack**: Attempt to write a task with a document identifier of 1.5KB size.
5. **NoSQL Injection / Trash ID**: Attempt to write a task document ID containing special characters like `$/\\?*`.
6. **Title Overflow**: Attempt to set a task title larger than 200 characters.
7. **Description Overflow**: Attempt to inject a 1MB string into the description field.
8. **Invalid Date range (Day)**: Task day is set to 32 or 0.
9. **Invalid Date range (Month)**: Task month is set to 13.
10. **Priority Hijacking**: Setting the priority field to `'critical_administrator'` instead of `high`/`medium`/`low`.
11. **Immutability Violation**: Attempting to update `userId` of an existing task to another ID.
12. **Malicious Sibling Query**: Attempting to list all tasks in the root collection without specifying the correct matching `where("userId", "==", request.auth.uid)` filter.
13. **Recurrence Hijacking**: Setting `recurrence` to `'annually'` or an arbitrary string.
14. **Duration Overflow**: Setting `duration` to 100000 or -5.
15. **Goal Ownership Spoofing**: Creating a goal with another user's `userId`.

## 3. Client-Side Defense in Depth
- All writes are validated **before** hitting the network (`validateTaskInput` in `src/lib/taskUtils.ts`).
- Firestore rules re-validate every write server-side (defense in depth).
- In local (guest) mode, data never leaves the browser — it is stored in `localStorage`.
- The Gemini API key is stored only in the browser's `localStorage` and never sent to any server other than Google's official API endpoint.
