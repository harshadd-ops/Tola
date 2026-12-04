package store

import (
	"context"
	"crypto/rand"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"strings"
	"sync"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/tech4bharat/tola/services/gateway-go/internal/crypto"
)

var (
	ErrImmutableLedgerViolation = errors.New("immutable_ledger_violation: UPDATE or DELETE on append-only ledger is forbidden")
	ErrCrossShopForbidden       = errors.New("rls_isolation_denied: caller is not authorized on this shop-karigar pair")
	ErrDeviceCoolingOff         = errors.New("device_cooling_off_active: newly registered device key must wait 72h before signing settlements")
	ErrUnregisteredSignerKey    = errors.New("unregistered_signer_key: public key is unregistered or does not match authorized person")
	ErrPassportRevokedOrExpired = errors.New("passport_gone: share link has expired or been revoked by karigar")
	ErrNotFound                 = errors.New("resource_not_found")
)

type DeviceKey struct {
	KeyID             string    `json:"key_id"`
	PersonID          string    `json:"person_id"`
	PublicKeyHex      string    `json:"public_key_hex"`
	RegisteredAt      time.Time `json:"registered_at"`
	SettlementReadyAt time.Time `json:"settlement_ready_at"`
}

type SyncItemInput struct {
	EventID          string          `json:"event_id"`
	PairID           string          `json:"pair_id"`
	ShopID           string          `json:"shop_id"`
	KarigarID        string          `json:"karigar_id"`
	EventType        string          `json:"event_type"`
	WeightMg         int64           `json:"weight_mg"`
	FinenessPpt      int             `json:"fineness_ppt"`
	Body             json.RawMessage `json:"body"`
	ReadbackHashHex  string          `json:"readback_sha256_hex"`
	JewellerPubHex   string          `json:"jeweller_pubkey_hex"`
	JewellerSigHex   string          `json:"jeweller_sig_hex"`
	KarigarPubHex    string          `json:"karigar_pubkey_hex"`
	KarigarSigHex    string          `json:"karigar_sig_hex"`
	SignerKeyID      string          `json:"signer_key_id,omitempty"`
	OccurredAt       time.Time       `json:"occurred_at"`
}

type CommittedEvent struct {
	EventID         string          `json:"event_id"`
	PairID          string          `json:"pair_id"`
	ShopID          string          `json:"shop_id"`
	KarigarID       string          `json:"karigar_id"`
	Seq             uint64          `json:"seq"`
	EventType       string          `json:"event_type"`
	WeightMg        int64           `json:"weight_mg"`
	FinenessPpt     int             `json:"fineness_ppt"`
	Body            json.RawMessage `json:"body"`
	BodyHashHex     string          `json:"body_hash_hex"`
	PrevHashHex     string          `json:"prev_hash_hex"`
	EventHashHex    string          `json:"event_hash_hex"`
	WitnessSigHex   string          `json:"witness_sig_hex"`
	Warnings        []string        `json:"warnings"`
	OccurredAt      time.Time       `json:"occurred_at"`
}

type OutboxJob struct {
	ID        int64     `json:"id"`
	Topic     string    `json:"topic"`
	Payload   string    `json:"payload"`
	Status    string    `json:"status"`
	CreatedAt time.Time `json:"created_at"`
}

type PassportShareRecord struct {
	ID                   string    `json:"id"`
	Token                string    `json:"token"`
	KarigarID            string    `json:"karigar_id"`
	RecipientLabel       string    `json:"recipient_label"`
	TierAFineMg          int64     `json:"tier_a_fine_mg"`
	TierBFineMg          int64     `json:"tier_b_fine_mg"`
	DistinctGstinShops   int       `json:"distinct_gstin_shops"`
	OnTimeBps            int       `json:"on_time_bps"`
	VishwakarmaUpiTxns   int       `json:"vishwakarma_upi_txns"`
	ExpiresAt            time.Time `json:"expires_at"`
	Revoked              bool      `json:"revoked"`
	ViewsRemaining       int       `json:"views_remaining"`
	AuditAccessTimestamps []string `json:"audit_access_timestamps"`
}

