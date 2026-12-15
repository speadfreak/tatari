# Business model — in-product, honest, worker-friendly

Workers stay **free forever** — never charged to register, claim, or get paid.
Every fee is shown **before** the transaction, stored in `PlatformSetting`
(Super Admin editable, audit-logged change history), and readable by the
fee calculator at /pricing. Nothing is hard-coded in the UI.

## Streams (all behind config/flags)

| # | Stream | Who pays | Default state | Where it lives |
|---|---|---|---|---|
| 1 | Quick Job urgency fee | Employer/customer | **OFF** (enabled=false, flat 0, 0%) | `quickJobUrgencyFee` setting → shown in Quick Post before submit (`feeEtb` snapshot stored on the job) |
| 2 | Completed-service commission | Worker-side split, shown on quote | 5% (existing) | `fees` setting → bookings |
| 3 | Employer subscriptions | Employer | Starter free / Growth / Scale | `fees.employerPlans`; manual invoicing until a provider connects (Phase 3 flag) |
| 4 | Placement fee (permanent hires) | Employer | Not enabled | Phase 3 — charged only after a confirmed hire |
| 5 | Promoted jobs / featured profiles | Employer | Not enabled | Clearly labeled "Promoted"; never mixed with trust signals |
| 6 | Verified Crew packages | Contractor | Not enabled | Pre-verified teams booking (Phase 3 flag) |
| 7 | Institutional partnerships | NGO/school/municipality | Not enabled | White-label reports (Phase 3 flag) |
| 8 | Training/certification marketplace slot | Partner revenue share | Not enabled | Partner courses → Skills Checks |

## Honest accounting rules

- Revenue rows are created ONLY from real records (`QuickJobPayment` fees,
  invoices). No simulated payments, no invented dashboards — /admin/revenue
  (next iteration of this drop) reads `QuickJob.feeEtb` on filled jobs and
  subscription invoices only.
- Manual payment flow: employer records payment → worker confirms receipt →
  `CONFIRMED`. Until both confirm, earnings show as pending. Workers always
  receive their full pay; employer-side fees never reduce the worker's amount.
- Fee display: Quick Post shows the exact fee line before submit; /pricing
  transparency page reads live config; the fee calculator uses the same.
