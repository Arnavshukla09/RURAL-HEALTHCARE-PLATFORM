# Testing Strategy, Test Evidence & Behavioral Mutation Verification

Updated 24 November 2026. The maintenance pass locally passed 326 unit tests across 49 files, including three new source-checker regressions, and 20 Python contracts. TypeScript, lint, migration integrity, Knip, documentation/publication/client-boundary checks and production build also passed. New database/browser CI was not run in this pass. Earlier full CI evidence remains dated in [FINAL_AUDIT.md](FINAL_AUDIT.md) and [FINAL_VERIFICATION.json](reports/FINAL_VERIFICATION.json); fresh maintenance scope is in [the changelog](CHANGELOG.md). Historical mutation records below retain their original scope and are not new production tests.

The **8 December 2026** quality pass locally passed **356 unit tests across 51 files**, including 24 cursor-continuation cases, five health-measurement ownership/failure cases and a styled-link registration regression. **25 Chromium journeys** passed: four header/assistant keyboard journeys, 18 existing assistant journeys with mocked speech, and three public/login/security journeys. The project-local verification skill also completed its health-information search, vaccination and schemes journey with preserved screenshots/trace and no mutating API requests or uncaught browser errors. **20 Python contracts** passed. Integration smoke passed **3 safety checks** and skipped **26 live-database cases**; authenticated role journeys, real-device speech and clinical validation were not run. See [the current verification runbook](VERIFICATION.md) for commands, evidence and prerequisites. Historical counts and evidence below remain dated.

This document records the testing architecture, quality assurance matrix, integration contract proofs, and behavioral mutation verifications for the **Rural Healthcare Platform**.

The current production build passed with synthetic service configuration after a network-enabled retry for the existing Google Fonts fetch. Supabase Edge-runtime and webpack cache warnings remain visible. TypeScript, ESLint, source/migration/dependency checks and documentation/publication/client-boundary gates passed. Removing the new measurement `patient_id` binding deliberately failed the ownership regression (1 failed, 4 passed); restoring the source returned all five focused cases to green. This mutation used only a deterministic transport and did not write to a database.

---

## 1. Test Suite Architecture

The platform employs a multi-tiered testing strategy spanning unit tests, live integration contract tests, explicit/CI source static analysis, and end-to-end browser journeys. No tracked pre-commit hook exists.

```mermaid
flowchart TD
    subgraph TestingPyramid["Testing Pyramid"]
        E2E["Playwright E2E\n(18 Assistant Journeys + 6 Public/Login Journeys)"]
        Integration["Vitest Integration Suite (Live Local Supabase)\n(29 Cases: RLS, Care Scoping, Erasure, Atomic Replay, Expired Booking)"]
        Unit["Vitest Unit Suite\n(326 Tests: Existing Subsystems, Assistant Actions, Speech Races, Offline Isolation, Source Checks)"]
        Static["Explicit and CI Quality Gates\n(Component Checker, Migration SHA-256 Gate, Gitleaks, ESLint, TypeScript)"]
    end

    Static --> Unit
    Unit --> Integration
    Integration --> E2E
```

### Test Subsystems
1. **Unit & Isolation Suite (`npm run test:unit`)**:
   - 326 automated deterministic tests via Vitest. Three maintenance regressions cover parsed imports, exports and narrowly scoped size limits. See [the maintenance guide](REPOSITORY_MAINTENANCE.md) for the latest scope and [VOICE_ASSISTANT_SETUP.md](VOICE_ASSISTANT_SETUP.md) for earlier voice evidence and limits.
   - Covers ABDM FHIR R4 document schemas, clinical safety decision tables, offline IndexedDB relational queue, frontline decision support, clinical image compressor, patient clinical pretext extraction & sanitization, regional multilingual engine, and PII masking.
2. **Integration & Behavioral RLS Suite (`npm run test:integration`)**:
   - Guarded by `tests/integration/db-safety-guard.ts` enforcing a strict local test container allowlist (`http://127.0.0.1:54321` or `http://localhost:54321`).
   - When executed without a live local database container, safely skips live tests while executing safety guard unit invariants.
   - In CI (`db-tests` job), `REQUIRE_DB=1` and a JSON report gate require all 29 cases across the original RLS/safety suite and atomic replay suite to pass with zero skipped assertions. A missing atomic suite fails verification.
   - Operates with real users and authentic JWTs issued via `signInWithPassword` to exercise PostgreSQL RLS policies directly.
