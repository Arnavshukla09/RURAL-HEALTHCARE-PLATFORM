# Changelog

## 8 December 2026 - pagination, measurement ownership and keyboard access

- Centralized cursor validation and compound timestamp/ID continuation across the list handlers; health measurements now order and continue by `recorded_at`. Existing response aliases, access filters and record redaction are preserved. Historical null ordering timestamps remain a separately documented data-policy decision.
- Bound health-measurement writes to the authenticated patient profile, ignoring client ownership and failing without success data when authorization, validation or the database rejects the request.
- Made the home control keyboard accessible, added header disclosure state/Escape/focus behavior, bounded mobile navigation scrolling and removed nested login buttons/links. The nonmodal assistant handles explicit opening and dismissal focus without taking focus when restored from the session.
- Fixed shorthand `Button asChild` recognition and included Next links in the static control inventory; regenerated source hashes and stable registrations. Kept Playwright runner output separate from verification process/evidence files.
- Local verification: 356 unit tests in 51 files, 25 Chromium public/assistant journeys, the verification skill's health-information journey, 20 Python contracts, type/lint/source, migration integrity, Knip, documentation/publication/client-boundary gates, dataset audit and 21 offline benchmark checks passed. Dependency audit passed under the existing expiring advisory allowlist. Integration smoke passed 3 checks and skipped 26 live-database cases; authenticated database/browser journeys and real-device speech were not run.
- Production build passed with synthetic service configuration after retrying the existing Google Fonts fetch with network access. Supabase Edge-runtime and webpack cache warnings remain. A deliberate removal of measurement ownership binding failed its new regression; restoring the source returned all five focused tests to green, without any database writes.

## 24 November 2026 - repository maintenance and study guide

- Preserved all application components, compatibility exports, route paths, public/offline assets, dataset inputs, model adapters, migrations, license and historical audit evidence. No production database operation, push, deployment or Git history rewrite was performed.
- Moved repository-only agent guidelines into `CONTRIBUTING.md` without dropping security/engineering invariants; ignored local editor/coding-tool folders and additional generated test/cache outputs.
- Modularized the component quality checker into command orchestration and TypeScript-parser source checks. Kept all quality categories; added coverage for multiline imports, re-exports, literal dynamic imports, export forms and strict size exemptions. Removed hardcoded fallback counts and nonexistent pre-commit-hook claims.
- Added direct npm commands for source, types, docs, publication, client boundaries and browser tests. Existing `check:components` callers and CI remain compatible.
- Added `STUDY_GUIDE.md` with prerequisites, code references, nine subsystem lessons, safe exercises, a four-week schedule and interview checkpoints. It restores the useful topics from the removed older guide while correcting obsolete role policies, paths, concurrency examples and unsupported accuracy/certification/cost claims.
- Updated README, architecture, component reference, testing and folder map while retaining the README's 11 sections, diagrams, attribution and earlier CI evidence. Added `REPOSITORY_MAINTENANCE.md` to document preservation/cleanup decisions.
- Deleted only named disposable local outputs: `.vitest/`, `test-results/`, `tsconfig.tsbuildinfo`, root/CI benchmark result JSON and CI Lighthouse report JSON. Verified targets stayed inside the repository and contained no reparse points. Preserved raw CSVs, scratch inputs, environments, dependencies, models and the ignored verified production build/service worker.
- Local verification: **326 unit tests / 49 files**, **20 Python contracts**, TypeScript, ESLint, **25 sealed migrations**, Knip, **349 parsed source files with zero findings**, **38 documentation files with no broken local links**, client boundary (**152 entries / 264 modules**, zero findings), publication scan (zero findings) and production build passed.
- Build emitted non-fatal webpack cache snapshot warnings. Existing Next lint deprecation, Vite config modernization warning and Knip configuration hints remain maintenance items, not failing checks. Fresh database/E2E, real-device speech, model inference, production configuration and clinical review were not performed; earlier dated CI evidence is unchanged.

## 23 November 2026 — restored project documentation structure

- Restored the original README's 11 sections, badges, full-project overview and detailed tables, adding current assistant/security/model information within that structure.
- Restored architecture subsystem coverage and Mermaid diagrams for users, BFF/data boundaries, offline replay, notifications, page controls, task ownership, speech fallback and FHIR export.
- Expanded the FHIR guide with current resource/export diagrams and a clearly planned national-integration flow; retained verification and clinical/identity boundaries.
- Documentation-only correction; application code, model identifiers, ports and database migrations are unchanged.
- Verified all 16 restored/added Mermaid diagrams and local document links; [restoration evidence](reports/DOCUMENTATION_RESTORATION.json) records the documentation scope.

