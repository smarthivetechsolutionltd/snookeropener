#ifndef SIM800L_FAILOVER_H
#define SIM800L_FAILOVER_H

#include <Arduino.h>
#include <EEPROM.h>

// =========================================================================
// SMARTHIVE POOL — SIM800L CELLULAR FAILOVER DRIVER (ESP8266 NodeMCU)
// =========================================================================
// Zero-RAM AT-Command Mode: SIM800L handles the entire TCP/HTTP stack internally!
// Because D1..D8 on NodeMCU are used by RC522, Servo & R/G LEDs, SIM800L uses
// Hardware UART0 (RX/TX @ 9600 baud) when enabled. Disconnect SIM800L TX/RX
// while flashing over USB, then reconnect for standalone operation.
//
// Wiring (NodeMCU ESP8266):
//   SIM800L TXD -> NodeMCU RX (GPIO 3)
//   SIM800L RXD -> NodeMCU TX (GPIO 1)
//   SIM800L GND -> Common GND
//   SIM800L VCC -> 4.0V Buck Converter / 3.7V LiPo (2A burst + 1000uF cap) [NEVER 5V on Red module!]
// =========================================================================
#define SIM800_BAUD        9600

// EEPROM Storage Block (520..697 — cleanly inside free 520..709 gap)
#define ADDR_SIM_FLAG      520
#define SIM_FLAG_VAL       0x5C
#define ADDR_SIM_ENABLED   521
#define ADDR_SIM_APN       522  // 48 bytes
#define ADDR_SIM_RELAY     570  // 128 bytes

bool simEnabled = false;
char simApn[48] = "web.gprs.mtnnigeria.net"; // Default MTN Nigeria (editable in Web UI)
char simRelayUrl[128] = "";                 // HTTP->HTTPS Cloudflare Worker relay URL
bool simModemReady = false;
bool simGprsUp = false;
int  simSignalCsq = 99;                     // 0..31 (99 = unknown/no signal)
String activeCloudTransport = "WIFI";       // "WIFI", "SIM800L", or "OFFLINE"
int  wifiCloudFailures = 0;
unsigned long lastSimSyncAttempt = 0;

void loadSimConfig() {
  if (EEPROM.read(ADDR_SIM_FLAG) == SIM_FLAG_VAL) {
    simEnabled = (EEPROM.read(ADDR_SIM_ENABLED) == 1);
    for (int i = 0; i < 47; i++) simApn[i] = EEPROM.read(ADDR_SIM_APN + i);
    simApn[47] = '\0';
    for (int i = 0; i < 127; i++) simRelayUrl[i] = EEPROM.read(ADDR_SIM_RELAY + i);
    simRelayUrl[127] = '\0';
    if (strlen(simApn) == 0) strcpy(simApn, "web.gprs.mtnnigeria.net");
  } else {
    simEnabled = false;
    strcpy(simApn, "web.gprs.mtnnigeria.net");
    simRelayUrl[0] = '\0';
  }
}

void saveSimConfig() {
  EEPROM.write(ADDR_SIM_FLAG, SIM_FLAG_VAL);
  EEPROM.write(ADDR_SIM_ENABLED, simEnabled ? 1 : 0);
  for (int i = 0; i < 48; i++) {
    char c = (i < (int)strlen(simApn)) ? simApn[i] : '\0';
    EEPROM.write(ADDR_SIM_APN + i, c);
  }
  for (int i = 0; i < 128; i++) {
    char c = (i < (int)strlen(simRelayUrl)) ? simRelayUrl[i] : '\0';
    EEPROM.write(ADDR_SIM_RELAY + i, c);
  }
  EEPROM.commit();
}

void initSim800Serial() {
  if (simEnabled) {
    Serial.begin(SIM800_BAUD);
  }
}

String sim800SendAT(const String& cmd, const char* expect, unsigned long timeoutMs) {
  while (Serial.available()) Serial.read();
  if (cmd.length() > 0) {
    Serial.println(cmd);
  }
  String resp;
  resp.reserve(256);
  unsigned long t0 = millis();
  while (millis() - t0 < timeoutMs) {
    while (Serial.available()) {
      char c = (char)Serial.read();
      resp += c;
    }
    if (expect && resp.indexOf(expect) >= 0) break;
    if (resp.indexOf("ERROR") >= 0) break;
    yield();
    delay(10);
  }
  return resp;
}

