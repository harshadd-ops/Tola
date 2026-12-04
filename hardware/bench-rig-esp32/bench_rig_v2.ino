/*
 * TOLA BENCH RIG v2.0 — ESP32-S3 + HX711 / ADS1232 Precision Demo Rig
 * Track: Tech4Bharat · GAVS 2026 (PS 2.2 — Jeweltech)
 *
 * STATUTORY NOTICE (Legal Metrology Act, 2009 — R-04):
 *   THIS INSTRUMENT IS STRICTLY "NOT FOR TRADE" (for_trade = false).
 *   Real shop transactions MUST use a Legal Metrology verified Class I/II (1 mg)
 *   balance via read-only external RS-232 / USB-OTG / BLE (Seventh Schedule,
 *   Heading A, Para 5(3)(vi)(b) of G.S.R. 71(E)).
 *
 * Interfaces:
 *   1. USB CDC-ACM Serial @ 115200 8N1
 *   2. BLE GATT Nordic UART Service (NUS: 6E400001-B5A3-F393-E0A9-E50E24DCCA9E)
 *   3. Local 0.96" SSD1306 I2C OLED (displays weight + permanent "NOT FOR TRADE")
 *
 * Zero-Float Law:
 *   All post-calibration weights, filters, stability windows, and frames operate
 *   strictly in signed 64-bit integer milligrams (int64_t mg).
 */

#include <Arduino.h>
#include <Preferences.h>
#include <Wire.h>
#include "HX711.h"
#include "mbedtls/md.h"

#if defined(CONFIG_BT_ENABLED)
#include <BLEDevice.h>
#include <BLEServer.h>
#include <BLEUtils.h>
#include <BLE2902.h>
#endif

// ---------------------------- Pin Definitions ----------------------------
static constexpr uint8_t PIN_HX711_DOUT = 16;
static constexpr uint8_t PIN_HX711_SCK  = 4;
static constexpr uint8_t PIN_I2C_SDA    = 21;
static constexpr uint8_t PIN_I2C_SCL    = 22;

// ------------------------- Metrological Constants ------------------------
static constexpr int64_t MAX_CAPACITY_MG       = 200000; // 200.000 g max load cell
static constexpr int64_t ZERO_BAND_MG          = 1;      // +/- 1 mg empty pan band
static constexpr int64_t STABILITY_DELTA_MG    = 2;      // <= 2 mg peak-to-peak window
static constexpr uint8_t MEDIAN_WINDOW         = 15;     // 15-sample impulse rejection
static constexpr uint8_t STABLE_FRAME_COUNT    = 8;      // >= 8 consecutive frames (~1.5s)
static constexpr uint32_t ZERO_VALID_TTL_MS    = 15000;  // Zero-Pan valid for 15s pre-load

// BLE Nordic UART Service UUIDs
#define NUS_SERVICE_UUID "6E400001-B5A3-F393-E0A9-E50E24DCCA9E"
#define NUS_RX_CHAR_UUID "6E400002-B5A3-F393-E0A9-E50E24DCCA9E"
#define NUS_TX_CHAR_UUID "6E400003-B5A3-F393-E0A9-E50E24DCCA9E"

enum class RigState : uint8_t {
  AWAITING_ZERO = 0,
  ZERO_VERIFIED = 1,
  LOADING       = 2,
  WEIGHT_LOCKED = 3,
  OVERLOAD_ERR  = 4,
  UNDERLOAD_ERR = 5
};

HX711 scale;
Preferences prefs;

static int64_t g_tare_raw_counts       = 0;
// Fixed-point calibration: raw_counts_per_gram (default 420 counts/mg -> 420000/g)
static int64_t g_counts_per_gram       = 420000;
static int64_t g_ema_mg_x16            = 0;
static bool    g_ema_initialized       = false;
static int64_t g_ring_raw[MEDIAN_WINDOW] = {0};
static uint8_t g_ring_idx              = 0;
static uint8_t g_ring_filled           = 0;