type TransitPassPublicView struct {
	VerifyToken   string `json:"qr_verify_token"`
	ChallanSerial string `json:"challan_serial"`
	ShopName      string `json:"shop_name"`
	ShopGSTIN     string `json:"shop_gstin"`
	HSNCode       string `json:"hsn_code"`
	GrossMg       int64  `json:"gross_mg"`
	FineMg        int64  `json:"fine_mg"`
	FinenessPpt   int    `json:"fineness_ppt"`
	IssuedDate    string `json:"issued_date"`
	ReturnDueBy   string `json:"return_due_by"`
	DualSigned    bool   `json:"dual_signed"`
	VehiclePartB  string `json:"vehicle_part_b"`
}

type idemCacheKey struct {
	callerPersonID string
	key            string
}

type personPubKey struct {
	personID  string
	pubKeyHex string
}

// LedgerStore provides thread-safe, RLS-enforced storage with optional PostgreSQL 16 pgxpool backing.
type LedgerStore struct {
	pgPool        *pgxpool.Pool
	witnessSeed   []byte

	mu                    sync.RWMutex
	pairLocksMu           sync.Mutex
	pairLocks             map[string]*sync.Mutex

	shopOwners            map[string]string               // shopID -> ownerPersonID
	delegations           map[string]map[string]bool      // ostagarID -> helperKarigarID -> allowed
	deviceKeys            map[string]DeviceKey            // keyID -> DeviceKey
	deviceKeysByPersonPub map[personPubKey]DeviceKey      // (personID, lower(pubKeyHex)) -> DeviceKey
	eventsByPair          map[string][]CommittedEvent     // pairID -> ordered slice (seq 1..N)
	eventsByID            map[string]CommittedEvent       // eventID -> CommittedEvent (idempotency)
	idemResponses         map[idemCacheKey][]CommittedEvent // (callerPersonID, Idempotency-Key) -> cached batch result
	outbox                []OutboxJob
	passports             map[string]*PassportShareRecord // token -> record
	passportsByID         map[string]*PassportShareRecord // id -> record
	transitPasses         map[string]TransitPassPublicView
	webhookNonces         map[string]time.Time
}

func NewLedgerStore(pgPool *pgxpool.Pool, witnessSeed []byte) *LedgerStore {
	if len(witnessSeed) != 32 {
		witnessSeed = []byte("tola-gateway-witness-seed-32byte")
	}
	s := &LedgerStore{
		pgPool:        pgPool,
		witnessSeed:   witnessSeed,
		pairLocks:     make(map[string]*sync.Mutex),
		shopOwners:    map[string]string{
			"shop-shetty":  "p-suresh",
			"shop-zaveri":  "p-mehta",
			"shop-bowbazar": "p-sen",
		},
		delegations:           make(map[string]map[string]bool),
		deviceKeys:            make(map[string]DeviceKey),
		deviceKeysByPersonPub: make(map[personPubKey]DeviceKey),
		eventsByPair:          make(map[string][]CommittedEvent),
		eventsByID:            make(map[string]CommittedEvent),
		idemResponses:         make(map[idemCacheKey][]CommittedEvent),
		passports:     make(map[string]*PassportShareRecord),
		passportsByID: make(map[string]*PassportShareRecord),
		transitPasses: make(map[string]TransitPassPublicView),
		webhookNonces: make(map[string]time.Time),
	}
	// Seed canonical Safe-Transit Pass for stage & police verification tests
	s.transitPasses["TP-SHETTY-ORD14-DEMO"] = TransitPassPublicView{
		VerifyToken:   "TP-SHETTY-ORD14-DEMO",
		ChallanSerial: "R55-0014-SHETTY",
		ShopName:      "Shetty Jewellers (Avenue Rd, Bengaluru)",
		ShopGSTIN:     "29AABCS1429B1Z5",
		HSNCode:       "7113",
		GrossMg:       40_000,
		FineMg:        36_640,
		FinenessPpt:   916,
		IssuedDate:    "2026-12-04",
		ReturnDueBy:   "2027-12-04",
		DualSigned:    true,
		VehiclePartB:  "OMITTED_PER_RULE_138F2_SECURITY_PROTOCOL",
	}
	return s
}