bool sim800ProbeModem() {
  String r = sim800SendAT("AT", "OK", 1000);
  if (r.indexOf("OK") < 0) {
    r = sim800SendAT("AT", "OK", 1000);
  }
  simModemReady = (r.indexOf("OK") >= 0);
  if (simModemReady) {
    sim800SendAT("ATE0", "OK", 500);
    String csq = sim800SendAT("AT+CSQ", "OK", 1200);
    int idx = csq.indexOf("+CSQ:");
    if (idx >= 0) {
      int comma = csq.indexOf(',', idx);
      if (comma > idx) {
        simSignalCsq = csq.substring(idx + 5, comma).toInt();
      }
    }
  } else {
    simSignalCsq = 99;
    simGprsUp = false;
  }
  return simModemReady;
}

bool sim800EnsureGprs() {
  if (!sim800ProbeModem()) return false;
  String q = sim800SendAT("AT+SAPBR=2,1", "OK", 1500);
  if (q.indexOf("+SAPBR: 1,1") >= 0 && q.indexOf("0.0.0.0") < 0) {
    simGprsUp = true;
    return true;
  }
  sim800SendAT("AT+SAPBR=3,1,\"CONTYPE\",\"GPRS\"", "OK", 1500);
  sim800SendAT("AT+SAPBR=3,1,\"APN\",\"" + String(simApn) + "\"", "OK", 1500);
  String up = sim800SendAT("AT+SAPBR=1,1", "OK", 8000);
  if (up.indexOf("OK") >= 0) {
    simGprsUp = true;
    return true;
  }
  sim800SendAT("AT+SAPBR=0,1", "OK", 2000);
  up = sim800SendAT("AT+SAPBR=1,1", "OK", 8000);
  simGprsUp = (up.indexOf("OK") >= 0);
  return simGprsUp;
}

int sim800PostJson(const String& targetUrl, const char* deviceToken, const String& payload, String& outResponse) {
  outResponse = "";
  if (targetUrl.length() < 10) return -10;
  if (!sim800EnsureGprs()) return -11;

  sim800SendAT("AT+HTTPTERM", "OK", 800);
  if (sim800SendAT("AT+HTTPINIT", "OK", 1500).indexOf("OK") < 0) return -12;
  sim800SendAT("AT+HTTPPARA=\"CID\",1", "OK", 1000);
  sim800SendAT("AT+HTTPPARA=\"URL\",\"" + targetUrl + "\"", "OK", 1500);
  sim800SendAT("AT+HTTPPARA=\"CONTENT\",\"application/json\"", "OK", 1000);
  sim800SendAT("AT+HTTPPARA=\"USERDATA\",\"x-device-token: " + String(deviceToken) + "\"", "OK", 1000);

  String dataCmd = "AT+HTTPDATA=" + String(payload.length()) + ",8000";
  if (sim800SendAT(dataCmd, "DOWNLOAD", 3000).indexOf("DOWNLOAD") < 0) {
    sim800SendAT("AT+HTTPTERM", "OK", 800);
    return -13;
  }
  Serial.print(payload);
  sim800SendAT("", "OK", 5000);

  String act = sim800SendAT("AT+HTTPACTION=1", "+HTTPACTION:", 18000);
  int httpCode = -14;
  int respLen = 0;
  int aIdx = act.indexOf("+HTTPACTION:");
  if (aIdx >= 0) {
    int c1 = act.indexOf(',', aIdx);
    int c2 = act.indexOf(',', c1 + 1);
    if (c1 > 0 && c2 > c1) {
      httpCode = act.substring(c1 + 1, c2).toInt();
      respLen = act.substring(c2 + 1).toInt();
    }
  }

  if (httpCode >= 200 && httpCode < 300 && respLen > 0) {
    String rd = sim800SendAT("AT+HTTPREAD", "OK", 5000);
    int jStart = rd.indexOf('{');
    int jEnd = rd.lastIndexOf('}');
    if (jStart >= 0 && jEnd > jStart) {
      outResponse = rd.substring(jStart, jEnd + 1);
    }
  }

  sim800SendAT("AT+HTTPTERM", "OK", 800);
  return httpCode;
}

#endif
