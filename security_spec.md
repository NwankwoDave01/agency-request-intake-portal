# IntakeFlow Multi-Tenant RBAC Security Specification

## Role Hierarchy
1. **Super Admin (Agency Owner)**: Verified Google account matching `daveawesome001@gmail.com` or having a marker doc at `/admins/{uid}`. Can view and manage all client companies, invite codes, requests, activity threads, and triage assignments across the entire agency.
2. **Company Owner**: User who created a company workspace (`/companies/{companyId}`). Can view/share the company's invite code, manage teammates in their company, submit requests, toggle deliverables, approve or request revisions, and post comments within their company only.
3. **Company Member**: Coworker who joined an existing company via its exact invite code. Shares full request and activity collaboration inside their company workspace only—zero visibility into other companies.
4. **Unauthenticated / No-Company User**: Cannot read or write any requests, activities, companies, or chats.

## Data Invariants
1. **Strict Tenant Isolation**: `isCompanyMember(companyId)` checks `/companies/{companyId}/members/{request.auth.uid}` via `exists()`. Company A members can never `get`, `list`, `create`, `update`, or `delete` Company B documents.
2. **Invite-Code Join Gate**: `/companyInvites` disallows `allow list`. Coworkers can only join a company as `role == 'member'` by proving knowledge of a valid invite code whose `companyId` matches the target company.
3. **Personal AI Chat Privacy**: `/chats/{chatId}` and `/chats/{chatId}/messages/{messageId}` stay strictly owner-only (`ownerId == request.auth.uid`).
4. **Master Gate on Subcollections**: `/requests/{requestId}/activity/{activityId}` checks parent request existence and verifies `isAdmin()` or `isCompanyMember(parent.companyId)`.
5. **No Self-Escalation**: Users cannot write to `/admins/{uid}` unless already a Super Admin, and cannot elevate their own membership role from `member` to `owner`.
6. **Immutable Identity & Timestamps**: `ownerId`, `companyId`, and `createdAt` cannot be modified on update. Timestamps match `request.time` on writes.