## 23 November 2026 — finishing audit and documentation

- Exact-origin mutation checks, bounded/redirect-denying private voice proxy, sanitized capabilities/logs/errors and public directory field boundaries.
- Independent missing-model fallback, new snapshot digests and explicit same-revision integrity-checked repair; device/owned speech fallback keeps core controls available.
- Revoked stale page selections after modal changes; production rejects browser-local demo claim references; ABDM remains explicitly format-only.
- Added publication/client-boundary/docs-link gates, narrowed secret-scan exceptions and behavioral security mutations.
- Reconciled README, architecture/API/deployment/components/limits/model operations with current source; published scoped audit and verification reports. See [FINAL_AUDIT.md](FINAL_AUDIT.md).

All notable changes to the Rural Healthcare Platform are documented in this file.
The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

> [!NOTE]
> For the complete, uncompressed historical audit trail and pre-v1.0.0 verbose development logs, refer to [Changelog Archive](history/CHANGELOG_ARCHIVE.md).


---

## [Unreleased] - 2026-11-22

### Website controller and accessibility
- Separated floating Chat and Actions panels, collapsed language/offline settings, retained persistent speech/cancel/emergency controls, and grouped location/service/radius/nearest controls. Replaced repeated map-container initialization with one effect-owned Leaflet map and moved route details below it.
- Made the voice registry CI comparison independent of Windows/Linux filesystem order, while still rejecting changed targets, security markers and action dispositions; added portability regressions.
- Registered first-party page controls throughout all 28 routes, with current page/modal menus, numbered/name selection, native field events, enabled/stale-target checks and explicit secure/device/legacy-write handoffs. CI checks registration coverage.
- Shared font, contrast, read/reset and native speech-rate settings between the toolbar and avatar, including emergency pages. Added accessible labels inferred from existing field labels.
- Enabled task replacement during pending reads/model requests, revoked old confirmations, retained truthful acknowledgments of already dispatched writes, and added guided answer corrections.
- Added restricted wake-prefixed speech interruption with echo/confirmation rejection, plus first-party Leaflet/Jitsi API controls and map-owned nearest selection.
- Regenerated all 13 offline catalogs at revision 4 and documented full source mapping, simple operating steps and outstanding device/native/clinical audits. No model identifiers, ports, inference dependencies or migrations changed.

### Persistent multilingual assistant
- Replaced the text widget with a globally mounted lightweight avatar, native guided prompts/commands in all 13 selected languages, finalized voice turns and pictorial controls.
- Added guided symptoms, confirmed appointment creation/cancellation and authorized consultation entry. Runtime receipt checks prevent failed or mismatched writes from being announced as success.
- Added account-owned offline queues, worker/page replay, private-cache cleanup, checksum-verified language packs and emergency/audio resource lifecycle guards.
- Added two append-only sealed migrations for transactional replay and expiry rejection. Database rollout and live-local verification remain required before release.
- Added an optional owned voice service at port 8765, immutable snapshot locks, offline runtime loading and explicit repair at locked commits. Model assets and heavyweight dependencies are not part of the repository.
- Extended CI to require both local database suites and dependency-free Python contracts. Added setup, repository structure and release-audit guidance with explicit model/device/cost limitations.
- Removed startup probing of experimental on-device recognition after Chromium renderer diagnostics exposed a missing backend binder. Added unmocked login editability coverage and idempotent translation-banner/DOM-guard initialization; role-login checks remain enforced.
- Verified official model-license/access metadata; added explicit one-time gated-token authentication and operator-reviewed language declarations. Download tokens are never saved in snapshot locks and are unnecessary at runtime. Seeded GitHub browser, disposable database and quality/build jobs passed for the frontend fix.

## [1.3.0] - 2026-11-14