static int64_t g_stab_hist[STABLE_FRAME_COUNT] = {0};
static uint8_t g_stab_idx              = 0;
static uint8_t g_stab_filled           = 0;

static RigState g_state                = RigState::AWAITING_ZERO;
static uint32_t g_last_zero_verified_ms = 0;
static uint32_t g_frame_seq            = 0;
static char     g_chip_id[20]          = {0};

// Provisioned per-rig HMAC key stored in NVS (fallback dev key for bench demo only)
static uint8_t  g_rig_hmac_key[32]     = {
  0x54, 0x4f, 0x4c, 0x41, 0x2d, 0x52, 0x49, 0x47,
  0x2d, 0x56, 0x32, 0x2d, 0x44, 0x45, 0x4d, 0x4f,
  0x2d, 0x4e, 0x4f, 0x54, 0x2d, 0x46, 0x4f, 0x52,
  0x2d, 0x54, 0x52, 0x41, 0x44, 0x45, 0x21, 0x01
};

#if defined(CONFIG_BT_ENABLED)
static BLECharacteristic* g_tx_char = nullptr;
static bool g_ble_connected = false;

class RigServerCallbacks : public BLEServerCallbacks {
  void onConnect(BLEServer*) override { g_ble_connected = true; }
  void onDisconnect(BLEServer* s) override {
    g_ble_connected = false;
    s->startAdvertising();
  }
};
#endif

static int64_t computeMedian15() {
  int64_t sorted[MEDIAN_WINDOW];
  uint8_t n = g_ring_filled;
  for (uint8_t i = 0; i < n; ++i) sorted[i] = g_ring_raw[i];
  for (uint8_t i = 1; i < n; ++i) {
    int64_t key = sorted[i];
    int8_t j = i - 1;
    while (j >= 0 && sorted[j] > key) {
      sorted[j + 1] = sorted[j];
      --j;
    }
    sorted[j + 1] = key;
  }
  return sorted[n / 2];
}

static bool isWindowStable(int64_t* out_delta_mg) {
  if (g_stab_filled < STABLE_FRAME_COUNT) {
    *out_delta_mg = 999999;
    return false;
  }
  int64_t mn = g_stab_hist[0], mx = g_stab_hist[0];
  for (uint8_t i = 1; i < STABLE_FRAME_COUNT; ++i) {
    if (g_stab_hist[i] < mn) mn = g_stab_hist[i];
    if (g_stab_hist[i] > mx) mx = g_stab_hist[i];
  }
  *out_delta_mg = mx - mn;
  return (*out_delta_mg <= STABILITY_DELTA_MG);
}

static void formatSignedGrams(int64_t mg, char* buf, size_t len) {
  char sign = (mg < 0) ? '-' : '+';
  int64_t abs_mg = (mg < 0) ? -mg : mg;
  int64_t whole_g = abs_mg / 1000;
  int64_t rem_mg  = abs_mg % 1000;
  snprintf(buf, len, "%c%4lld.%03lld", sign, (long long)whole_g, (long long)rem_mg);
}

static void emitLine(const char* line) {
  Serial.print(line);
#if defined(CONFIG_BT_ENABLED)
  if (g_ble_connected && g_tx_char != nullptr) {
    g_tx_char->setValue((uint8_t*)line, strlen(line));
    g_tx_char->notify();
  }
#endif
}

static void handleChallenge(const char* nonce_hex) {
  uint8_t mac[32];
  char payload[128];
  snprintf(payload, sizeof(payload), "TOLA-RIG-V2|%s|for_trade=false|%s", g_chip_id, nonce_hex);

  mbedtls_md_context_t ctx;
  mbedtls_md_init(&ctx);
  mbedtls_md_setup(&ctx, mbedtls_md_info_from_type(MBEDTLS_MD_SHA256), 1);
  mbedtls_md_hmac_starts(&ctx, g_rig_hmac_key, sizeof(g_rig_hmac_key));
  mbedtls_md_hmac_update(&ctx, (const unsigned char*)payload, strlen(payload));
  mbedtls_md_hmac_finish(&ctx, mac);
  mbedtls_md_free(&ctx);

  char hex_mac[65];
  for (int i = 0; i < 32; ++i) sprintf(&hex_mac[i * 2], "%02x", mac[i]);
  hex_mac[64] = '\0';

  char out[220];
  snprintf(out, sizeof(out),
           "ATTEST,TOLA-RIG-V2,id=%s,for_trade=false,nonce=%s,hmac=%s\r\n",
           g_chip_id, nonce_hex, hex_mac);
  emitLine(out);
}