// WithPgRLS executes `fn` inside a PostgreSQL 16 transaction scoped to `app.current_person_id`.
func (s *LedgerStore) WithPgRLS(ctx context.Context, personID string, role string, fn func(pgx.Tx) error) error {
	if s.pgPool == nil {
		return nil
	}
	tx, err := s.pgPool.Begin(ctx)
	if err != nil {
		return err
	}
	defer func() { _ = tx.Rollback(ctx) }()

	if _, err := tx.Exec(ctx, "SELECT set_config('app.current_person_id', $1, true), set_config('app.current_role', $2, true)", personID, role); err != nil {
		return err
	}
	if err := fn(tx); err != nil {
		return err
	}
	return tx.Commit(ctx)
}

func (s *LedgerStore) RegisterShopOwner(shopID, ownerPersonID string) {
	s.mu.Lock()
	defer s.mu.Unlock()
	s.shopOwners[shopID] = ownerPersonID
}

func (s *LedgerStore) GrantOstagarDelegation(ostagarID, helperKarigarID string) {
	s.mu.Lock()
	defer s.mu.Unlock()
	if s.delegations[ostagarID] == nil {
		s.delegations[ostagarID] = make(map[string]bool)
	}
	s.delegations[ostagarID][helperKarigarID] = true
}

func (s *LedgerStore) RegisterDeviceKey(keyID, personID, pubKeyHex string, registeredAt time.Time) DeviceKey {
	s.mu.Lock()
	defer s.mu.Unlock()
	normPub := strings.ToLower(strings.TrimSpace(pubKeyHex))
	dk := DeviceKey{
		KeyID:             keyID,
		PersonID:          personID,
		PublicKeyHex:      normPub,
		RegisteredAt:      registeredAt,
		SettlementReadyAt: registeredAt.Add(72 * time.Hour),
	}
	s.deviceKeys[keyID] = dk
	s.deviceKeysByPersonPub[personPubKey{personID: personID, pubKeyHex: normPub}] = dk
	return dk
}

// RegisteredPublicKeys returns all registered hex public keys for personID.
func (s *LedgerStore) RegisteredPublicKeys(personID string) []string {
	s.mu.RLock()
	defer s.mu.RUnlock()
	var keys []string
	seen := make(map[string]struct{})
	for ppk := range s.deviceKeysByPersonPub {
		if ppk.personID == personID && ppk.pubKeyHex != "" {
			if _, ok := seen[ppk.pubKeyHex]; !ok {
				seen[ppk.pubKeyHex] = struct{}{}
				keys = append(keys, ppk.pubKeyHex)
			}
		}
	}
	return keys
}

// ResolvePairParticipants extracts (shopID, karigarID) from a canonical "shopId:karigarId" pairID
// or from an existing committed pair chain.
func (s *LedgerStore) ResolvePairParticipants(pairID string) (shopID, karigarID string, ok bool) {
	if parts := strings.SplitN(pairID, ":", 2); len(parts) == 2 && parts[0] != "" && parts[1] != "" {
		return parts[0], parts[1], true
	}
	s.mu.RLock()
	defer s.mu.RUnlock()
	if chain := s.eventsByPair[pairID]; len(chain) > 0 {
		return chain[0].ShopID, chain[0].KarigarID, true
	}
	return "", "", false
}

// CanAccessPair enforces strict Row-Level Security (RLS) semantics:
//   - Jeweller A can ONLY access pairs belonging to Jeweller A's shop.
//   - Karigar Rafiq can access ALL pairs across Shop A, Shop B, Shop C where `karigar_id == callerPersonID`.
//   - Delegated Ostagar can access authorized karkhana helper pairs.
func (s *LedgerStore) CanAccessPair(callerPersonID, shopID, karigarID string) bool {
	s.mu.RLock()
	defer s.mu.RUnlock()
	if callerPersonID == karigarID {
		return true
	}
	if owner, ok := s.shopOwners[shopID]; ok && owner == callerPersonID {
		return true
	}
	if helpers, ok := s.delegations[callerPersonID]; ok && helpers[karigarID] {
		return true
	}
	return false
}

func (s *LedgerStore) getPairMutex(pairID string) *sync.Mutex {
	s.pairLocksMu.Lock()
	defer s.pairLocksMu.Unlock()
	m, ok := s.pairLocks[pairID]
	if !ok {
		m = &sync.Mutex{}
		s.pairLocks[pairID] = m
	}
	return m
}

