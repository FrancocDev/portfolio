---
title: "Four Roles, Zero Support Memberships, and MFA That Starts With an Email Code"
description: "How I replaced flat auth at the SaaS with four roles, a support panel that acts as an org without joining it, and MFA that starts with an email code so nobody gets locked out."
author: "Franco Carrara"
pubDatetime: 2026-08-05
category: engineering
tags:
  [auth, rbac, mfa, security, nestjs, aws-cognito, multi-tenant, architecture]
draft: true
---

> **TL;DR:** the SaaS let any logged-in teammate open billing and invite users. Support accounts lived inside customer organizations. Login was password-only. I replaced that with a four-role model, a SUPERADMIN support panel that acts as an org without joining it, and mandatory MFA that prefers email codes so nobody is locked out for lacking an authenticator app.

## The Problem: Flat Auth

The original product had essentially one role: _authenticated member_.

Any teammate with a valid session could reach billing and invite new users. Support staff were real organization members, which meant their accounts showed up on customer Team lists. Staff login was password-only.

That worked while the company was small. It stops working the moment you have billing data, a support team, and a security posture to defend.

We needed three things that usually fight each other:

1. Real role boundaries inside an organization
2. Support access without faking customer memberships
3. MFA that staff will actually enroll in

## The Constraints We Set Before Writing a Guard

Before writing a single guard, we fixed the constraints:

- **Exactly one OWNER per org.** No ambiguity about who controls billing and ownership.
- **Support is never on Team.** A support actor must be able to work inside an org without appearing in its member list.
- **MFA is mandatory, but Email OTP comes first.** Enrolling a TOTP app is friction; an email code is something everyone can do on day one.
- **A kill-switch for RBAC.** If a guard ever breaks production, we can disable enforcement without a deploy and a migration.
- **A hard MFA cut.** No grace period, no password-only dashboard, from the moment we ship.

## RBAC: Four Roles and a Permission Matrix

The model is a strict hierarchy with exactly one role per user:

| Role       | Base org | Capabilities                      |
| ---------- | -------- | --------------------------------- |
| SUPERADMIN | none     | Support only; never on Team lists |
| OWNER      | yes      | Billing, team, transfer ownership |
| ADMIN      | yes      | Billing + team invite/manage      |
| USER       | yes      | No billing, no team admin         |

Registration creates an OWNER (the org creator). Existing members were migrated to ADMIN on backfill; a script promoted exactly one OWNER per organization.

Authorization lives in a backend permission matrix, enforced by a Nest `RolesGuard`:

```text
billing:read / billing:write → SUPERADMIN, OWNER, ADMIN
team:invite / team:manage    → SUPERADMIN, OWNER, ADMIN
team:transfer                → SUPERADMIN, OWNER
support:access               → SUPERADMIN
```

Undecorated endpoints stay authenticated-only. Any role can reach them. Enforcement is behind a single switch: `RBAC_ENFORCEMENT_ENABLED !== 'false'`. Setting it to `'false'` turns the guard into a no-op, which was our escape hatch during rollout.

### Invite and ownership rules

- OWNER/ADMIN can invite ADMIN or USER only. Nobody invites an OWNER through an invite. Ownership only changes via transfer. Nobody invites SUPERADMIN.
- Ownership transfer runs in a Prisma `$transaction`: promote the target to OWNER, demote the current OWNER to ADMIN, and move the Stripe billing anchor in the same transaction. If the Stripe update fails, nothing changes.
- ADMIN cannot touch the OWNER: no role change, no deactivate, no remove. A route guard can only check who is calling. These rules prevent an ADMIN from mutating the OWNER's account in the first place, which a guard cannot express.

## SUPERADMIN: Acting As an Org Without Joining It

The tempting shortcut was to store roles in Cognito custom claims. That fails on a simple fact: **Cognito access tokens cannot carry mutable post-issuance claims.** Role and org change at runtime, and identity providers issue tokens at login.

So Cognito stays the identity provider, while the app owns session gates, org context, and recovery. Role and organization come from the database into an `AuthContext` on every request.

SUPERADMIN has `organizationId = null` in the database. Acting as an org is an explicit, time-boxed session:

```text
SUPERADMIN opens /dashboard/support
          │
          ▼
GET /organization/all?search=        (lists orgs)
          │
          ▼
POST /auth/act-as { organizationId }
          │
          ▼
SuperadminSession upserted → signed JWT
{ sub, actingOrganizationId, type: 'act-as' }
          │
          ▼
FE stores session, sends X-Acting-As: <token> on API calls
          │
          ▼
AuthGuard verifies JWT + DB session
AuthContext.organizationId = actingOrganizationId
```

While acting as, a SUPERADMIN gets OWNER-equivalent privileges **on that org only**. Without an act-as session, they have no effective org for org-scoped operations. Support access and org access are different axes.

The session has a sliding TTL: activity refreshes `expiresAt` (default 60 minutes, env `SUPERADMIN_ACT_AS_TTL_MINUTES`). The frontend shows a persistent banner, `{Org Name} · Acting as · {N}m left`, with an Exit action that clears the session. A time-boxed, visible, revocable session keeps "acting as a customer" from becoming "living as a customer."

