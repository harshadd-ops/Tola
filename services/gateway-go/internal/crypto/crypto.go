package crypto

import (
	"bytes"
	"crypto/ed25519"
	"crypto/hmac"
	"crypto/sha256"
	"encoding/base64"
	"encoding/binary"
	"encoding/hex"
	"encoding/json"
	"errors"
	"sort"
	"strings"
	"time"

	"golang.org/x/text/unicode/norm"
)

var GenesisHashHex = "0000000000000000000000000000000000000000000000000000000000000000"

// Known canonical encodings of low-order torsion points on Edwards25519
// rejected under TOLA-ED25519-STRICT ([S451, S456]).
var smallOrderPointsHex = map[string]struct{}{
	"0100000000000000000000000000000000000000000000000000000000000000": {},
	"ecffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff7f": {},
	"0000000000000000000000000000000000000000000000000000000000000000": {},
	"0000000000000000000000000000000000000000000000000000000000000080": {},
	"26e8958fc2b227b045c3f489f2ef98f0d5dfac05d3c63339b13802886d53fc05": {},
	"26e8958fc2b227b045c3f489f2ef98f0d5dfac05d3c63339b13802886d53fc85": {},
	"c7176a703d4dd84fba3c0b760d10670f2a2053fa2c39ccc64ec7fd7792ac037a": {},
	"c7176a703d4dd84fba3c0b760d10670f2a2053fa2c39ccc64ec7fd7792ac03fa": {},
}

func isSmallOrderPoint(b []byte) bool {
	if len(b) != 32 {
		return true
	}
	_, bad := smallOrderPointsHex[hex.EncodeToString(b)]
	return bad
}

// NormalizeNFC recursively normalizes all strings and map keys to Unicode NFC.
func NormalizeNFC(v any) any {
	switch val := v.(type) {
	case string:
		return norm.NFC.String(val)
	case []any:
		out := make([]any, len(val))
		for i, item := range val {
			out[i] = NormalizeNFC(item)
		}
		return out
	case map[string]any:
		out := make(map[string]any, len(val))
		for k, item := range val {
			out[norm.NFC.String(k)] = NormalizeNFC(item)
		}
		return out
	default:
		return val
	}
}

// CanonicalizeJCSNFC serializes a JSON value with Unicode NFC + RFC 8785 sorted keys & unescaped UTF-8.
func CanonicalizeJCSNFC(rawJSON []byte) ([]byte, error) {
	dec := json.NewDecoder(bytes.NewReader(rawJSON))
	dec.UseNumber()
	var parsed any
	if err := dec.Decode(&parsed); err != nil {
		return nil, err
	}
	nfcVal := NormalizeNFC(parsed)
	var buf bytes.Buffer
	if err := writeCanonical(&buf, nfcVal); err != nil {
		return nil, err
	}
	return buf.Bytes(), nil
}

func writeCanonical(buf *bytes.Buffer, v any) error {
	switch val := v.(type) {
	case nil:
		buf.WriteString("null")
	case bool:
		if val {
			buf.WriteString("true")
		} else {
			buf.WriteString("false")
		}
	case json.Number:
		if bytes.ContainsAny([]byte(val.String()), ".eE") {
			return errors.New("floating-point numbers forbidden in canonical ledger JSON")
		}
		buf.WriteString(val.String())
	case string:
		var sBuf bytes.Buffer
		enc := json.NewEncoder(&sBuf)
		enc.SetEscapeHTML(false)
		if err := enc.Encode(val); err != nil {
			return err
		}
		b := sBuf.Bytes()
		buf.Write(b[:len(b)-1]) // strip trailing newline added by Encoder.Encode
	case []any:
		buf.WriteByte('[')
		for i, elem := range val {
			if i > 0 {
				buf.WriteByte(',')
			}
			if err := writeCanonical(buf, elem); err != nil {
				return err
			}
		}
		buf.WriteByte(']')
	case map[string]any:
		keys := make([]string, 0, len(val))
		for k := range val {
			keys = append(keys, k)
		}
		sort.Strings(keys)
		buf.WriteByte('{')
		for i, k := range keys {
			if i > 0 {
				buf.WriteByte(',')
			}
			if err := writeCanonical(buf, k); err != nil {
				return err
			}
			buf.WriteByte(':')
			if err := writeCanonical(buf, val[k]); err != nil {
				return err
			}
		}
		buf.WriteByte('}')
	default:
		return errors.New("unsupported JSON type in canonicalizer")
	}
	return nil
}

func ComputeBodyHash(rawJSON []byte) ([32]byte, error) {
	cBytes, err := CanonicalizeJCSNFC(rawJSON)
	if err != nil {
		return [32]byte{}, err
	}
	return sha256.Sum256(cBytes), nil
}

