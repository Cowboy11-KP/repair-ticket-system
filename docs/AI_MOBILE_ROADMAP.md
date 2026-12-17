# Repair Ticket System — AI & Mobile Upgrade

## 1. Product mandate
Extend the existing repair shop system, not the separate AI ServiceOps project. Working product name: AI RepairDesk. Optimize counter throughput, accuracy and staff convenience. Existing flow: receive customer device, create ticket, print receipt/QR, diagnose, quote, customer tracks and approves/rejects, repair and return. Preserve existing customer portal, phone verification, quote lifecycle, inventory and printing behavior.

## 2. Repository and architecture decisions
- Keep one Git repository; preserve existing directory layout. Add `mobile/` for Flutter; web remains React. Reuse existing backend and authoritative database. No rewrite or second backend/database for mobile. Deploy web, API and mobile independently.
- Both clients use authenticated REST APIs; never connect mobile directly to database. Document actual API contracts and backward compatibility. Use existing auth/RBAC where possible; audit mobile token/session strategy, secure storage, revocation and authorization before implementation.
- Start with refresh/polling; add authenticated SSE for ticket-created/updated notifications if justified. Events are emitted after commit, contain minimal data, and trigger refetch; reconnect/refetch fallback. WebSocket only for a demonstrated bidirectional need.
- Flutter is preferred; evaluate compatible stable SDK, Riverpod, camera, on-device OCR (ML Kit), QR/barcode scanner and Drift/SQLite. Verify dependencies and platform permissions. Android-first pilot is a proposed default, not a restriction on future iOS.
- AI provider keys, Sheets credentials, pricing rules and authoritative writes remain server-side. Use provider adapters, timeouts, quotas, feature flags and manual fallback. No mandatory paid provider.

## 3. Target workflow
1. Staff logs in on mobile, finds/creates customer using existing workflow.
2. Capture device label or barcode and optional condition photos. OCR extracts raw text; normalize brand/model/serial/part number; match catalog. Distinguish serial from model and manufacturer regulatory identifiers. Show uncertain fields and alternatives; never invent missing values.
3. Staff types or dictates symptoms in Vietnamese; speech-to-text and structured AI extraction suggest issue categories and descriptions. Preserve original text and allow edits. Run independent work in parallel; never block manual intake.
4. Search compatible parts using verified model/variant and part identifiers. Show price, stock, source, last sync, compatibility evidence and uncertainty. A symptom is not a confirmed diagnosis; suggestions are preliminary, not automatic replacements.
5. Staff reviews fields and optional preliminary quote, submits using existing ticket rules. Backend validates, calculates totals and prevents duplicate creation on retry. Official quotation follows existing diagnosis/approval workflow.
6. Web receives or fetches ticket; counter staff prints existing receipt and QR. Customer uses existing public tracking; no customer app required.
7. Technician scans QR, updates permitted status and photos; web remains primary management interface.

## 4. Data and pricing
Audit existing schema before proposing migrations. Reuse existing customer, ticket, quote, stock and photo models. Add only missing concepts: device catalog and aliases/variants, part catalog, explicit compatibility mappings, supplier/price records, import runs, AI extraction provenance, idempotency keys. Names are conceptual, not verified table names.
Google Sheets/Excel/CSV are optional price-list sources. Prefer validated import/sync into indexed DB rather than LLM reading a whole sheet per request. Define stable external keys, currency VND, price type (cost vs sale), source timestamp, validation, duplicate handling, preview/dry-run, atomic publication and last-known-good snapshot. Do not overwrite inventory quantities from price sheets unless explicitly mapped and approved. Mark stale prices; missing prices remain unknown. Quotes snapshot approved prices; backend computes totals. Never let AI invent prices or compatibility. No auto-purchase or auto-approval.

