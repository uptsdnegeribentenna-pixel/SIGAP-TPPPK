import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const rules = fs.readFileSync(new URL('./firestore.rules', import.meta.url), 'utf8');
const blueprint = JSON.parse(
  fs.readFileSync(new URL('./firebase-blueprint.json', import.meta.url), 'utf8')
);

test('firestore.rules enforces rules_version 2 and default deny catch-all', () => {
  assert.match(rules, /rules_version\s*=\s*'2';/);
  assert.match(rules, /match \/\{document=\*\*\}\s*\{\s*allow read, write: if false;/);
});

test('firestore.rules includes match blocks for all blueprint collections', () => {
  assert.ok(blueprint.firestore['/users/{userId}']);
  assert.ok(blueprint.firestore['/users/{userId}/private/{docId}']);
  assert.ok(blueprint.firestore['/admins/{userId}']);
  assert.ok(blueprint.firestore['/incidents/{incidentId}']);
  assert.ok(blueprint.firestore['/incidents/{incidentId}/actionLogs/{logId}']);
  assert.ok(blueprint.firestore['/preventionPrograms/{programId}']);
  assert.ok(blueprint.firestore['/tppkMembers/{memberId}']);
  assert.ok(blueprint.firestore['/schoolContent/{docId}']);

  for (const matcher of [
    'match /users/{userId}',
    'match /private/{docId}',
    'match /admins/{userId}',
    'match /incidents/{incidentId}',
    'match /actionLogs/{logId}',
    'match /preventionPrograms/{programId}',
    'match /tppkMembers/{memberId}',
    'match /schoolContent/{docId}',
  ]) {
    assert.ok(rules.includes(matcher), `Missing rule block: ${matcher}`);
  }
});

test('Dirty Dozen security invariants are enforced in firestore.rules', () => {
  // 1. Ghost field prevention (hasAll + hasOnly)
  assert.match(rules, /data\.keys\(\)\.hasAll\(/);
  assert.match(rules, /data\.keys\(\)\.hasOnly\(/);
  // 2. No self-assigned admin/tppk role on user creation
  assert.match(rules, /incoming\(\)\.role == 'pelapor'/);
  // 3. Email verification required
  assert.match(rules, /request\.auth\.token\.email_verified == true/);
  // 4. ID poisoning guard on single-doc routes
  assert.match(rules, /function isValidId\(id\)/);
  // 5. Reporter ownership and initial status enforcement
  assert.match(rules, /incoming\(\)\.reporterUid == request\.auth\.uid/);
  assert.match(rules, /incoming\(\)\.status == 'Diterima'/);
  // 6. Server timestamp enforcement
  assert.match(rules, /incoming\(\)\.createdAt == request\.time/);
  assert.match(rules, /incoming\(\)\.updatedAt == request\.time/);
  // 7. Immutable fields preserved on update
  assert.match(rules, /incoming\(\)\.ticketCode == existing\(\)\.ticketCode/);
  assert.match(rules, /incoming\(\)\.reporterUid == existing\(\)\.reporterUid/);
  // 8. Master gate on actionLogs subcollection
  assert.match(rules, /exists\(\/databases\/\$\(database\)\/documents\/incidents\/\$\(incidentId\)\)/);
  // 9. No blanket allow list: if isSignedIn();
  assert.equal(/allow\s+list\s*:\s*if\s+(true|isSignedIn\(\))\s*;/.test(rules), false);
  // 10. Admin-only write and photo URL allowlist for schoolContent
  assert.match(rules, /function isValidSchoolContent\(data\)/);
  assert.match(rules, /function isValidPhotoSource\(url\)/);
  // 11. Bootstrapped admin email matches school admin account
  assert.match(rules, /request\.auth\.token\.email == 'utpsdnegeribentenna@gmail\.com'/);
});
