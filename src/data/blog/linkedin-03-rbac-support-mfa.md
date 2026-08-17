# LinkedIn Post 3 · RBAC, Support Access & MFA

A valid login is not authorization.

In a B2B SaaS that runs the proposal-to-billing workflow, I replaced flat access with four explicit roles, time-boxed support sessions, and MFA that never falls back to password-only access.

The boundary that mattered: Cognito verifies identity; the product evaluates permissions from current business context on every request.

That made ownership changes, customer support, and account recovery safer to reason about.

Full case study: https://francoc.dev/articles/03-rbac-support-mfa

#RBAC #MFA #NestJS #Cognito #SaaS