## 5. Delivery roadmap
### P0 — Audit and documentation (first session)
- Inspect git status, README, docs, AGENTS, actual stack, routes, schema/migrations, auth, ticket/quote/print/tracking/inventory, CI and tests. Record source paths and baseline commands/results; distinguish facts from assumptions.
- Integrate this roadmap into docs without deleting existing content; update README with architecture, scope, roadmap link and verified setup instructions. Create/update task tracker and decision log. Identify API gaps, migration plan, security risks and acceptance tests. No destructive changes, no production writes.
- Gate: baseline recorded, existing flows mapped, implementation plan and blockers documented. If tests cannot run, report why; do not claim pass.
### P1 — Mobile companion vertical slice
- Scaffold Flutter within repo, environment-based API URL, login/logout, secure credentials, customer search, manual intake, ticket detail, camera/photo upload, QR scan. Reuse actual API or add backward-compatible endpoints.
- Gate: authorized staff creates one ticket from mobile; web displays same ID; existing receipt prints and public tracking works. Unauthorized requests fail. Retry does not duplicate tickets. Existing regression tests pass.
### P2 — Smart device scanner
- On-device OCR/barcode, catalog matching, confidence/ambiguity UX, editable fields, manual fallback; optional backend vision for difficult labels. Use anonymized fixtures covering brands, blurry labels, conflicting identifiers and missing data.
- Gate: no unconfirmed model/serial is silently committed; staff can create a ticket without OCR or network AI.
### P3 — Smart intake
- Vietnamese voice/text extraction with validated structured output, provider abstraction, original transcript, editable suggestions, timeout/cancel and privacy controls. Treat image/text as untrusted input, not agent instructions.
- Gate: no fabricated fields; manual intake remains available; measure latency and correction rate against manual baseline.
### P4 — Parts and pricing
- Catalog/compatibility, search, validated CSV import first, optional Google Sheets sync, stale/source indicators, draft quote integration and deterministic totals. Distinguish preliminary estimate from official quote.
- Gate: exact/ambiguous/no-match tests, stale price and failed sync tests, no fabricated price, stock not decremented by suggestion, quote approval behavior preserved.
### P5 — Operational polish / pilot release
- Offline drafts with explicit pending status, safe retry/idempotency, conflict handling; no offline claim of confirmed stock or final ticket ID. Web refresh/SSE if needed, print workflow, CI for web/backend/mobile, release configuration, observability, backup/restore and pilot feedback.
- Gate: end-to-end mobile-to-web-to-customer workflow, offline/reconnect, auth isolation, regression tests, measured throughput and documented deployment/rollback.
### P6 — Optional diagnostic copilot and analytics
- RAG from verified, anonymized repair outcomes and authorized technical documents, evidence citations, human review; inventory and turnaround analytics only with sufficient data. No autonomous diagnosis, purchasing or repair decisions. Not required for first release.

## 6. Performance and UX
Proposed targets to benchmark, not measured claims: 30–90 seconds intake; OCR 1–3s, indexed lookup under 1s, AI extraction 2–5s where feasible. Measure p50/p95, correction rate, duplicate rate, manual fallback and staff satisfaction on actual devices/network. Never delay ticket creation for AI. Large touch targets, one-handed use, Vietnamese labels, visible progress/cancel, auto-save draft, camera permission recovery, accessible contrast. Web keeps existing UI and print templates unless change is needed.

## 7. Security, testing and deployment
Validate all input and upload types/sizes; enforce role/object authorization server-side; rate limit public lookup and AI; redact customer PII/serials from external AI where possible, minimize retention and avoid logging secrets. Use HTTPS in production, private DB, secure mobile storage, scoped Sheets credentials, audit logs and secret-free repo. Preserve existing public tracking verification and avoid exposing internal notes. Test concurrency, idempotency, authorization, quote calculations, migrations, sync failures, OCR ambiguity, AI schema failures and end-to-end regression. Use synthetic data for tests. Separate dev/staging/prod configuration. For Android emulator use 10.0.2.2 with actual API port; physical phone uses LAN IP in controlled dev network; production uses HTTPS API. Do not hardcode illustrative domains/ports. CI builds independently; iOS signing/build requires appropriate Apple tooling. No production deployment or irreversible migration without explicit approval.

## 8. Agent working agreement
Read existing AGENTS.md and repository docs first. Preserve user changes; do not reset, overwrite unrelated files, force push, or commit secrets. Prefer incremental changes and existing conventions. Use Graphify if available as navigation aid, verify against local source. If design MCP is available use it optionally for mobile UI guidance; do not block on it. Record decisions, tests, changed files and next task in docs. Resolve routine reversible decisions independently; ask only for genuine blockers, paid credentials, destructive operations or material business-policy conflicts. Do not ask user to reconstruct chat history. Start with P0, then P1 only after audit gate; subsequent phases follow gates, not all at once.
