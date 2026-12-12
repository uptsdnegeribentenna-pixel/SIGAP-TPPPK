# Security Specification — TPPK UPT SD Negeri 029 Bentenna

## 1. Data Invariants
1. **Default Deny**: Every undefined Firestore path is explicitly denied at root.
2. **Verified Email Identity**: All authenticated writes require `request.auth != null && request.auth.token.email_verified == true`.
3. **No Self-Assigned Privileges**: Users creating `/users/{userId}` can only set `role == 'pelapor'` unless `isAdmin()`. Users cannot update their own `role` or write to `/admins/{userId}`.
4. **PII Isolation**: `email` and `phone` live exclusively under `/users/{userId}/private/info`, readable and writable only by the owner or verified admin.
5. **Incident Ownership & Status Integrity**:
   - New incidents must have `reporterUid == request.auth.uid`, `status == 'Diterima'`, and server timestamps `createdAt == request.time && updatedAt == request.time`.
   - `reporterUid`, `ticketCode`, and `createdAt` are immutable on update.
   - Non-admin reporters can only read/list incidents where `resource.data.reporterUid == request.auth.uid` and can only update `title`, `description`, `location`, `updatedAt` while status is still `'Diterima'`.
   - Once status reaches `'Pemulihan & Selesai'`, non-admins cannot mutate the incident; only `isAdmin()` can override.
6. **Master Gate on Subcollections**: `/incidents/{incidentId}/actionLogs/{logId}` requires parent `/incidents/{incidentId}` to exist via `exists(...)` and enforces `incoming().incidentId == incidentId` and `incoming().authorUid == request.auth.uid`.
7. **Strict Key & Boundary Enforcement**: Every `create` validates `keys().hasAll(...)` and `keys().hasOnly(...)`; every `update` validates `diff(existing()).affectedKeys().hasOnly(...)`; every string checks `.size()` bounds; every path variable enforces `isValidId()`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Ghost Field Injection (Shadow Update)** on `/incidents/{id}`: adding `isVerified: true` or `extraAdminNote: 'hack'`.
2. **Self-Role Escalation** on `/users/{uid}`: creating a profile with `role: 'admin'` as a non-admin user.
3. **Unverified Email Spoof**: matching admin email with `email_verified: false`.
4. **ID Poisoning**: creating `/incidents/invalid id with spaces and 200 chars...`.
5. **Owner Spoofing**: creating `/incidents/{id}` with `reporterUid: 'victim_uid_other'`.
6. **State Shortcutting**: creating `/incidents/{id}` directly with `status: 'Pemulihan & Selesai'` as non-admin.
7. **Timestamp Forgery**: creating `/incidents/{id}` with client-forged `createdAt` instead of `request.time`.
8. **Terminal State Tampering**: non-admin updating an incident whose `status` is `'Pemulihan & Selesai'`.
9. **Immutable Field Mutation**: updating `ticketCode` or `reporterUid` on an existing incident.
10. **PII Cross-Read**: non-owner reading `/users/{otherUid}/private/info`.
11. **Orphaned ActionLog Write**: creating `/incidents/nonexistent/actionLogs/log1` when parent does not exist or as non-admin.
12. **Blanket List Query Scraping**: non-admin querying `/incidents` without `reporterUid == request.auth.uid` filter.