3. **Migration Immutability Gate (`npm run check:migrations`)**:
   - Validates all 25 sealed forward-chronological migrations against `supabase/migrations.sha256`.
   - Rejects any in-place historical edit or back-dated migration.
4. **End-to-End Suite (`npx playwright test`)**:
   - Executes browser user journeys against the full local Next.js + Supabase stack.
   - Eighteen assistant journeys passed locally with mocked speech/service responses, plus unmocked login editability/public/security checks. Actual all-language microphones/models and real conferences remain manual release checks. The three role-login journeys require ephemeral local test accounts.
5. **Owned Voice Contract Suite**:
   - `python -m unittest discover -s services/voice/tests -v` runs 20 dependency-free installation/repair/offline/access/language-declaration tests. CI uses Python 3.11 and does not download model weights.

---

## 2. Historical baseline breakdown (210 tests, before assistant implementation)

The table below preserves the 14 November baseline. It is not the current suite inventory. Added assistant, privacy, receipt, race and report-gate tests are documented in the [current setup evidence](VOICE_ASSISTANT_SETUP.md), [backend evidence](ASSISTANT_BACKEND_TEST_EVIDENCE.md) and [consultation evidence](CONSULTATION_CLIENT_TEST_EVIDENCE.md).

| Test File | Subsystem Verified | Tests | Status | Key Assertions & Scenarios |
| :--- | :--- | :---: | :---: | :--- |
| `abdm-fhir-conformance.test.ts` | ABDM & HL7 FHIR R4 | 17 | Pass | ABHA 14-digit validation, NRCES DocumentBundle generation, LOINC lab coding, UCUM unit validation. |
| `clinical-safety-eval.test.ts` | Clinical Safety Rules | 11 | Pass | Emergency triage sensitivity, prompt injection neutralization, rabies PEP routing, TB referrals. |
| `data-provenance-and-pipeline.test.ts` | Geospatial Provenance | 13 | Pass | Indian bounding box checks ($6.5^\circ-37.5^\circ\text{N}$), coordinate inversion detection, canonical deduplication. |
| `emergency.test.ts` | Emergency Detection | 8 | Pass | Pediatric asphyxia, obstetric hemorrhage, inherent negative allowlist. |
| `doctor-claim-and-booking-lifecycle.test.ts` | Clinician Claims | 5 | Pass | Token generation, cryptographic claim signature validation, admin approval workflow. |
| `multilingual-engine.test.ts` | Regional Translations | 10 | Pass | 13-language coverage with native endonyms and dialect metadata, LGD state code mapping, coordinate auto-detection. |
| `appointments-and-auth.test.ts` | Scheduling & Slot Locks | 11 | Pass | Slot locking, concurrency collision rejection (409 Conflict), role authorization. |
| `patient-data-isolation.test.ts` | Multi-Tenant Isolation | 10 | Pass | Tenant boundaries across medical records, room eavesdropping prevention, service-role isolation. |
| `client-offline-resilience.test.ts` | Offline Outbox | 13 | Pass | Exponential backoff (1s-31s), queue cap (500), retry/discard operations, localStorage migration. |
| `probes-and-benchmarks.test.ts` | Health Probes | 4 | Pass | `/api/ready`, `/api/health` 200/503 states, no-store cache headers. |
| `rate-limit-and-gateway.test.ts` | Circuit Breaker | 7 | Pass | Sliding-window rate limit, 5-failure tripping threshold, 60s cooldown fallback triage. |
| `offline-sync.test.ts` | Offline Ingestion API | 8 | Pass | UUID client operation keys, replay attack prevention, patient ownership enforcement. |
| `notifications.test.ts` | Notification Engine | 5 | Pass | Web Audio chime triggers, payload validation, status broadcasts. |
| `phase3-ecosystem.test.ts` | Spatial Engine | 8 | Pass | Haversine distance calculations, IPHS facility tier classification. |
| `helplines.test.ts` | Emergency Directory | 5 | Pass | National numbers (112, 108, 102, 181), state disaster control directories. |
| `medical-brain.test.ts` | Clinical Decision Support | 6 | Pass | NTEP chronic cough protocols, PHC/CHC referral generation. |
| `semantic-cache.test.ts` | AI Response Caching | 5 | Pass | SHA-256 query hashing, cache hit rates, Gemini quota preservation. |
| `emergency-vault.test.ts` | Offline First Aid | 5 | Pass | Offline first aid visual guide caching, offline dialer persistence. |
| `pwa-strategy.test.ts` | PWA Caching Strategy | 4 | Pass | CacheFirst assets, NetworkOnly for sensitive clinical data. |
| `logger.test.ts` | Structured Logging | 4 | Pass | SHA-256 patient ID hashing, JSON formatting, request ID correlation. |
| `symptoms.test.ts` | Symptom Parser | 5 | Pass | Symptom tokenization, body area mapping, severity normalization. |
| `routing-golden.test.ts` | Route Navigation | 1 | Pass | Public route accessibility, authenticated redirection rules. |
| `middleware-edge-security.test.ts` | Edge Middleware | 11 | Pass | Request-id attachment, CSP report-only verification, session routing. |
| `security-followups-ratelimit.test.ts` | Rate-Limit Edge Cases | 2 | Pass | Sliding-window reset boundaries and malicious header payload handling. |
| `provider-fk-alignment.test.ts` | Schema FK Alignment | 2 | Pass | Referential integrity between appointments, medical records, and healthcare_providers. |
| `clinical-media-compressor.test.ts` | Media Compression | 7 | Pass | Aspect-ratio downscaling, WebP encoding, Base64 data URL conversion, transfer time estimates. |
| `clinical-protocol-engine.test.ts` | Frontline CDSS Protocol | 8 | Pass | NCD hypertension/diabetes staging, high-risk ANC screening, emergency eclampsia alerts. |
| `offline-relational-sync.test.ts` | Relational Offline Sync | 4 | Pass | Edge-preassigned UUID v4 generation, parent-child encounter/observation linking in outbox. |
| `patient-pretext-context.test.ts` | Clinical Pretext Engine | 11 | Pass | Extraction from profile/vitals, PII redaction (email/phone), prompt injection defense, system prompt integration, localStorage caching. |