### Clinical & Resilience Enhancements (Intelehealth Patterns)
- **Client-Side Clinical Media Compression (`lib/media/compressor.ts`):** Hardware-accelerated in-browser Canvas/WebP compressor downscaling 12MP clinical photographs to 1280px at 70% quality, reducing payloads by 85–95% (to 100–250KB) for resilient transmission over rural 2G/3G networks.
- **Edge-Preassigned Relational UUIDs (`lib/offline/outbox.ts`):** Introduced client-side UUID generation (`createClientEntityId()`) preserving parent-child relational integrity (encounters $\rightarrow$ observations) in IndexedDB before syncing to the server.
- **Frontline Decision Support Engine (`lib/clinical/protocol-engine.ts`):** Offline-executable clinical decision trees (Ayu-inspired CDSS) for NCD cardiovascular/diabetes staging and high-risk ANC screening, outputting multilingual clinical recommendations (13 Indian languages) and LOINC-mapped observations.
- **Patient Clinical Pretext Subsystem (`lib/clinical/patient-context.ts`):** Synthesized structured clinical baselines (chronic conditions, allergies, medications, baseline vitals) from patient profiles, cached them locally in `localStorage`, sanitized PII (emails, phone numbers), neutralized prompt injection vectors, and injected the clinical pretext into Gemini AI Chat (`/api/ai-chat`) during Step 4 of the Symptom Checker.
- **Clinical Encounter & Observation Hierarchy (Migration `20261114000000`):** Append-only database migration introducing `public.clinical_encounters` and `public.clinical_observations` protected by PostgreSQL RLS requiring `public.has_care_relationship()`.
- **Offline Batch Processing Support:** Extended `lib/services/offline-sync.service.ts` to validate and batch-insert `clinical_encounters` and `clinical_observations` with client-assigned primary keys.

### UI & Usability Improvements
- **13-Language Multilingual Engine Upgrade:** Expanded UI localization from Hindi/English bilingual toggle to a full client-side Google Translate DOM engine supporting 13 Indian languages (English, Hindi, Marathi, Bengali, Telugu, Tamil, Gujarati, Kannada, Punjabi, Odia, Malayalam, Assamese, Urdu) with GPS/LGD auto-detection, regional dialect mapping, localStorage persistence (`rhcp_language`), and React crash guards.
- **Multi-Tier Facility Routing Semantics:** Differentiated radial search distances (`📐 direct`) from turn-by-turn road driving distances (`🛣️ road`) with automated detour detection ($\ge 2.2\times$) and native navigation app fallbacks on natural terrain barriers.
- **Notification Modal Mobile Viewport Portal:** Resolved mobile PWA notification clipping and accessibility button overlap via React Portal (`createPortal`) mounting directly to `document.body` with a `z-[90]` backdrop overlay and `z-[100]` panel container, escaping `<header>` stacking contexts.

### Test Suite & Verification Expansion
- **Unit Suite Growth:** Expanded Vitest suite to 210 tests across 29 test files (100% passing) with dedicated test suites for the media compressor, clinical protocol engine, relational offline sync, and patient clinical pretext extraction.

---

## [1.2.0] - 2026-11-02

### Security & Hardening
- **Doctor Onboarding Role Source Alignment:** Patched `app/doctor/claim/page.tsx` to remove legacy client-side `.from("profiles")` mutation. User updates now sync contact details to `public.patients` while delegating clinician role provisioning strictly to administrative verification, preserving the single role source of truth (Invariant 2).
- **Review Endpoint Throttling:** Added write-tier rate-limiting (`checkRateLimit(req, "write")`) to `PATCH /api/doctor-requests` to safeguard administrative approval actions against automated replay.
- **Workflow & Runner Modernization:** Updated `.github/workflows/ci.yml` from `supabase/setup-cli@v1` to `@v2`, resolving GitHub Actions Node.js 16/20 runner deprecation notices. Restored scheduled 72-hour Supabase keep-alive ping workflow (`keep-alive.yml`).
- **Audit Allowlist Registration:** Registered high-severity Zod/Serwist PWA build-time schema validation advisories in `audit-allowlist.json` with build-time isolation justifications and unexpired deadlines.

### Documentation Synchronization
- **Postgres Schema & ER Realignment:** Synchronized `docs/DATABASE.md` to reflect all 16 active tables, real column definitions, PostGIS proximity RPCs, composite keys, and RLS policies, removing historical schema drift.
- **API Reference Expansion:** Documented doctor onboarding lifecycle routes (`GET/POST/PATCH /api/doctor-requests`) and administrative directory link endpoints in `docs/API_REFERENCE.md`.

---

## [1.1.0] - 2026-10-21

### Security & Role Scoping
- **Clinician Medical Record Immutability:** Enforced strict HTTP 403 `ACTION_NOT_PERMITTED` in `PATCH` and `DELETE` on `/api/medical-records` for clinicians. Doctors are granted read-only clinical access under established care relationships and cannot mutate historical patient records.
- **Role Redirection Guard on `/records`:** Implemented automatic client-side role guards on `app/records/page.tsx` redirecting doctors to `/doctor/patients` and administrators to `/admin/records`, preventing unauthorized exposure of patient self-service portals and deletion controls.
- **Doctor & Patient Notification Routing Isolation:** Scoped the notification engine (`lib/notifications/notification-engine.ts`) so patient notifications point to `/records` or `/appointments` while clinician notifications route strictly to `/doctor/patients` or `/doctor/appointments`. Filtered patient self-service links from doctor sessions in `getLocalNotifications`.
- **Self-Healing Clinician Role Synchronization:** Implemented server-side detection in `lib/services/appointments.service.ts` that automatically recognizes verified clinicians registered in `public.healthcare_providers` and synchronizes `public.patients.role = 'doctor'`, ensuring Postgres RLS policies function without manual SQL intervention.

