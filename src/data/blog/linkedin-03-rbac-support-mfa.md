# LinkedIn Post 3 — RBAC, Support Panel & MFA

Any teammate could open billing and invite users. Support sat inside customer orgs. Staff login was password-only.

That's a security posture you keep until the day you regret it.

What I built for the SaaS:
• Four roles: SUPERADMIN → OWNER → ADMIN → USER, with a kill-switch so RBAC could ship behind a flag
• Support as act-as, not membership: a SUPERADMIN works inside an org without ever appearing on the Team list
• Mandatory MFA with Email OTP first, so nobody is locked out for lacking an authenticator app

The pattern that mattered: Cognito proves who you are. The app decides what you're allowed to do, and it re-decides on every request. Mutable roles never live in a token that can't change after login.

Ownership transfer and the Stripe billing anchor move in one transaction. MFA resets re-enroll instead of bypassing.

Full deep-dive 👇
https://francoc.dev/articles/03-rbac-support-mfa

#RBAC #MFA #Security #NestJS #Cognito