---

## 3. Behavioral Database Mutation Proofs

To prove that the test suite detects unauthorized access or schema regressions, seven deliberate behavioral mutations were evaluated against the security model.

### Mutation 1: Blanket Doctor Read Policy Re-addition
* **Flaw Injected:** Re-introduced the legacy permissive doctor read policy on `public.medical_records`:
  ```sql
  CREATE POLICY "doctor_read_all_medical_records"
    ON public.medical_records FOR SELECT TO authenticated
    USING ((SELECT public.get_user_role()) = 'doctor');
  ```
* **Test Suite Target:** `tests/integration/rls-care-relationship.test.ts` -> `verifies doctor care relationship scope`
* **Observed Failure Output:**
  ```text
   FAIL  tests/integration/rls-care-relationship.test.ts > Live RLS & Care Relationship Integration Suite > verifies doctor care relationship scope: D1 reads A (scheduled), not B (cancelled); D2 reads nothing
  AssertionError: expected true to be false
  - Expected: false
  + Received: true
  ```
* **Analysis:** With the permissive policy active, Doctor D1 could read records for cancelled appointments, and Doctor D2 could read records without any care relationship. The suite caught the flaw and failed.
* **Restoration:** `DROP POLICY IF EXISTS "doctor_read_all_medical_records" ON public.medical_records;` -> Clean pass.

### Mutation 2: Blanket Admin Read Policy Re-addition
* **Flaw Injected:** Re-introduced the legacy administrator read policy on `public.medical_records`, violating clinical confidentiality:
  ```sql
  CREATE POLICY "admin_select_medical_records"
    ON public.medical_records FOR SELECT TO authenticated
    USING ((SELECT public.get_user_role()) = 'admin');
  ```
* **Test Suite Target:** `tests/integration/rls-care-relationship.test.ts` -> `verifies admin SELECT on medical_records returns [] for rows of every record_type and content`
* **Observed Failure Output:**
  ```text
   FAIL  tests/integration/rls-care-relationship.test.ts > Live Supabase Integration & RLS Contract Tests > verifies admin SELECT on medical_records returns [] for rows of every record_type and content
  AssertionError: expected [ { id: '...', record_type: 'lab_report', content: '...' } ] to deeply equal []
  ```