// SyncBatch processes offline/online signed events idempotently under a per-pair lock.
func (s *LedgerStore) SyncBatch(callerPersonID, idempotencyKey string, items []SyncItemInput, now time.Time) ([]CommittedEvent, error) {
	for _, item := range items {
		if !s.CanAccessPair(callerPersonID, item.ShopID, item.KarigarID) {
			return nil, ErrCrossShopForbidden
		}
	}

	if idempotencyKey != "" {
		cacheKey := idemCacheKey{callerPersonID: callerPersonID, key: idempotencyKey}
		s.mu.RLock()
		cached, ok := s.idemResponses[cacheKey]
		s.mu.RUnlock()
		if ok {
			for _, ev := range cached {
				if !s.CanAccessPair(callerPersonID, ev.ShopID, ev.KarigarID) {
					return nil, ErrCrossShopForbidden
				}
			}
			return append([]CommittedEvent(nil), cached...), nil
		}
	}

	results := make([]CommittedEvent, 0, len(items))
	for _, item := range items {
		jPubNorm := strings.ToLower(strings.TrimSpace(item.JewellerPubHex))
		kPubNorm := strings.ToLower(strings.TrimSpace(item.KarigarPubHex))

		s.mu.RLock()
		ownerID, hasOwner := s.shopOwners[item.ShopID]
		var jDK, kDK, signerDK DeviceKey
		var jOK, kOK, signerOK bool
		if hasOwner {
			jDK, jOK = s.deviceKeysByPersonPub[personPubKey{personID: ownerID, pubKeyHex: jPubNorm}]
		}
		kDK, kOK = s.deviceKeysByPersonPub[personPubKey{personID: item.KarigarID, pubKeyHex: kPubNorm}]
		if item.SignerKeyID != "" {
			signerDK, signerOK = s.deviceKeys[item.SignerKeyID]
		}
		s.mu.RUnlock()

		if !hasOwner || !jOK {
			return nil, fmt.Errorf("%w: jeweller public key is not registered for shop %s", ErrUnregisteredSignerKey, item.ShopID)
		}
		if !kOK {
			return nil, fmt.Errorf("%w: karigar public key is not registered for karigar %s", ErrUnregisteredSignerKey, item.KarigarID)
		}
		if item.SignerKeyID != "" {
			if !signerOK {
				return nil, fmt.Errorf("%w: signer_key_id %q is not registered", ErrUnregisteredSignerKey, item.SignerKeyID)
			}
			matchesJeweller := signerDK.PersonID == ownerID && signerDK.PublicKeyHex == jPubNorm
			matchesKarigar := signerDK.PersonID == item.KarigarID && signerDK.PublicKeyHex == kPubNorm
			if !matchesJeweller && !matchesKarigar {
				return nil, fmt.Errorf("%w: signer_key_id %q does not match event signer keys", ErrUnregisteredSignerKey, item.SignerKeyID)
			}
			if item.EventType == "SETTLEMENT" && now.Before(signerDK.SettlementReadyAt) {
				return nil, ErrDeviceCoolingOff
			}
		}

		// Enforce 72-hour settlement cooling-off by public key even when SignerKeyID is omitted
		if item.EventType == "SETTLEMENT" {
			if now.Before(jDK.SettlementReadyAt) || now.Before(kDK.SettlementReadyAt) {
				return nil, ErrDeviceCoolingOff
			}
		}

		// Verify cryptographic body hash and both Ed25519 signatures strictly
		bh, err := crypto.ComputeBodyHash(item.Body)
		if err != nil {
			return nil, fmt.Errorf("invalid canonical JSON body: %w", err)
		}
		rbBytes, err := hex.DecodeString(item.ReadbackHashHex)
		if err != nil || len(rbBytes) != 32 {
			return nil, errors.New("invalid 32-byte readback_sha256_hex")
		}
		var rbArr [32]byte
		copy(rbArr[:], rbBytes)

		preimage := crypto.BuildSigningPreimage(item.PairID, bh, rbArr)
		jPub, _ := hex.DecodeString(item.JewellerPubHex)
		jSig, _ := hex.DecodeString(item.JewellerSigHex)
		kPub, _ := hex.DecodeString(item.KarigarPubHex)
		kSig, _ := hex.DecodeString(item.KarigarSigHex)

		if !crypto.VerifyEd25519Strict(jPub, preimage, jSig) {
			return nil, errors.New("bad_signature: jeweller signature failed TOLA-ED25519-STRICT")
		}
		if !crypto.VerifyEd25519Strict(kPub, preimage, kSig) {
			return nil, errors.New("bad_signature: karigar signature failed TOLA-ED25519-STRICT")
		}

		// Acquire per-pair lock so concurrent syncs assign gap-free monotonic seq 1..N
		pLock := s.getPairMutex(item.PairID)
		pLock.Lock()

		s.mu.Lock()
		if existing, dup := s.eventsByID[item.EventID]; dup {
			if existing.PairID != item.PairID || existing.ShopID != item.ShopID || existing.KarigarID != item.KarigarID {
				s.mu.Unlock()
				pLock.Unlock()
				return nil, errors.New("event_id_conflict: event_id already committed for a different pair")
			}
			s.mu.Unlock()
			pLock.Unlock()
			results = append(results, existing)
			continue
		}

		chain := s.eventsByPair[item.PairID]
		seq := uint64(len(chain) + 1)
		var prevArr [32]byte
		prevHex := crypto.GenesisHashHex
		if len(chain) > 0 {
			prevHex = chain[len(chain)-1].EventHashHex
			pb, _ := hex.DecodeString(prevHex)
			copy(prevArr[:], pb)
		}

		// Detect POSSIBLE_DOUBLE_COUNT (+/- 10 mg same event_type within 5 minutes)
		var warnings []string
		occ := item.OccurredAt
		if occ.IsZero() {
			occ = now
		}
		for i := len(chain) - 1; i >= 0; i-- {
			prior := chain[i]
			diffTime := occ.Sub(prior.OccurredAt)
			if diffTime < 0 {
				diffTime = -diffTime
			}
			if diffTime > 5*time.Minute {
				break
			}
			diffMg := item.WeightMg - prior.WeightMg
			if diffMg < 0 {
				diffMg = -diffMg
			}
			if prior.EventType == item.EventType && diffMg <= 10 {
				warnings = append(warnings, "POSSIBLE_DOUBLE_COUNT")
				break
			}
		}

		eh := crypto.ComputeChainHash(prevArr, seq, bh)
		_, witnessSig, _ := crypto.SignFromSeed(s.witnessSeed, eh[:])

		committed := CommittedEvent{
			EventID:       item.EventID,
			PairID:        item.PairID,
			ShopID:        item.ShopID,
			KarigarID:     item.KarigarID,
			Seq:           seq,
			EventType:     item.EventType,
			WeightMg:      item.WeightMg,
			FinenessPpt:   item.FinenessPpt,
			Body:          item.Body,
			BodyHashHex:   hex.EncodeToString(bh[:]),
			PrevHashHex:   prevHex,
			EventHashHex:  hex.EncodeToString(eh[:]),
			WitnessSigHex: hex.EncodeToString(witnessSig),
			Warnings:      warnings,
			OccurredAt:    occ,
		}

		s.eventsByPair[item.PairID] = append(s.eventsByPair[item.PairID], committed)
		s.eventsByID[item.EventID] = committed
		s.outbox = append(s.outbox, OutboxJob{
			ID:        int64(len(s.outbox) + 1),
			Topic:     "ws_broadcast",
			Payload:   committed.EventID,
			Status:    "pending",
			CreatedAt: now,
		})
		s.mu.Unlock()
		pLock.Unlock()

		results = append(results, committed)
	}

	if idempotencyKey != "" && len(items) > 0 {
		cacheKey := idemCacheKey{callerPersonID: callerPersonID, key: idempotencyKey}
		s.mu.Lock()
		s.idemResponses[cacheKey] = append([]CommittedEvent(nil), results...)
		s.mu.Unlock()
	}
	return results, nil
}