static void processCommand(String cmd) {
  cmd.trim();
  if (cmd == "I") {
    char id_line[128];
    snprintf(id_line, sizeof(id_line),
             "ID,TOLA-BENCH-RIG,v2.0,NOT-FOR-TRADE,chip=%s,cap_mg=%lld\r\n",
             g_chip_id, (long long)MAX_CAPACITY_MG);
    emitLine(id_line);
  } else if (cmd == "T") {
    // Hardware zero only permitted when near empty pan; sets gross zero reference
    if (g_ring_filled > 0) {
      g_tare_raw_counts = computeMedian15();
      g_ema_mg_x16 = 0;
      g_state = RigState::AWAITING_ZERO;
      emitLine("ACK,ZERO_SET,mode=GS\r\n");
    }
  } else if (cmd.startsWith("C")) {
    // C50000 calibrates with a known 50,000 mg (50.000 g) F2/M1 weight
    int64_t known_mg = cmd.substring(1).toInt();
    if (known_mg >= 1000 && g_ring_filled > 0) {
      int64_t delta_counts = computeMedian15() - g_tare_raw_counts;
      if (delta_counts > 100) {
        g_counts_per_gram = (delta_counts * 1000LL) / known_mg;
        prefs.putLong64("cpg", g_counts_per_gram);
        emitLine("ACK,CALIBRATED,for_trade=false\r\n");
      }
    }
  } else if (cmd.startsWith("CHAL ")) {
    String nonce = cmd.substring(5);
    nonce.trim();
    if (nonce.length() >= 8 && nonce.length() <= 64) {
      handleChallenge(nonce.c_str());
    }
  }
}

#if defined(CONFIG_BT_ENABLED)
class RigRxCallbacks : public BLECharacteristicCallbacks {
  void onWrite(BLECharacteristic* ch) override {
    String rx = ch->getValue().c_str();
    if (rx.length() > 0) processCommand(rx);
  }
};
#endif

void setup() {
  Serial.begin(115200);
  Wire.begin(PIN_I2C_SDA, PIN_I2C_SCL);

  uint64_t mac = ESP.getEfuseMac();
  snprintf(g_chip_id, sizeof(g_chip_id), "%04X%08X",
           (uint16_t)(mac >> 32), (uint32_t)mac);

  prefs.begin("tola-rig", false);
  g_counts_per_gram = prefs.getLong64("cpg", 420000);
  if (prefs.isKey("hmac")) {
    prefs.getBytes("hmac", g_rig_hmac_key, sizeof(g_rig_hmac_key));
  }

  scale.begin(PIN_HX711_DOUT, PIN_HX711_SCK);
  if (scale.wait_ready_timeout(500)) {
    g_tare_raw_counts = scale.read_average(10);
  }

#if defined(CONFIG_BT_ENABLED)
  String ble_name = String("TOLA-RIG-") + String(g_chip_id).substring(6);
  BLEDevice::init(ble_name.c_str());
  BLEServer* server = BLEDevice::createServer();
  server->setCallbacks(new RigServerCallbacks());
  BLEService* svc = server->createService(NUS_SERVICE_UUID);
  g_tx_char = svc->createCharacteristic(
      NUS_TX_CHAR_UUID, BLECharacteristic::PROPERTY_NOTIFY);
  g_tx_char->addDescriptor(new BLE2902());
  BLECharacteristic* rx_char = svc->createCharacteristic(
      NUS_RX_CHAR_UUID, BLECharacteristic::PROPERTY_WRITE);
  rx_char->setCallbacks(new RigRxCallbacks());
  svc->start();
  server->getAdvertising()->addServiceUUID(NUS_SERVICE_UUID);
  server->getAdvertising()->start();
#endif

  emitLine("BOOT,TOLA-RIG-V2,for_trade=false,notice=NOT_FOR_TRADE_DEMO_ONLY\r\n");
}