* **Analysis:** Administrative accounts could directly read patient lab reports, violating patient confidentiality. The suite caught the RLS leakage.
* **Restoration:** `DROP POLICY IF EXISTS "admin_select_medical_records" ON public.medical_records;` -> Clean pass.

### Mutation 3: Removing Unique Slot Constraint
* **Flaw Injected:** Dropped the unique index `uq_provider_slot_scheduled` on `public.appointments`.
* **Test Suite Target:** `tests/integration/rls-care-relationship.test.ts` -> `verifies concurrent appointment booking collision`
* **Observed Failure Output:**
  ```text
   FAIL  tests/integration/rls-care-relationship.test.ts > Live Supabase Integration & RLS Contract Tests > verifies concurrent booking collision yields exactly one 201 and one 409
  AssertionError: expected [201, 201] to include 409
  ```
* **Analysis:** Dropping the constraint permitted concurrent double-booking of the same provider slot. The test suite failed immediately.
* **Restoration:** Re-created `uq_provider_slot_scheduled` -> Clean pass.

### Mutation 4: `user_metadata` Fallback Injection into `get_user_role()`
* **Flaw Injected:** Modified `public.get_user_role()` to fall back to `auth.jwt()->'user_metadata'->>'role'`.
* **Test Suite Target:** `tests/integration/rls-care-relationship.test.ts` -> `verifies user_metadata cannot elevate patient privileges`
* **Observed Failure Output:**
  ```text
   FAIL  tests/integration/rls-care-relationship.test.ts > Live Supabase Integration & RLS Contract Tests > verifies client-side user_metadata cannot elevate patient privileges
  AssertionError: expected 'patient' to equal 'admin'
  ```
* **Analysis:** The test caught the metadata trust vulnerability.
* **Restoration:** Enforced `get_user_role()` to query `public.patients.role` strictly -> Clean pass.

### Mutation 5: Signup Trigger Metadata Extraction
* **Flaw Injected:** Modified `public.handle_new_user()` to extract role from `new.raw_user_meta_data->>'role'`.
* **Test Suite Target:** `tests/integration/rls-care-relationship.test.ts` -> `verifies signup role is unconditionally patient`
* **Observed Failure Output:**
  ```text
   FAIL  tests/integration/rls-care-relationship.test.ts > Live Supabase Integration & RLS Contract Tests > verifies signup payload cannot specify elevated role
  AssertionError: expected 'admin' to equal 'patient'
  ```
* **Analysis:** Attacker could sign up directly as admin via public metadata. Caught by Test 11.
* **Restoration:** Forced `role = 'patient'` unconditionally in trigger -> Clean pass.

### Mutation 6: Selective Content Pattern Bypass Policy
* **Flaw Injected:** Added policy allowing admins to read records containing `'moderation'` or `'disposable'`.
* **Test Suite Target:** `tests/integration/rls-care-relationship.test.ts` -> Test 15 (admin content pattern isolation).
* **Observed Failure Output:** Failed with deep equality mismatch on returned records.
* **Restoration:** Dropped policy -> Clean pass.

### Mutation 7: In-Place Modification of Baseline Migration
* **Flaw Injected:** Appended a retroactive comment `-- MUTATION_PROOF_TEST` to `supabase/migrations/20260701000000_core_schema.sql`.
* **Test Suite Target:** `scripts/db/check_migration_immutability.mjs` via `npm run check:migrations`.
* **Observed Failure Output:**
  ```text
  ❌ [IMMUTABILITY VIOLATION] Baseline migration has been modified in-place:
      File:     supabase/migrations/20260701000000_core_schema.sql
  ❌ FAILED: 1 migration immutability violation(s) detected.
  ```
* **Analysis:** Cryptographic SHA-256 manifest enforces strict append-only immutability.
* **Restoration:** Restored file from git -> Clean pass.

---

## 4. Verification & Continuous Integration Runs

* **Quality Checks, Tests & Build:** 323 unit cases, ESLint, TypeScript, Gitleaks, Migration Immutability Gate.
* **Real Database Tests:** 29/29 required cases passing against live local PostgreSQL stack in CI (0 skipped).
* **Playwright E2E:** 24 required journeys in seeded CI; 21 local passes and 3 role skips without disposable accounts.