// QueryVisibleEvents returns ONLY events authorized under Cross-Shop RLS for `callerPersonID`.
func (s *LedgerStore) QueryVisibleEvents(callerPersonID string, filterShopID string, filterKarigarID string) []CommittedEvent {
	s.mu.RLock()
	defer s.mu.RUnlock()

	var out []CommittedEvent
	for _, chain := range s.eventsByPair {
		if len(chain) == 0 {
			continue
		}
		sample := chain[0]
		if filterShopID != "" && sample.ShopID != filterShopID {
			continue
		}
		if filterKarigarID != "" && sample.KarigarID != filterKarigarID {
			continue
		}
		// Enforce RLS check per pair
		allowed := callerPersonID == sample.KarigarID ||
			s.shopOwners[sample.ShopID] == callerPersonID ||
			(s.delegations[callerPersonID] != nil && s.delegations[callerPersonID][sample.KarigarID])
		if allowed {
			out = append(out, chain...)
		}
	}
	return out
}

// AttemptMutateOrDeleteEvent always fails with ErrImmutableLedgerViolation (mirroring Postgres trigger).
func (s *LedgerStore) AttemptMutateOrDeleteEvent(_ string) error {
	return ErrImmutableLedgerViolation
}

// CreatePassportShare creates a 128-bit high-entropy revocable Work Passport link (`0` credit score).
func (s *LedgerStore) CreatePassportShare(karigarID, recipient string, tierAMg, tierBMg int64, shops, upiTxns, ttlDays int) (*PassportShareRecord, error) {
	var rawTok [16]byte // 128-bit entropy
	if _, err := rand.Read(rawTok[:]); err != nil {
		return nil, err
	}
	var rawID [8]byte
	_, _ = rand.Read(rawID[:])

	if ttlDays <= 0 {
		ttlDays = 7
	}
	rec := &PassportShareRecord{
		ID:                 "PSH-" + hex.EncodeToString(rawID[:]),
		Token:              hex.EncodeToString(rawTok[:]),
		KarigarID:          karigarID,
		RecipientLabel:     recipient,
		TierAFineMg:        tierAMg,
		TierBFineMg:        tierBMg,
		DistinctGstinShops: shops,
		OnTimeBps:          9650,
		VishwakarmaUpiTxns: upiTxns,
		ExpiresAt:          time.Now().UTC().Add(time.Duration(ttlDays) * 24 * time.Hour),
		Revoked:            false,
		ViewsRemaining:     25,
	}
	s.mu.Lock()
	s.passports[rec.Token] = rec
	s.passportsByID[rec.ID] = rec
	s.mu.Unlock()
	return rec, nil
}

