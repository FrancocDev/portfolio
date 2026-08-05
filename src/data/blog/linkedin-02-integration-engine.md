# LinkedIn Post 2 · Integration Engine & QuickBooks

52 business rules. One 1,689-line file. Real money flowing through it.

Every Stripe payment meant syncing an invoice, recording a payment, and reconciling the deposit. All inside one monster service.

Then a second integration showed up (GoHighLevel CRM). My options: add 800 more lines, or design an engine.

The engine won.

How it works now:
• Domain services publish business events (`client.created`, `proposal.updated`)
• Provider modules subscribe and react only if that integration is connected
• QuickBooks handles accounting. GoHighLevel handles contacts. Same events, different consumers.

Rules that shaped the design:
• Two-step money flow: Undeposited Funds → Deposit when the payout settles
• All-or-nothing deposits: accounting doesn't do partial state
• Error 6000 auto-recovery: "already in another deposit" becomes a reconciliation, not a failure
• Stripe fees as line items: gross, fee, net, all in the books

Result: 1,689 → ~200 lines. Support tickets down ~80%. Every step deployable, every step reversible, real payments flowing the entire time.

The lesson: an integration is not an API wrapper. It's a consistency boundary between products that never shared one state machine.

When a second provider shows up, do you refactor or bolt it on?

Full deep-dive 👇
https://francoc.dev/articles/02-integration-engine-quickbooks

#Integrations #QuickBooks #Stripe #NestJS #EventDrivenArchitecture