### Clinical & UI Resilience
- **Elapsed Appointments Expiry State Machine:** Scheduled consultations where $T_{\text{appt}} + \text{duration} < \text{NOW}()$ automatically shift from the Upcoming queue to the **Past** tab with an amber `Expired / Incomplete` (`समय समाप्त / अपूर्ण`) badge. Active "Join" and "Cancel" buttons are disabled on elapsed consultations.
- **Modularized Doctor Patients Subsystem (`components/doctor-patients/`):** Refactored the doctor patient directory into a modular structure (`index.tsx`, `parts/PatientCard.tsx`, `types.ts`) under the 400 LOC standard. Populated directly from assigned consultations so patients appear with or without uploaded files.
- **Filter Bar Container Containment:** Constrained `RecordFilterRow`, `ScrollableFilterRow`, and `CardHeader` with `w-full min-w-0 max-w-full overflow-hidden` to eliminate horizontal category badge spillover outside white card boundaries.
- **Database Maintenance & Operations Plan:** Added comprehensive state machine documentation, periodic vacuuming, re-indexing, and auto-archival cron runbooks to `docs/DATABASE.md`.

---

## [1.0.0] - 2026-10-18

### Security & Access Control
- **Database Role Derivation Invariant:** Refactored `public.get_user_role()` to derive roles strictly from `public.patients.role`. Client-writable `user_metadata` is completely ignored across all database RLS policies, trigger procedures, and APIs (`SEC-2026-10-17-ROLE-TRUST`).
- **Unconditional Safe Signup:** Hardened `public.handle_new_user()` to assign the `patient` role unconditionally on user registration.
- **Signup & Privilege Escalation Guards:** Trigger `guard_patient_privileges()` rejects any client attempt to insert or update elevated roles (`admin`, `doctor`).
- **Clinical Confidentiality Invariant:** Dropped direct administrative `SELECT` and `UPDATE` policies on `public.medical_records`.
- **Audited Right-to-Erasure RPC:** Introduced `public.admin_erase_medical_record(p_record_id, p_reason)` with mandatory reason validation, atomic deletion, and tamper-resistant audit logging to `access_audit_log`.
- **Doctor Care Relationship Scoping:** Replaced blanket clinician policies with `public.has_care_relationship(p_patient_id, p_doctor_id)`, granting doctors access only to patients with scheduled/in-progress consultations.
- **Production Database Reconciliation:** Reconciled remote Supabase instance (`redacted-project-ref`), purged legacy permissive policies, dropped diagnostic function `get_tables()`, and synchronized the migration ledger.

### Clinical & Resilience Engineering
- **Concurrency & Double-Booking Protection:** Added unique partial index `uq_provider_slot_scheduled` on `appointments` and implemented transactional optimistic concurrency control with HTTP 409 Conflict handling.
- **Offline Outbox & Sync Hardening:** Rewrote IndexedDB outbox queue (`lib/offline/`) with exponential backoff retry, conflict detection, and server-side patient ownership enforcement in `/api/offline-sync`.
- **ABDM & FHIR Conformance:** Standardized medical record bundles to FHIR R4 document standards with client-side JSON export.
- **Migration Immutability Gate:** Added cryptographic SHA-256 verification gate (`scripts/check_migration_immutability.mjs`) in pre-commit hooks and CI to guarantee historical database migrations remain append-only.

---

## [0.9.0] - 2026-10-16

### Added
- Care-relationship RLS integration test suite with 22 contract tests and 7 behavioral mutation proofs.
- Teleconsultation room management via Jitsi Meet integration with room access authorization.
- PM-JAY facility directory covering district and sub-district hospitals across India.

### Changed
- Migrated PWA service worker toolchain from legacy Workbox wrappers to `@serwist/next` with offline asset precaching.
- Reduced initial landing page image payload by 86.6% via WebP conversion.

---

## [0.8.0] - 2026-10-11

### Added
- Real-time notification engine with Web Audio feedback and appointment lifecycle triggers.
- Multi-tier emergency module with offline visual first-aid guides and SOS calling.
- Multilingual symptom checker with 13-language support via Google Translate DOM engine (upgraded from initial Hindi/English toggle).

---

## [0.1.0] - 2026-07-01

### Initial Release
- Core schema, Supabase Auth integration, and basic clinical records viewer.
