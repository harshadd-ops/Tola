-- =============================================================================
-- TOLA SOVEREIGN POLYGLOT LEDGER — POSTGRESQL 16 SCHEMA, TRIGGERS & STRICT RLS
-- File: infra/migrations/0001_initial_ledger_rls.sql
--
-- Enforces:
--   1. Zero-Float Law: ALL weights in BIGINT milligrams (`_mg`), fineness in
--      SMALLINT per mille (`_ppt`), norms/rates in INTEGER basis points (`_bps`),
--      money in BIGINT paise (`_paise`). Zero REAL/FLOAT/NUMERIC columns on gold!
--   2. Append-Only Immutability: `BEFORE UPDATE OR DELETE` trigger raising SQLSTATE
--      'P0001' (`immutable_ledger_violation`) on `ledger_events`, `signatures`,
--      and `checkpoints`.
--   3. Cross-Shop Row-Level Security (`ENABLE` + `FORCE ROW LEVEL SECURITY`):
--      Session GUC `app.current_person_id` & `app.current_role` set transactionally
--      via `SELECT set_config(..., true)`. Jeweller A NEVER sees Karigar Rafiq's
--      events with Jeweller B, while Rafiq sees all his linked shops.
-- =============================================================================

BEGIN;

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- -----------------------------------------------------------------------------
-- 0. Transactional Context Helpers for RLS
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION app_current_person_id() RETURNS TEXT
LANGUAGE sql STABLE AS $$
  SELECT NULLIF(current_setting('app.current_person_id', true), '');
$$;

CREATE OR REPLACE FUNCTION app_is_system_worker() RETURNS BOOLEAN
LANGUAGE sql STABLE AS $$
  SELECT COALESCE(current_setting('app.current_role', true), '') = 'system_worker';
$$;

-- Immutability trigger function
CREATE OR REPLACE FUNCTION prevent_immutable_mutation() RETURNS TRIGGER
LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'immutable_ledger_violation: table "%" is append-only; % is forbidden',
    TG_TABLE_NAME, TG_OP
    USING ERRCODE = 'P0001';
END;
$$;