func (s *LedgerStore) ViewPassportShare(token string, now time.Time) (*PassportShareRecord, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	rec, ok := s.passports[token]
	if !ok {
		return nil, ErrNotFound
	}
	if rec.Revoked || now.After(rec.ExpiresAt) || rec.ViewsRemaining <= 0 {
		return nil, ErrPassportRevokedOrExpired
	}
	rec.ViewsRemaining--
	rec.AuditAccessTimestamps = append(rec.AuditAccessTimestamps, now.UTC().Format(time.RFC3339))
	cp := *rec
	return &cp, nil
}

func (s *LedgerStore) RevokePassportShare(callerPersonID, shareID string) error {
	s.mu.Lock()
	defer s.mu.Unlock()
	rec, ok := s.passportsByID[shareID]
	if !ok {
		return ErrNotFound
	}
	if rec.KarigarID != callerPersonID {
		return ErrCrossShopForbidden
	}
	rec.Revoked = true
	return nil
}

func (s *LedgerStore) VerifyTransitPass(token string) (TransitPassPublicView, error) {
	s.mu.RLock()
	defer s.mu.RUnlock()
	tp, ok := s.transitPasses[token]
	if !ok {
		return TransitPassPublicView{}, ErrNotFound
	}
	return tp, nil
}

func (s *LedgerStore) CheckAndRecordWebhookNonce(nonce string, now time.Time) bool {
	s.mu.Lock()
	defer s.mu.Unlock()
	if _, seen := s.webhookNonces[nonce]; seen {
		return false
	}
	s.webhookNonces[nonce] = now
	return true
}

func (s *LedgerStore) DrainOutboxBatch(maxItems int) []OutboxJob {
	s.mu.Lock()
	defer s.mu.Unlock()
	var processed []OutboxJob
	for i := range s.outbox {
		if s.outbox[i].Status == "pending" {
			s.outbox[i].Status = "done"
			processed = append(processed, s.outbox[i])
			if len(processed) >= maxItems {
				break
			}
		}
	}
	return processed
}
