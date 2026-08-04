# LinkedIn Post 2 — Integration Engine & QuickBooks

52 business rules. One 1,689-line file. Real money flowing through it.

When Stripe fires `payment_intent.succeeded`, this happens: invoice synced → payment recorded → deposit created when payout settles. Three QuickBooks entities, one event chain.

It wasn't always this clean.

The problem: everything lived in one service. OAuth, invoice sync, deposit reconciliation, error handling. Then a second integration request came (GoHighLevel CRM). My options: add 800 more lines, or design an engine.

Rules that shaped the design:
• Two-step money flow: Undeposited Funds → Deposit when payout settles
• All-or-nothing deposits — accounting doesn't do partial state
• Error 6000 auto-recovery — "already in another deposit" becomes a reconciliation, not a failure
• Stripe fees as QBO line items — gross, fee, net, all in the books

Result: 1,689 → ~200 lines. Support tickets dropped ~80%. The migration was iterative — each step deployable, each step reversible, real payments flowing the entire time.

Full deep-dive 👇
https://francoc.dev/articles/02-integration-engine-quickbooks

#Integrations #QuickBooks #Stripe #NestJS #EventDrivenArchitecture