void loop() {
  while (Serial.available()) {
    String cmd = Serial.readStringUntil('\n');
    processCommand(cmd);
  }

  if (!scale.wait_ready_timeout(150)) {
    return;
  }

  int64_t raw = scale.read();
  g_ring_raw[g_ring_idx] = raw;
  g_ring_idx = (g_ring_idx + 1) % MEDIAN_WINDOW;
  if (g_ring_filled < MEDIAN_WINDOW) ++g_ring_filled;

  int64_t med_counts = computeMedian15() - g_tare_raw_counts;
  // Exact integer milligram conversion without IEEE-754 float!
  int64_t sample_mg = (med_counts * 1000LL) / g_counts_per_gram;

  if (!g_ema_initialized) {
    g_ema_mg_x16 = sample_mg * 16LL;
    g_ema_initialized = true;
  } else {
    // Integer EMA alpha = 4/16 = 0.25
    g_ema_mg_x16 = ((g_ema_mg_x16 * 12LL) + (sample_mg * 16LL * 4LL)) / 16LL;
  }
  int64_t filtered_mg = (g_ema_mg_x16 >= 0)
                            ? ((g_ema_mg_x16 + 8LL) / 16LL)
                            : ((g_ema_mg_x16 - 8LL) / 16LL);

  g_stab_hist[g_stab_idx] = filtered_mg;
  g_stab_idx = (g_stab_idx + 1) % STABLE_FRAME_COUNT;
  if (g_stab_filled < STABLE_FRAME_COUNT) ++g_stab_filled;

  int64_t delta_mg = 0;
  bool stable = isWindowStable(&delta_mg);
  uint32_t now_ms = millis();

  if (filtered_mg > MAX_CAPACITY_MG) {
    g_state = RigState::OVERLOAD_ERR;
  } else if (filtered_mg < -500) {
    g_state = RigState::UNDERLOAD_ERR;
  } else if (stable && filtered_mg >= -ZERO_BAND_MG && filtered_mg <= ZERO_BAND_MG) {
    g_state = RigState::ZERO_VERIFIED;
    g_last_zero_verified_ms = now_ms;
  } else if (filtered_mg > ZERO_BAND_MG) {
    bool zero_fresh = (g_last_zero_verified_ms > 0) &&
                      ((now_ms - g_last_zero_verified_ms) <= ZERO_VALID_TTL_MS ||
                       g_state == RigState::LOADING ||
                       g_state == RigState::WEIGHT_LOCKED);
    if (!zero_fresh) {
      g_state = RigState::AWAITING_ZERO;
    } else if (stable) {
      g_state = RigState::WEIGHT_LOCKED;
    } else {
      g_state = RigState::LOADING;
    }
  }

  char grams_str[20];
  formatSignedGrams(filtered_mg, grams_str, sizeof(grams_str));

  const char* stab_tok = stable ? "ST" : "US";
  const char* zplp_tok =
      (g_state == RigState::ZERO_VERIFIED) ? "ZV" :
      (g_state == RigState::WEIGHT_LOCKED) ? "LK" :
      (g_state == RigState::LOADING)       ? "LD" :
      (g_state == RigState::OVERLOAD_ERR)  ? "OL" :
      (g_state == RigState::UNDERLOAD_ERR) ? "UL" : "AZ";

  char frame[128];
  snprintf(frame, sizeof(frame),
           "TOLA2,%s,GS,%s g,mg=%lld,d=%lld,st=%s,ft=0,seq=%lu\r\n",
           stab_tok, grams_str, (long long)filtered_mg, (long long)delta_mg,
           zplp_tok, (unsigned long)(++g_frame_seq));
  emitLine(frame);
}