func BuildSigningPreimage(pairID string, bodyHash [32]byte, readbackHash [32]byte) []byte {
	buf := make([]byte, 0, 14+len(pairID)+1+64)
	buf = append(buf, []byte("TOLA-EVENT-V1\x00")...)
	buf = append(buf, []byte(pairID)...)
	buf = append(buf, 0x00)
	buf = append(buf, bodyHash[:]...)
	buf = append(buf, readbackHash[:]...)
	return buf
}

func ComputeChainHash(prevHash [32]byte, seq uint64, bodyHash [32]byte) [32]byte {
	var seqBE [8]byte
	binary.BigEndian.PutUint64(seqBE[:], seq)
	buf := make([]byte, 0, 14+32+8+32)
	buf = append(buf, []byte("tola:v1:chain:")...)
	buf = append(buf, prevHash[:]...)
	buf = append(buf, seqBE[:]...)
	buf = append(buf, bodyHash[:]...)
	return sha256.Sum256(buf)
}

// VerifyEd25519Strict enforces TOLA-ED25519-STRICT (rejecting small-order A or R points).
func VerifyEd25519Strict(pubKey, message, sig []byte) bool {
	if len(pubKey) != ed25519.PublicKeySize || len(sig) != ed25519.SignatureSize {
		return false
	}
	if isSmallOrderPoint(pubKey) || isSmallOrderPoint(sig[:32]) {
		return false
	}
	return ed25519.Verify(pubKey, message, sig)
}

func SignFromSeed(seed32 []byte, message []byte) (pub []byte, sig []byte, err error) {
	if len(seed32) != ed25519.SeedSize {
		return nil, nil, errors.New("invalid 32-byte Ed25519 seed")
	}
	priv := ed25519.NewKeyFromSeed(seed32)
	pubKey := priv.Public().(ed25519.PublicKey)
	return pubKey, ed25519.Sign(priv, message), nil
}

func VerifyHMACSHA256Hex(secret []byte, body []byte, expectedHex string) bool {
	mac := hmac.New(sha256.New, secret)
	mac.Write(body)
	expected, err := hex.DecodeString(expectedHex)
	if err != nil {
		return false
	}
	return hmac.Equal(mac.Sum(nil), expected)
}

func PseudonymizePhoneHMAC(pepper []byte, phone string) string {
	mac := hmac.New(sha256.New, pepper)
	mac.Write([]byte(phone))
	return hex.EncodeToString(mac.Sum(nil))[:16]
}

type sessionTokenClaims struct {
	Sub string `json:"sub"`
	Iat int64  `json:"iat"`
	Exp int64  `json:"exp"`
}

// IssueSessionToken mints an HMAC-SHA256 signed bearer token bound to personID.
func IssueSessionToken(secret []byte, personID string, ttl time.Duration) (string, error) {
	if len(secret) == 0 {
		return "", errors.New("empty auth secret")
	}
	if personID == "" {
		return "", errors.New("empty person_id")
	}
	if ttl <= 0 {
		ttl = 24 * time.Hour
	}
	now := time.Now().UTC()
	claims := sessionTokenClaims{
		Sub: personID,
		Iat: now.Unix(),
		Exp: now.Add(ttl).Unix(),
	}
	rawClaims, err := json.Marshal(claims)
	if err != nil {
		return "", err
	}
	payloadB64 := base64.RawURLEncoding.EncodeToString(rawClaims)
	mac := hmac.New(sha256.New, secret)
	mac.Write([]byte(payloadB64))
	sigB64 := base64.RawURLEncoding.EncodeToString(mac.Sum(nil))
	return payloadB64 + "." + sigB64, nil
}

// VerifySessionToken verifies the HMAC-SHA256 signature and expiration of a session token.
func VerifySessionToken(secret []byte, token string, now time.Time) (string, error) {
	if len(secret) == 0 {
		return "", errors.New("empty auth secret")
	}
	parts := strings.Split(token, ".")
	if len(parts) != 2 || parts[0] == "" || parts[1] == "" {
		return "", errors.New("malformed session token")
	}
	sigBytes, err := base64.RawURLEncoding.DecodeString(parts[1])
	if err != nil {
		return "", errors.New("invalid session token signature encoding")
	}
	mac := hmac.New(sha256.New, secret)
	mac.Write([]byte(parts[0]))
	if !hmac.Equal(mac.Sum(nil), sigBytes) {
		return "", errors.New("invalid session token signature")
	}
	rawClaims, err := base64.RawURLEncoding.DecodeString(parts[0])
	if err != nil {
		return "", errors.New("invalid session token payload encoding")
	}
	var claims sessionTokenClaims
	if err := json.Unmarshal(rawClaims, &claims); err != nil {
		return "", errors.New("invalid session token claims")
	}
	if claims.Sub == "" {
		return "", errors.New("missing subject in session token")
	}
	if now.UTC().Unix() >= claims.Exp {
		return "", errors.New("session token expired")
	}
	return claims.Sub, nil
}
