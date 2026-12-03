# Security Specification — Sistem Pemenangan Heri Iskandar (No. 01)

## 1. Data Invariants
1. **Default-Deny Baseline**: Every unspecified path in `/databases/{database}/documents` is strictly denied (`allow read, write: if false;`).
2. **Verified Identity**: All writes and reads require an authenticated Google account with `request.auth.token.email_verified == true`.
3. **Two-Tier Access Segregation**:
   - **Full Access (`admin`, `calon_kades`)**: Authorized to read/manage all campaign data (`dpt_records`, `voters`, `team_members`, `witnesses`, `real_count`). Only `admin` can manage user roles and invites.
   - **Field Operators (`tim_pemenangan`, `kordus`, `koordinator_tps`, `saksi`, `relawan`)**: Strictly limited to voter input (`voters` where `createdBy == request.auth.uid`) and single-NIK verification (`get` on `dpt_records/dpt_<16digits>`). Denied from listing `dpt_records`, all `voters`, `team_members`, `witnesses`, `real_count`, `campaign_meta`, and `users`.
4. **No Self-Assigned Roles**: New users creating `/users/{userId}` can only assign `role: 'pending'` and `status: 'pending'` unless they match the bootstrapped admin email (`jaelaniyasin9@gmail.com`) or possess a valid admin-created `/user_invites/{inviteKey}`.
5. **PII Isolation & Query Enforcement**: User emails are isolated in `/users/{userId}/private/info`; `allow list` on `/voters` for field operators enforces `existing().createdBy == request.auth.uid`.
6. **Strict Schema & Size Guards**: `keys().hasAll(...)` + `keys().hasOnly(...)` on create, `affectedKeys().hasOnly(...)` on update, `isValidId()` on path variables, and `request.time` server timestamps.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Self-Privilege Escalation on Create**: Unprivileged user creates `/users/{uid}` with `{"role": "calon_kades", "status": "approved"}`. -> **Expected: PERMISSION_DENIED**.
2. **Role Tampering on Update**: Field operator (`relawan`) updates `/users/{uid}` with `{"role": "admin"}`. -> **Expected: PERMISSION_DENIED**.
3. **Email Spoofing**: Unverified token (`email_verified: false`) with `email: "jaelaniyasin9@gmail.com"` attempts admin write. -> **Expected: PERMISSION_DENIED**.
4. **Shadow Ghost Field Injection**: User creates `/voters/v_5203021204850001` with extra `"isVerified": true` field. -> **Expected: PERMISSION_DENIED**.
5. **PII Cross-User Read**: Non-admin user tries `get` on `/users/otherUid/private/info`. -> **Expected: PERMISSION_DENIED**.
6. **Field Operator Listing All Voters**: `tim_pemenangan` / `kordus` / `saksi` / `relawan` calls `list` on `/voters` without `where('createdBy', '==', uid)`. -> **Expected: PERMISSION_DENIED**.
7. **Field Operator Listing All DPT**: `koordinator_tps` calls `list` on `/dpt_records`. -> **Expected: PERMISSION_DENIED**.
8. **Field Operator Reading Real Count or Witnesses**: `saksi` or `relawan` calls `list` on `/real_count` or `/witnesses`. -> **Expected: PERMISSION_DENIED**.
9. **Resource Poisoning via Long ID**: User attempts `create` at `/voters/` + 500-char ID. -> **Expected: PERMISSION_DENIED**.
10. **Invalid NIK Format**: User submits `/voters/v_123` with `"nik": "12345"`. -> **Expected: PERMISSION_DENIED**.
11. **Client Timestamp Forgery**: User submits `"createdAt": "2020-01-01T00:00:00Z"` instead of `serverTimestamp()`. -> **Expected: PERMISSION_DENIED**.
12. **Overwrite Existing Voter by Another Operator**: Field operator calls `create`/`update` on `/voters/v_5203021204850001` created by another operator. -> **Expected: PERMISSION_DENIED**.

## 3. Test Runner Blueprint (`firestore.rules.test.ts` Reference)
```ts
import { assertFails, initializeTestEnvironment } from '@firebase/rules-unit-testing';
import fs from 'fs';

export async function runSecurityAudit() {
  const testEnv = await initializeTestEnvironment({
    projectId: 'advance-medley-lk4jk',
    firestore: { rules: fs.readFileSync('firestore.rules', 'utf8') },
  });
  const relawanCtx = testEnv.authenticatedContext('rel1', { email: 'relawan@gmail.com', email_verified: true });
  await assertFails(relawanCtx.firestore().collection('voters').get());
  await assertFails(relawanCtx.firestore().collection('dpt_records').get());
  await assertFails(relawanCtx.firestore().collection('real_count').get());
  await assertFails(relawanCtx.firestore().collection('team_members').get());
  await testEnv.cleanup();
}
```