SUPERADMIN provisioning is deliberately off the public register path: `POST /auth/superadmin`, authenticated by an existing SUPERADMIN JWT or a bootstrap secret, creates the Cognito user plus a Prisma user with no org. Orgs themselves are bootstrapped by SUPERADMIN creating the org and inviting an OWNER by email. The SUPERADMIN is never a member.

## MFA: Mandatory, but Email First

The hard cut is enforced by **token withholding**. After the password succeeds, Cognito tokens are stored server-side in an `MfaLoginSession` with a 15-minute TTL. The client only receives an `mfaSessionId` and a challenge. Full tokens are issued only after MFA succeeds.

```text
Password OK → Cognito tokens held server-side
          │
          ▼
Zero methods  → MFA_ENROLL    (Email OTP highlighted first)
Has methods   → MFA_CHALLENGE (preferred method, email auto-sent)
          │
          ▼
POST /auth/mfa/verify { mfaSessionId, code, method }
          │
          ▼
Tokens released to client → dashboard
```

Three methods cover the realistic paths:

| Method      | Provider     | Notes                                                         |
| ----------- | ------------ | ------------------------------------------------------------- |
| EMAIL_OTP   | App + SES    | 6-digit, hashed in DB, 10 min TTL, max 5 attempts, 60s resend |
| TOTP        | Cognito TOTP | Pool MFA stays OPTIONAL; the app enforces ≥1 method           |
| BACKUP_CODE | App          | 10 codes × 8 chars, no 0/O/1/I/L, shown once, hashed          |

The invariants matter more than any single method:

- At least one method is always required. You cannot disable your last one.
- Changing your profile email unenrolls Email OTP. If it was your only method, the next login goes through `MFA_ENROLL` again, never a password-only bypass. TOTP is untouched.
- There is no "trust this device" backdoor for staff.

### Why not Cognito EMAIL_OTP

Cognito offers a native email OTP. We didn't use it because it would collide with Cognito's own forgot-password email channel and pool settings. Our app-side SES OTP keeps password recovery on Cognito's email flow while MFA stays app-controlled, so the two channels never fight over the same email.

### Recovery, not lockout

Every design decision here is a lockout prevention story:

- Email OTP first means a new hire enrolls in 30 seconds, not "download an authenticator app and scan a QR."
- Backup codes are regenerable from My Account → Security.
- A SUPERADMIN-only `POST /auth/mfa/reset/:userId` clears methods, backup codes, and pending challenges. The next login is `MFA_ENROLL`: a reset that re-enrolls, not a bypass.

## Trade-offs I'd Make Again

- **DB role, not JWT claim.** Roles change (ownership transfer, backfill, support resets). Reading them from the database per request costs a lookup and buys correctness. A stale JWT claim would have caused exactly the "ADMIN edits OWNER" bug we designed against.
- **Sliding act-as TTL, not fixed.** Support sessions are interrupted constantly. A sliding window expires idle sessions while keeping active work alive. An attacker inherits a short, visible, banner-flagged session instead of an open-ended credential.
- **App-owned MFA, not pool-enforced.** Cognito handles the password and the TOTP verification; the app runs the enrollment, challenge, and recovery flows around it. That split made the kill-switch and the email-OTP flow possible without touching the user pool on every iteration.

## Rollout: Schema First, Act-As Second, MFA Third

Four sequential commits on one PR, frontend aligned at each step:

1. **Schema + RBAC**: role enum, guards, permission matrix
2. **Act-as**: support session, banner, org picker
3. **MFA**: enrollment, challenge, backup codes
4. **Backfill**: OWNER assignment

The backfill script runs dry-run first (`--dry-run` writes a CSV, `--apply` mutates), picks the oldest non-support member per org as OWNER, and marks ambiguous cases REVIEW instead of guessing. Support email patterns are excluded via env. Old support-as-member rows were left untouched. We stopped creating new ones rather than rewriting history.

The kill-switch meant RBAC could ship behind the flag and be flipped on when the backfill was verified. MFA was the only irreversible step, and even it had an escape: the pool can be loosened (not preferred, but possible).

## What We Deliberately Left Out

Honesty about scope is part of the design. Three things we did not build:

- **No SMS MFA.** Email OTP and TOTP cover enrollment without needing a phone-number trust path, and the brief never asked for one.
- **No MFA on customer-facing proposal links.** The hard cut applies to staff dashboard login. Public proposal links keep their existing flow.
- **No granular permission editor.** The four fixed roles are the model. We did not ship a UI to mint arbitrary permission combinations, and nothing in the design pretends otherwise.

## What Stayed With the App

The interesting part wasn't the `Role` enum. It was keeping Cognito as the identity provider while owning session gates, org context, and recovery in the app.

RBAC, act-as, and MFA all depend on the same boundary. The token proves who you are. The app decides what you're allowed to do next, in your own product's context, and it re-decides on every request.

That boundary is what let us ship a hard MFA cut without a migration debacle, let support work inside any org without polluting a single Team list, and made "exactly one OWNER" an invariant the database can enforce. Identity providers are good at verifying people. Deciding what a verified person may do is not a job we can hand to one.