-- -----------------------------------------------------------------------------
-- 1. Core Identity, Shop & Hardware Registries (E-01, E-02, E-03, E-16, E-18)
-- -----------------------------------------------------------------------------
CREATE TABLE shops (
  id                  TEXT PRIMARY KEY,
  name                TEXT NOT NULL,
  native_name         TEXT,
  cluster_code        TEXT NOT NULL DEFAULT 'BLR_AVENUE_RD',
  state_code          CHAR(2) NOT NULL DEFAULT 'KA',
  gstin               TEXT,
  bis_reg_no          TEXT,
  is_sandbox          BOOLEAN NOT NULL DEFAULT FALSE,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE persons (
  id                  TEXT PRIMARY KEY,
  display_name        TEXT NOT NULL,
  native_name         TEXT,
  script_code         TEXT NOT NULL DEFAULT 'Latn',
  primary_role        TEXT NOT NULL CHECK (primary_role IN ('jeweller', 'staff', 'karigar', 'ostagar', 'lender')),
  preferred_lang      TEXT NOT NULL DEFAULT 'en-IN',
  phone_hmac          TEXT UNIQUE,
  gst_registered      BOOLEAN NOT NULL DEFAULT FALSE,
  gstin               TEXT,
  pan_entity_type     TEXT NOT NULL DEFAULT 'INDIVIDUAL' CHECK (pan_entity_type IN ('INDIVIDUAL', 'FIRM_COMPANY', 'NO_PAN')),
  udyam_msme_no       TEXT,
  upi_vpa             TEXT,
  upi_is_merchant_mcc BOOLEAN NOT NULL DEFAULT FALSE,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE shop_memberships (
  shop_id             TEXT NOT NULL REFERENCES shops(id),
  person_id           TEXT NOT NULL REFERENCES persons(id),
  member_role         TEXT NOT NULL CHECK (member_role IN ('owner', 'counter_staff', 'auditor')),
  active              BOOLEAN NOT NULL DEFAULT TRUE,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (shop_id, person_id)
);

CREATE TABLE person_keys (
  key_id              TEXT PRIMARY KEY,
  person_id           TEXT NOT NULL REFERENCES persons(id),
  alg                 TEXT NOT NULL CHECK (alg IN ('ed25519', 'es256')),
  public_key_b64      TEXT NOT NULL,
  key_origin          TEXT NOT NULL CHECK (key_origin IN ('strongbox', 'tee_keystore', 'webauthn_passkey', 'kms_custodial', 'sandbox_demo')),
  registered_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  settlement_ready_at TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '72 hours'),
  revoked_at          TIMESTAMPTZ
);
CREATE INDEX idx_person_keys_person ON person_keys(person_id);

CREATE TABLE karigar_profiles (
  person_id                   TEXT PRIMARY KEY REFERENCES persons(id),
  home_cluster                TEXT,
  craft_specialties           TEXT[] NOT NULL DEFAULT '{}',
  vishwakarma_id              TEXT,
  vishwakarma_upi_txn_count   INTEGER NOT NULL DEFAULT 0 CHECK (vishwakarma_upi_txn_count >= 0),
  karkhana_ostagar_id         TEXT REFERENCES persons(id),
  created_at                  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE shop_karigar_pairs (
  pair_id             TEXT PRIMARY KEY,
  shop_id             TEXT NOT NULL REFERENCES shops(id),
  karigar_id          TEXT NOT NULL REFERENCES persons(id),
  head_seq            BIGINT NOT NULL DEFAULT 0 CHECK (head_seq >= 0),
  head_hash           CHAR(64) NOT NULL DEFAULT repeat('0', 64),
  active              BOOLEAN NOT NULL DEFAULT TRUE,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (shop_id, karigar_id)
);
CREATE INDEX idx_pairs_shop ON shop_karigar_pairs(shop_id);
CREATE INDEX idx_pairs_karigar ON shop_karigar_pairs(karigar_id);

-- E-16: Ostagar / Karkhana Shared-Phone Delegation
CREATE TABLE delegations (
  id                  TEXT PRIMARY KEY,
  shop_id             TEXT NOT NULL REFERENCES shops(id),
  ostagar_id          TEXT NOT NULL REFERENCES persons(id),
  helper_karigar_id   TEXT NOT NULL REFERENCES persons(id),
  scope               TEXT NOT NULL CHECK (scope IN ('issue_return_only', 'full_workshop')),
  helper_sig_b64      TEXT NOT NULL,
  valid_until         TIMESTAMPTZ,
  revoked_at          TIMESTAMPTZ,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- E-18: Legal Metrology Stamped Balance Registry
CREATE TABLE scale_devices (
  id                      TEXT PRIMARY KEY,
  shop_id                 TEXT NOT NULL REFERENCES shops(id),
  make_model              TEXT NOT NULL,
  protocol_family         TEXT NOT NULL CHECK (protocol_family IN ('essae_standard', 'essae_vibra_8n2', 'mettler_sics', 'sartorius_sbi', 'citizen_aczet', 'contech_ascii', 'tola_rig_v2', 'display_ocr')),
  serial_number           TEXT NOT NULL,
  accuracy_class          TEXT NOT NULL CHECK (accuracy_class IN ('CLASS_I', 'CLASS_II', 'NOT_FOR_TRADE')),
  readability_d_mg        INTEGER NOT NULL DEFAULT 1 CHECK (readability_d_mg >= 1),
  verification_e_mg       INTEGER NOT NULL DEFAULT 10 CHECK (verification_e_mg >= 1),
  max_capacity_mg         BIGINT NOT NULL CHECK (max_capacity_mg > 0),
  verification_cert_ref   TEXT,
  verified_until          DATE,
  last_check_weight_at    TIMESTAMPTZ,
  for_trade               BOOLEAN NOT NULL DEFAULT TRUE,
  created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_scales_shop ON scale_devices(shop_id);

-- -----------------------------------------------------------------------------
-- 2. Signed Wastage Norms & Multi-Stage Orders (E-04, E-05)
-- -----------------------------------------------------------------------------
CREATE TABLE wastage_norms (
  id                  TEXT PRIMARY KEY,
  pair_id             TEXT NOT NULL REFERENCES shop_karigar_pairs(pair_id),
  version             INTEGER NOT NULL CHECK (version >= 1),
  ornament_category   TEXT NOT NULL CHECK (ornament_category IN ('plain', 'studded', 'antique', 'casting_dhalai', 'kundan_jadau')),
  wastage_mode        TEXT NOT NULL CHECK (wastage_mode IN ('PercentOfGross', 'PercentOfFine', 'ExtraTouchPpt', 'SetharamInKind')),
  norm_bps            INTEGER NOT NULL DEFAULT 0 CHECK (norm_bps >= 0 AND norm_bps <= 3500),
  extra_touch_ppt     SMALLINT NOT NULL DEFAULT 0 CHECK (extra_touch_ppt >= 0 AND extra_touch_ppt <= 150),
  nyara_karigar_bps   INTEGER NOT NULL DEFAULT 5000 CHECK (nyara_karigar_bps >= 0 AND nyara_karigar_bps <= 10000),
  jeweller_sig_b64    TEXT NOT NULL,
  karigar_sig_b64     TEXT NOT NULL,
  effective_from      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (pair_id, ornament_category, version)
);

CREATE TABLE orders (
  id                  TEXT PRIMARY KEY,
  order_code          TEXT NOT NULL,
  shop_id             TEXT NOT NULL REFERENCES shops(id),
  primary_pair_id     TEXT NOT NULL REFERENCES shop_karigar_pairs(pair_id),
  ornament_category   TEXT NOT NULL,
  stage_code          TEXT NOT NULL DEFAULT 'COMPLETE_MAKE' CHECK (stage_code IN (
    'COMPLETE_MAKE', 'GALAAI', 'TARPATTA', 'DHALAI', 'GHAAT', 'JADAI', 'MEENAKARI', 'CHILAI', 'POLISH', 'RHODIUM', 'BIS_AHC_CORNET'
  )),
  parent_order_id     TEXT REFERENCES orders(id),
  declared_ppt        SMALLINT NOT NULL CHECK (declared_ppt BETWEEN 1 AND 1000),
  norm_id             TEXT NOT NULL REFERENCES wastage_norms(id),
  making_charge_mode  TEXT NOT NULL DEFAULT 'PER_ORDER_FIXED' CHECK (making_charge_mode IN ('PER_ORDER_FIXED', 'PER_GRAM_NET', 'SETHARAM_IN_KIND')),
  agreed_labour_paise BIGINT NOT NULL DEFAULT 0 CHECK (agreed_labour_paise >= 0),
  huid_codes          TEXT[] NOT NULL DEFAULT '{}',
  due_at              TIMESTAMPTZ,
  occasion_date       DATE,
  status              TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_reconciliation', 'disputed', 'settled', 'cancelled')),
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (shop_id, order_code)
);
CREATE INDEX idx_orders_pair ON orders(primary_pair_id);

-- -----------------------------------------------------------------------------
-- 3. Physical Scale Readings & Vernacular Voice Notes (E-08, E-09)
-- -----------------------------------------------------------------------------
CREATE TABLE scale_readings (
  id                      TEXT PRIMARY KEY,
  shop_id                 TEXT NOT NULL REFERENCES shops(id),
  scale_device_id         TEXT REFERENCES scale_devices(id),
  source                  TEXT NOT NULL CHECK (source IN ('serial', 'ble', 'display_ocr', 'manual_dual', 'simulated', 'bench_rig')),
  unit_mode               TEXT NOT NULL DEFAULT 'gold_grams' CHECK (unit_mode IN ('gold_grams', 'carat_stones')),
  gross_weight_mg         BIGINT NOT NULL CHECK (gross_weight_mg >= 0),
  zero_pan_verified       BOOLEAN NOT NULL DEFAULT TRUE,
  stability_spread_mg     INTEGER NOT NULL DEFAULT 0,
  ocr_confidence_bps      INTEGER CHECK (ocr_confidence_bps BETWEEN 0 AND 10000),
  photo_sha256            CHAR(64),
  photo_uri               TEXT,
  raw_frame               TEXT NOT NULL,
  for_trade               BOOLEAN NOT NULL DEFAULT TRUE,
  captured_at             TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_readings_shop ON scale_readings(shop_id);

CREATE TABLE voice_notes (
  id                      TEXT PRIMARY KEY,
  pair_id                 TEXT NOT NULL REFERENCES shop_karigar_pairs(pair_id),
  speaker_person_id       TEXT NOT NULL REFERENCES persons(id),
  lang_code               TEXT NOT NULL,
  audio_sha256            CHAR(64) NOT NULL,
  audio_uri               TEXT,
  stt_model               TEXT NOT NULL,
  transcript_nfc          TEXT NOT NULL,
  confidence_bps          INTEGER NOT NULL DEFAULT 0,
  purge_audio_after       TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '90 days'),
  created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- -----------------------------------------------------------------------------
-- 4. Append-Only Hash-Chained Ledger Events, Signatures & Checkpoints (E-06, E-07, E-17)
-- -----------------------------------------------------------------------------
CREATE TABLE ledger_events (
  event_id                TEXT PRIMARY KEY,
  pair_id                 TEXT NOT NULL REFERENCES shop_karigar_pairs(pair_id),
  shop_id                 TEXT NOT NULL REFERENCES shops(id),
  karigar_id              TEXT NOT NULL REFERENCES persons(id),
  order_id                TEXT REFERENCES orders(id),
  seq                     BIGINT NOT NULL CHECK (seq >= 1),
  event_type              TEXT NOT NULL CHECK (event_type IN (
    'ISSUE', 'RETURN', 'SCRAP_RETURN', 'ASSAY_CORNET_RETURN', 'DUST_CREDIT',
    'HANDOFF_ENDORSE', 'KHARCHI_ADVANCE', 'ADJUSTMENT', 'DISPUTE_OPEN', 'DISPUTE_RESOLVE', 'SETTLEMENT'
  )),
  gross_mg                BIGINT NOT NULL DEFAULT 0,
  stone_mg                BIGINT NOT NULL DEFAULT 0 CHECK (stone_mg >= 0),
  lac_wax_mg              BIGINT NOT NULL DEFAULT 0 CHECK (lac_wax_mg >= 0),
  other_non_metal_mg      BIGINT NOT NULL DEFAULT 0 CHECK (other_non_metal_mg >= 0),
  net_metal_mg            BIGINT NOT NULL DEFAULT 0,
  declared_ppt            SMALLINT NOT NULL DEFAULT 916 CHECK (declared_ppt BETWEEN 1 AND 1000),
  assayed_ppt             SMALLINT CHECK (assayed_ppt BETWEEN 1 AND 1000),
  fine_mg                 BIGINT NOT NULL DEFAULT 0,
  amount_paise            BIGINT NOT NULL DEFAULT 0,
  reading_ids             TEXT[] NOT NULL DEFAULT '{}',
  canonical_body_json     JSONB NOT NULL,
  body_hash               CHAR(64) NOT NULL,
  prev_hash               CHAR(64) NOT NULL,
  event_hash              CHAR(64) NOT NULL,
  server_witness_sig_b64  TEXT NOT NULL,
  idempotency_key         TEXT UNIQUE,
  created_by              TEXT NOT NULL REFERENCES persons(id),
  occurred_at             TIMESTAMPTZ NOT NULL,
  committed_at            TIMESTAMPTZ,
  UNIQUE (pair_id, seq)
);
CREATE INDEX idx_events_pair_seq ON ledger_events(pair_id, seq);
CREATE INDEX idx_events_order ON ledger_events(order_id);

CREATE TRIGGER trg_ledger_events_immutable
BEFORE UPDATE OR DELETE ON ledger_events
FOR EACH ROW EXECUTE FUNCTION prevent_immutable_mutation();

CREATE TABLE signatures (
  id                      TEXT PRIMARY KEY,
  event_id                TEXT NOT NULL REFERENCES ledger_events(event_id),
  pair_id                 TEXT NOT NULL REFERENCES shop_karigar_pairs(pair_id),
  signer_person_id        TEXT NOT NULL REFERENCES persons(id),
  signer_role             TEXT NOT NULL CHECK (signer_role IN ('jeweller', 'karigar', 'endorsee_karigar', 'server_witness')),
  decision                TEXT NOT NULL DEFAULT 'APPROVED' CHECK (decision IN ('APPROVED', 'REJECTED')),
  rejection_reason_nfc    TEXT,
  key_id                  TEXT NOT NULL REFERENCES person_keys(key_id),
  alg                     TEXT NOT NULL CHECK (alg IN ('ed25519', 'es256')),
  public_key_b64          TEXT NOT NULL,
  readback_sha256         CHAR(64) NOT NULL,
  signature_b64           TEXT NOT NULL,
  assurance_tier          TEXT NOT NULL CHECK (assurance_tier IN ('device_key', 'channel_whatsapp_ivr', 'witnessed_in_person')),
  webauthn_auth_data_b64  TEXT,
  webauthn_client_json    TEXT,
  signed_at               TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (event_id, signer_role, signer_person_id)
);
CREATE INDEX idx_signatures_event ON signatures(event_id);

CREATE TRIGGER trg_signatures_immutable
BEFORE UPDATE OR DELETE ON signatures
FOR EACH ROW EXECUTE FUNCTION prevent_immutable_mutation();

-- E-17: C2SP / Merkle Daily Signed Chain Checkpoints
CREATE TABLE checkpoints (
  id                      TEXT PRIMARY KEY,
  pair_id                 TEXT NOT NULL REFERENCES shop_karigar_pairs(pair_id),
  checkpoint_day          DATE NOT NULL,
  head_seq                BIGINT NOT NULL,
  head_hash               CHAR(64) NOT NULL,
  merkle_root_hex         CHAR(64) NOT NULL,
  server_sig_b64          TEXT NOT NULL,
  karigar_countersig_b64  TEXT,
  created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (pair_id, checkpoint_day)
);

CREATE TRIGGER trg_checkpoints_immutable
BEFORE UPDATE OR DELETE ON checkpoints
FOR EACH ROW EXECUTE FUNCTION prevent_immutable_mutation();

-- -----------------------------------------------------------------------------
-- 5. Instant QR Rule 55 Safe-Transit Pass (`C-02` Seizure Shield)
-- -----------------------------------------------------------------------------
CREATE TABLE transit_passes (
  pass_id                 TEXT PRIMARY KEY,
  challan_serial          VARCHAR(16) NOT NULL,
  event_id                TEXT NOT NULL UNIQUE REFERENCES ledger_events(event_id),
  pair_id                 TEXT NOT NULL REFERENCES shop_karigar_pairs(pair_id),
  shop_id                 TEXT NOT NULL REFERENCES shops(id),
  karigar_id              TEXT NOT NULL REFERENCES persons(id),
  hsn_code                VARCHAR(8) NOT NULL CHECK (hsn_code IN ('7108', '7113', '7112')),
  gross_mg                BIGINT NOT NULL,
  net_metal_mg            BIGINT NOT NULL,
  fineness_ppt            SMALLINT NOT NULL,
  ibja_rate_paise_per_g   BIGINT NOT NULL,
  taxable_value_paise     BIGINT NOT NULL,
  kerala_rule138f_req     BOOLEAN NOT NULL DEFAULT FALSE,
  rule138f_part_a_no      TEXT,
  return_due_by           DATE NOT NULL,
  qr_verify_token         TEXT NOT NULL UNIQUE,
  qr_payload_jcs          TEXT NOT NULL,
  server_sig_b64          TEXT NOT NULL,
  issued_at               TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (shop_id, challan_serial)
);

-- -----------------------------------------------------------------------------
-- 6. Reconciliation, Disputes, Kharchi, Settlements & UPI (E-10..E-13, E-20)
-- -----------------------------------------------------------------------------
CREATE TABLE reconciliation_runs (
  id                      TEXT PRIMARY KEY,
  shop_id                 TEXT NOT NULL REFERENCES shops(id),
  period_start            DATE NOT NULL,
  period_end              DATE NOT NULL,
  chains_verified_ok      BOOLEAN NOT NULL,
  created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE variance_flags (
  id                      TEXT PRIMARY KEY,
  run_id                  TEXT NOT NULL REFERENCES reconciliation_runs(id),
  pair_id                 TEXT NOT NULL REFERENCES shop_karigar_pairs(pair_id),
  order_id                TEXT REFERENCES orders(id),
  flag_code               TEXT NOT NULL CHECK (flag_code IN (
    'OVER_NORM', 'TUNCH_SHORTFALL', 'OPEN_BALANCE', 'DUPLICATE', 'UNSIGNED', 'UNUSUAL_FOR_KARIGAR'
  )),
  expected_loss_mg        BIGINT NOT NULL DEFAULT 0,
  actual_loss_mg          BIGINT NOT NULL DEFAULT 0,
  variance_mg             BIGINT NOT NULL DEFAULT 0,
  variance_value_paise    BIGINT NOT NULL DEFAULT 0,
  zscore_bps              INTEGER,
  created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE disputes (
  id                      TEXT PRIMARY KEY,
  pair_id                 TEXT NOT NULL REFERENCES shop_karigar_pairs(pair_id),
  order_id                TEXT REFERENCES orders(id),
  variance_flag_id        TEXT REFERENCES variance_flags(id),
  open_event_id           TEXT NOT NULL REFERENCES ledger_events(event_id),
  resolve_event_id        TEXT REFERENCES ledger_events(event_id),
  status                  TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'proposed', 'resolved')),
  msmed_43bh_paused_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  msmed_43bh_resumed_at   TIMESTAMPTZ,
  agreed_writeoff_mg      BIGINT,
  created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE kharchi_advances (
  id                      TEXT PRIMARY KEY,
  pair_id                 TEXT NOT NULL REFERENCES shop_karigar_pairs(pair_id),
  event_id                TEXT NOT NULL REFERENCES ledger_events(event_id),
  amount_paise            BIGINT NOT NULL CHECK (amount_paise > 0),
  payment_channel         TEXT NOT NULL CHECK (payment_channel IN ('upi', 'cash', 'bank_transfer')),
  sec_40a3_cash_warn      BOOLEAN NOT NULL DEFAULT FALSE,
  settled_in_id           TEXT,
  advanced_at             TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE settlements (
  id                      TEXT PRIMARY KEY,
  pair_id                 TEXT NOT NULL REFERENCES shop_karigar_pairs(pair_id),
  shop_id                 TEXT NOT NULL REFERENCES shops(id),
  karigar_id              TEXT NOT NULL REFERENCES persons(id),
  period_start            DATE NOT NULL,
  period_end              DATE NOT NULL,
  closing_fine_mg         BIGINT NOT NULL,
  gross_labour_paise      BIGINT NOT NULL,
  dust_credit_paise       BIGINT NOT NULL DEFAULT 0,
  kharchi_deducted_paise  BIGINT NOT NULL DEFAULT 0,
  sac_code                VARCHAR(8) NOT NULL DEFAULT '998892',
  gst_rate_bps            INTEGER NOT NULL CHECK (gst_rate_bps IN (0, 500)),
  gst_paise               BIGINT NOT NULL DEFAULT 0,
  tds_194c_bps            INTEGER NOT NULL DEFAULT 0 CHECK (tds_194c_bps IN (0, 100, 200, 2000)),
  tds_194c_paise          BIGINT NOT NULL DEFAULT 0,
  net_payable_paise       BIGINT NOT NULL,
  chain_head_seq          BIGINT NOT NULL,
  chain_head_hash         CHAR(64) NOT NULL,
  jeweller_approved_at    TIMESTAMPTZ,
  karigar_approved_at     TIMESTAMPTZ,
  settlement_event_id     TEXT REFERENCES ledger_events(event_id),
  status                  TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'jeweller_approved', 'approved', 'paid')),
  created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE payment_intents (
  id                      TEXT PRIMARY KEY,
  settlement_id           TEXT NOT NULL REFERENCES settlements(id),
  rail                    TEXT NOT NULL CHECK (rail IN ('upi_p2p', 'upi_mcc_5944', 'imps_neft', 'simulated')),
  tranche_index           SMALLINT NOT NULL DEFAULT 1,
  tranche_total           SMALLINT NOT NULL DEFAULT 1,
  amount_paise            BIGINT NOT NULL CHECK (amount_paise > 0),
  upi_uri                 TEXT,
  psp_reference           TEXT,
  status                  TEXT NOT NULL DEFAULT 'created' CHECK (status IN ('created', 'simulated', 'pending_psp', 'paid', 'failed')),
  created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- -----------------------------------------------------------------------------
-- 7. Consented Work Passport, DPDP Consent, AI Traces & Transactional Outbox (E-14, E-15, E-19)
-- -----------------------------------------------------------------------------
CREATE TABLE consent_records (
  id                      TEXT PRIMARY KEY,
  person_id               TEXT NOT NULL REFERENCES persons(id),
  notice_version          TEXT NOT NULL,
  lang_code               TEXT NOT NULL,
  purpose_code            TEXT NOT NULL CHECK (purpose_code IN ('C1_CORE_LEDGER', 'C2_VOICE_PROCESSING', 'C3_WHATSAPP_IVR', 'C4_WORK_PASSPORT')),
  granted                 BOOLEAN NOT NULL,
  recorded_at             TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  withdrawn_at            TIMESTAMPTZ
);

CREATE TABLE passport_shares (
  id                      TEXT PRIMARY KEY,
  karigar_id              TEXT NOT NULL REFERENCES persons(id),
  consent_record_id       TEXT NOT NULL REFERENCES consent_records(id),
  recipient_label         TEXT NOT NULL,
  scope                   TEXT NOT NULL CHECK (scope IN ('summary_only', 'summary_with_monthly_curve')),
  share_token_hash        CHAR(64) NOT NULL UNIQUE,
  tier_a_fine_mg          BIGINT NOT NULL DEFAULT 0,
  tier_b_fine_mg          BIGINT NOT NULL DEFAULT 0,
  distinct_gstin_shops    INTEGER NOT NULL DEFAULT 0,
  on_time_bps             INTEGER NOT NULL DEFAULT 0,
  mean_variance_bps       INTEGER NOT NULL DEFAULT 0,
  vishwakarma_upi_txns    INTEGER NOT NULL DEFAULT 0,
  bsa_sec63_digest_hex    CHAR(64) NOT NULL,
  karigar_sig_b64         TEXT NOT NULL,
  server_sig_b64          TEXT NOT NULL,
  expires_at              TIMESTAMPTZ NOT NULL,
  revoked_at              TIMESTAMPTZ,
  created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE ai_traces (
  id                      TEXT PRIMARY KEY,
  pair_id                 TEXT REFERENCES shop_karigar_pairs(pair_id),
  agent_name              TEXT NOT NULL,
  provider                TEXT NOT NULL CHECK (provider IN ('google_adk', 'sarvam', 'litert_edge', 'lyzr_optional', 'cached_fallback')),
  model_id                TEXT NOT NULL,
  prompt_version          TEXT NOT NULL,
  input_sha256            CHAR(64) NOT NULL,
  tool_calls_json         JSONB NOT NULL DEFAULT '[]'::jsonb,
  output_json             JSONB NOT NULL,
  zero_digit_guard_passed BOOLEAN NOT NULL DEFAULT TRUE,
  latency_ms              INTEGER NOT NULL DEFAULT 0,
  estimated_cost_paise    INTEGER NOT NULL DEFAULT 0,
  hitl_status             TEXT NOT NULL DEFAULT 'PENDING_HUMAN' CHECK (hitl_status IN ('PENDING_HUMAN', 'HUMAN_APPROVED', 'HUMAN_REJECTED', 'READ_ONLY_INFO')),
  created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE outbox_jobs (
  id                      BIGSERIAL PRIMARY KEY,
  topic                   TEXT NOT NULL CHECK (topic IN ('ws_broadcast', 'whatsapp_notify', 'ivr_call', 'checkpoint_anchor', 'reconcile_pair')),
  payload_json            JSONB NOT NULL,
  status                  TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'done', 'dead_letter')),
  attempts                SMALLINT NOT NULL DEFAULT 0,
  available_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_outbox_pending ON outbox_jobs(status, available_at) WHERE status = 'pending';

-- =============================================================================
-- 8. STRICT ROW-LEVEL SECURITY (CROSS-SHOP ISOLATION GUARANTEE)
--    Jeweller A can ONLY read/write pairs & events belonging to Jeweller A's shop.
--    Karigar Rafiq can read ALL pairs & events across Shop A, Shop B, and Shop C
--    where `karigar_id = app_current_person_id()`, without Shop A ever seeing Shop B!
-- =============================================================================
ALTER TABLE shop_karigar_pairs ENABLE ROW LEVEL SECURITY;
ALTER TABLE shop_karigar_pairs FORCE ROW LEVEL SECURITY;

ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders FORCE ROW LEVEL SECURITY;

ALTER TABLE ledger_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE ledger_events FORCE ROW LEVEL SECURITY;

ALTER TABLE signatures ENABLE ROW LEVEL SECURITY;
ALTER TABLE signatures FORCE ROW LEVEL SECURITY;

ALTER TABLE settlements ENABLE ROW LEVEL SECURITY;
ALTER TABLE settlements FORCE ROW LEVEL SECURITY;

ALTER TABLE transit_passes ENABLE ROW LEVEL SECURITY;
ALTER TABLE transit_passes FORCE ROW LEVEL SECURITY;

ALTER TABLE passport_shares ENABLE ROW LEVEL SECURITY;
ALTER TABLE passport_shares FORCE ROW LEVEL SECURITY;

-- Reusable predicate: Is current caller authorized on `(p_shop_id, p_karigar_id)`?
CREATE OR REPLACE FUNCTION app_can_access_pair(p_shop_id TEXT, p_karigar_id TEXT) RETURNS BOOLEAN
LANGUAGE sql STABLE SECURITY DEFINER AS $$
  SELECT
    app_is_system_worker()
    OR p_karigar_id = app_current_person_id()
    OR EXISTS (
      SELECT 1 FROM shop_memberships sm
      WHERE sm.shop_id = p_shop_id
        AND sm.person_id = app_current_person_id()
        AND sm.active = TRUE
    )
    OR EXISTS (
      SELECT 1 FROM delegations d
      WHERE d.shop_id = p_shop_id
        AND d.helper_karigar_id = p_karigar_id
        AND d.ostagar_id = app_current_person_id()
        AND d.revoked_at IS NULL
        AND (d.valid_until IS NULL OR d.valid_until > NOW())
    );
$$;

CREATE POLICY rls_pairs_isolation ON shop_karigar_pairs
  USING (app_can_access_pair(shop_id, karigar_id))
  WITH CHECK (app_can_access_pair(shop_id, karigar_id));

CREATE POLICY rls_orders_isolation ON orders
  USING (
    app_is_system_worker()
    OR EXISTS (
      SELECT 1 FROM shop_karigar_pairs p
      WHERE p.pair_id = orders.primary_pair_id
        AND app_can_access_pair(p.shop_id, p.karigar_id)
    )
  );

CREATE POLICY rls_events_isolation ON ledger_events
  USING (app_can_access_pair(shop_id, karigar_id))
  WITH CHECK (app_can_access_pair(shop_id, karigar_id));

CREATE POLICY rls_signatures_isolation ON signatures
  USING (
    app_is_system_worker()
    OR EXISTS (
      SELECT 1 FROM shop_karigar_pairs p
      WHERE p.pair_id = signatures.pair_id
        AND app_can_access_pair(p.shop_id, p.karigar_id)
    )
  );

CREATE POLICY rls_settlements_isolation ON settlements
  USING (app_can_access_pair(shop_id, karigar_id))
  WITH CHECK (app_can_access_pair(shop_id, karigar_id));

CREATE POLICY rls_transit_passes_isolation ON transit_passes
  USING (app_can_access_pair(shop_id, karigar_id))
  WITH CHECK (app_can_access_pair(shop_id, karigar_id));

CREATE POLICY rls_passport_shares_owner ON passport_shares
  USING (app_is_system_worker() OR karigar_id = app_current_person_id())
  WITH CHECK (app_is_system_worker() OR karigar_id = app_current_person_id());

COMMIT;
