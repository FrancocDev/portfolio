# LinkedIn Post 3 · RBAC, Support Panel & MFA

Any teammate could open billing and invite users. Support sat inside customer orgs. Staff login was password-only.

That posture is fine until the day you regret it.

What I replaced it with at the SaaS:
• Four roles: SUPERADMIN → OWNER → ADMIN → USER, shipped behind a kill-switch flag
• Support as act-as, not membership. A SUPERADMIN works inside an org without ever appearing on its Team list.
• Mandatory MFA that starts with an email code, so nobody is locked out for lacking an authenticator app

The pattern that mattered:
• Cognito proves who you are
• The app decides what you're allowed to do, and it re-decides on every request
• Mutable roles never live in a token that can't change after login

Details you don't want to get wrong:
• Ownership transfer and the Stripe billing anchor move in one transaction
• MFA resets re-enroll instead of bypassing
• Email-only MFA keeps recovery on Cognito's channel

Support inside customer orgs: act-as or real membership? What do you use?

Full deep-dive 👇
https://francoc.dev/articles/03-rbac-support-mfa

#RBAC #MFA #Security #NestJS #Cognito
