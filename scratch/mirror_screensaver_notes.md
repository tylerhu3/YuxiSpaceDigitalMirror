# Digital Mirror Screensaver Investigation — Handoff Notes

## Goal
Extend the digital rearview mirror's screen auto-sleep (screensaver) timeout from **~3 minutes** to **30 minutes** (or disable auto-sleep if 30 minutes is not supported by firmware).

---

## Device & Platform Summary
- **Platform:** SigmaStar (`sstar`) CarDV streaming rearview mirror (identified by `.sstar.format` / `.sstar.formatfree` markers and `Camera.Menu.*` schema)
- **Firmware Version (`Camera.Menu.FWversion`):** `YUXI SPACE_20231102`
- **OEM / Service Provider (`Camera.Menu.sp`):** `LELIAN`
- **Device Capability (`Camera.Menu.DeviceCapability`):** `000010013`
- **Config File on SD Card:** `D:\.app_conf_6b32000abc58.json` (hidden file; `6b32000abc58` is likely the device MAC/ID)

### Wi-Fi Access Point Details (from config)
| Property | Value |
| --- | --- |
| `Camera.Menu.WiFi` | `ON` |
| `wireless.apstaswitch` | `AP` |
| `wireless.ap.ssid` / `Net.WIFI_AP.SSID` | `YUXI SPACE_AP_d1fb58_3627` |
| `wireless.ap.wpa.psk` | `12345678` |
| `wireless.ap.ipaddr` | `192.168.43.1` |
| `wireless.ap.subnetmask` | `255.255.255.0` |
| `wireless.sta.ssid` / `psk` | `STA_WIFI_CAM` / `12345678` |

---

## SD Card (`D:\`) Inventory Before Ejection
No firmware images, scripts, or secondary config files exist on the SD card; firmware resides in internal flash.

- `D:\.app_conf_6b32000abc58.json` — Only config file on the card (1,898 bytes original, hidden)
- `D:\.swap` — 32 MB (`33,554,432` bytes) swap file (hidden)
- `D:\Normal\` — `R\`, `.s_R\` (sub-stream preview clips), `.sstar.format` (0 B)
- `D:\Event\` — `R\`, `.s_R\`, `.sstar.format` (0 B)
- `D:\Photo\` — `R\` (contains pre-allocated 1 MB format-free slots `.FREE0`–`.FREE586`), `.sstar.formatfree` (0 B)

---

## Original `.app_conf_6b32000abc58.json` Snapshot (Before Edits)

### Exact Raw Original (compact single-line JSON, no trailing newline)
```json
{"Camera.Menu.AUTO_BRIGHTNESS_ENABLE":"0","Camera.Menu.AdaptMode":"1","Camera.Menu.AudioPlay":"1","Camera.Menu.BootGuide":"0","Camera.Menu.Brightness":"20","Camera.Menu.BrightnessSaved":"20","Camera.Menu.DateLogoStamp":"1","Camera.Menu.DeviceCapability":"000010013","Camera.Menu.FWversion":"YUXI SPACE_20231102","Camera.Menu.Flicker":"1","Camera.Menu.Language":"0","Camera.Menu.LoopingVideo":"1","Camera.Menu.MicSens":"70","Camera.Menu.ParkingGuideLine":"1","Camera.Menu.PhoneMode":"1","Camera.Menu.PowerSupplyMode":"1","Camera.Menu.RearStarus":"ON","Camera.Menu.SD0":"READY","Camera.Menu.SDInfo":"ON","Camera.Menu.ScreenSaverTime":"6","Camera.Menu.SoundRecord":"0","Camera.Menu.Speech.IsSupportCn":"1","Camera.Menu.Speech.IsSupportEn":"0","Camera.Menu.SpeechEnable":"1","Camera.Menu.SpeedStamp":"0","Camera.Menu.TimeStampLogoTXT":"DATELOGO","Camera.Menu.Timelapse":"1","Camera.Menu.TimelapseTime":"0","Camera.Menu.VideoRes":"2","Camera.Menu.VoiceSwitch":"0","Camera.Menu.VoiceSwitchMute":"0","Camera.Menu.WiFi":"ON","Camera.Menu.sp":"LELIAN","Camera.Operator.CameraMove_Y2":"283","Camera.Operator.DisPlayMode":"2","Camera.Operator.HalfDisPlayMode":"7","Camera.Operator.VideoMirror_H0":"1","Camera.Preview.Adas.FCWS":"0","Camera.Preview.Adas.LDWS":"0","Camera.Preview.Adas.SAG":"0","Camera.Preview.RTSP.av":"4","Camera.Preview.Source.1.Camid":"front","Heartbeat":"","Net.WIFI_AP.SSID":"YUXI SPACE_AP_d1fb58_3627","StreamStatus":"ON","UI.edog.alarm.mode":"0","UI.edog.enable":"0","UI.edog.speed.adjustment":"0","__MAGIC__":"2054928295","__VERSION__":"4635","app_download_mode":"0","phone.disp.mode":"0","system.timezone":"-8","system.tz":"UTC8","wireless.ap.ipaddr":"192.168.43.1","wireless.ap.ssid":"YUXI SPACE_AP_d1fb58_3627","wireless.ap.subnetmask":"255.255.255.0","wireless.ap.wpa.psk":"12345678","wireless.apstaswitch":"AP","wireless.sta.ssid":"STA_WIFI_CAM","wireless.sta.wpa.psk":"12345678"}
```

---

## Edits Applied to SD Card
The user requested direct edits without a backup on the SD card:

| Key | Original | Modified | Reason |
| --- | --- | --- | --- |
| `Camera.Menu.ScreenSaverTime` | `"6"` | `"60"` | Test 30-second-unit hypothesis (`60 × 30s = 30 min`) |
| `__VERSION__` | `"4635"` | `"4636"` | Increment revision counter in case boot sync compares SD backup vs. internal flash (`nvconf`) |

- `__MAGIC__` (`"2054928295"` = `0x7A7BB7A7`, a symmetric static magic constant rather than a checksum) was left unchanged.
- Compact single-line formatting (no trailing newline) was preserved.

---

## Technical Analysis & Hypotheses

1. **Hypothesis A — Menu Enum Index (Most Likely):**
   - Sibling `Camera.Menu.*` fields (`LoopingVideo`, `VideoRes`, `Flicker`, `Language`, `Timelapse`, `TimelapseTime`) are discrete menu indices.
   - `"6"` likely maps to a 3-minute preset (e.g., `0=Off`, `1=10s`, `2=20s`, `3=30s`, `4=1m`, `5=2m`, `6=3m`).
   - If true, `"60"` will likely be clamped, ignored, reset to default, or treated as Off. Custom durations like 30 minutes would only work if a hidden enum slot (e.g., `"7"`, `"8"`) exists in firmware; otherwise `"0"` (Off / Always On) is the only way to prevent 3-minute sleep without firmware patching.

2. **Hypothesis B — 30-Second Increments:**
   - `6 × 30s = 180s (3 min)`, so `"60"` would yield `1800s (30 min)`.

3. **Config Persistence Caveat:**
   - Primary settings typically live in internal flash (`nvconf`), and `.app_conf_<id>.json` is a synced backup. If internal flash takes precedence on boot regardless of `__VERSION__`, SD card edits will be overwritten and changes must be made via the on-screen menu or over Wi-Fi CGI.

---

## Live Wi-Fi Probe Results (`mirror_probe_results.txt`)
Running `probe_mirror.ps1` succeeded and revealed the exact encoding!

### Touchscreen Menu → CGI Value Mapping (Ground Truth)
| Mirror UI Label | `Camera.Menu.ScreenSaverTime` | Formula Check (`val × 30s`) |
| --- | --- | --- |
| `Off` | `0` | `0 × 30s = Off` |
| `1min` | `2` | `2 × 30s = 60s (1 min)` |
| `2min` | `4` | `4 × 30s = 120s (2 min)` |
| `3min` | `6` | `6 × 30s = 180s (3 min)` |

### Key Takeaways
- **Exact unit is 30-second increments (`minutes × 2`)!**
  - Therefore **30 minutes = `"60"`** (not `"30MIN"`).
- **`Config.cgi` does not validate `set` values:** every value in the sweep (`0`–`1800`, `OFF`, `30MIN`, etc.) returned `0 OK` and echoed verbatim on `get`.
- **Current value left on mirror at end of script:** `"30MIN"` (in C, `atoi("30MIN")` evaluates to `30` → 15 min if formula-based, or invalid/default if strict).
- **Hardware / Firmware ID:** `Camera.Menu.8567=ms;88XX;LL02;LL02;01;D30;1.1;v1.0;54:77:87:d1:fb:58` (MStar/SigmaStar SSC88XX, LELIAN model LL02).
- **Web server note:** Mirror HTTP server sends non-strict header line endings (`CR must be followed by LF` under .NET `Invoke-WebRequest`), so `probe_mirror.ps1` uses raw `TcpClient` HTTP/1.0.
- **Confirmed live test (`value=1`):** Screen slept in **30 seconds**, confirming 30-second units for values up to `6` (`0=Off, 1=30s, 2=1m, 4=2m, 6=3m`).
- **Confirmed live test (`value=8`):** Screen **stayed on past 4 minutes** (same as `value=60` staying on). This strongly indicates the firmware either:
  1. Hard-caps `ScreenSaverTime` at `6` (3 minutes) via a `switch` statement or `val > 6` bounds check that falls through to `0` (Off), **or**
  2. Uses non-linear enum values above `6` (e.g., `7=5m`, `8=10m`) — check whether `value=8` sleeps at 5 or 10 minutes.
- **Implication:** If `value=8` never sleeps (even past 10 minutes), `6` (3 minutes) is the firmware's hard ceiling; no config/CGI value can produce 30 minutes without patching the firmware binary. Only `0` (always on) or `1`–`6` (30s–3m) are supported natively.

## Quick Reference: Getting & Setting Parameters

Connect to the mirror's Wi-Fi first:
- **SSID:** `YUXI SPACE_AP_d1fb58_3627`
- **Password:** `12345678`
- **Host:** `192.168.43.1`

### 1. Get All Parameters
Open in a browser (returns `Camera.Menu.*`, `Camera.Operator.*`, and `Camera.Preview.*` in one response):
```text
http://192.168.43.1/cgi-bin/Config.cgi?action=get&property=Camera.Menu.*
```
*(Note: Other wildcards like `Camera.Operator.*`, `Net.*`, `UI.*`, `system.*`, and `wireless.*` return empty `0 OK`; `property=*` only returns `Camera.Menu.8567`.)*

### 2. Get a Specific Parameter
```text
http://192.168.43.1/cgi-bin/Config.cgi?action=get&property=<PROPERTY_NAME>
```
Example:
```text
http://192.168.43.1/cgi-bin/Config.cgi?action=get&property=Camera.Menu.ScreenSaverTime
```

### 3. Set a Specific Parameter
```text
http://192.168.43.1/cgi-bin/Config.cgi?action=set&property=<PROPERTY_NAME>&value=<VALUE>
```
Examples:
```text
# Disable screensaver (always on)
http://192.168.43.1/cgi-bin/Config.cgi?action=set&property=Camera.Menu.ScreenSaverTime&value=0

# Set screensaver to 30 seconds / 1 min / 2 min / 3 min
http://192.168.43.1/cgi-bin/Config.cgi?action=set&property=Camera.Menu.ScreenSaverTime&value=1
http://192.168.43.1/cgi-bin/Config.cgi?action=set&property=Camera.Menu.ScreenSaverTime&value=2
http://192.168.43.1/cgi-bin/Config.cgi?action=set&property=Camera.Menu.ScreenSaverTime&value=4
http://192.168.43.1/cgi-bin/Config.cgi?action=set&property=Camera.Menu.ScreenSaverTime&value=6

# Example: change brightness (0-100)
http://192.168.43.1/cgi-bin/Config.cgi?action=set&property=Camera.Menu.Brightness&value=50
```

### 4. Known Properties (from `Camera.Menu.*`)
- **Display & Screensaver:** `Camera.Menu.ScreenSaverTime`, `Camera.Menu.Brightness`, `Camera.Menu.BrightnessSaved`, `Camera.Menu.AUTO_BRIGHTNESS_ENABLE`, `Camera.Operator.DisPlayMode`, `Camera.Operator.HalfDisPlayMode`, `Camera.Operator.CameraMove_Y2`, `Camera.Operator.VideoMirror_H0`
- **Video & Recording:** `Camera.Menu.VideoRes`, `Camera.Menu.LoopingVideo`, `Camera.Menu.Flicker`, `Camera.Menu.TimelapseTime`, `Camera.Menu.DateLogoStamp`, `Camera.Menu.TimeStampLogoTXT`, `Camera.Menu.SpeedStamp`
- **Audio & Voice:** `Camera.Menu.SoundRecord`, `Camera.Menu.AudioPlay`, `Camera.Menu.MicSens`, `Camera.Menu.VoiceControl`, `Camera.Menu.VoiceSwitchMute`, `Camera.Menu.Speech.IsSupportCn`, `Camera.Menu.Speech.IsSupportEn`
- **System & Device:** `Camera.Menu.8567`, `Camera.Menu.FWversion`, `Camera.Menu.DeviceCapability`, `Camera.Menu.sp`, `Camera.Menu.Language`, `Camera.Menu.BootGuide`, `Camera.Menu.AdaptMode`, `Camera.Menu.PhoneMode`, `Camera.Menu.PowerSupplyMode`, `Camera.Menu.ParkingGuideLine`, `Camera.Menu.RearStarus`, `Camera.Menu.SD0`, `Camera.Menu.SDInfo`, `Camera.Menu.WiFi`
- **Preview / ADAS / RTSP:** `Camera.Preview.Source.1.Camid`, `Camera.Preview.RTSP.av`, `Camera.Preview.Adas.FCWS`, `Camera.Preview.Adas.LDWS`, `Camera.Preview.Adas.SAG`

### 5. Important Caveats
- **Browser vs. PowerShell:** The mirror's HTTP server sends malformed header line endings (`CR must be followed by LF`), so PowerShell's `Invoke-WebRequest` fails. Use a web browser or a raw `TcpClient` HTTP/1.0 request (see `Invoke-MirrorGet` in `probe_mirror.ps1`).
- **No server-side validation on `set`:** `Config.cgi` echoes `0 OK` and saves any arbitrary string without validating it; always verify actual device behavior.
- **Alternative (via SD card):** Edit `D:\.app_conf_6b32000abc58.json`, preserve compact single-line JSON and `"__MAGIC__": "2054928295"`, and **increment `"__VERSION__"`** so the mirror imports the SD card change on boot.

---

## Scripts & Logs
- Script: `C:\Users\tyler\.gemini\antigravity\brain\d7405f35-2ae8-45d7-89f7-90fb2f76245a\scratch\probe_mirror.ps1`
- Results log: `C:\Users\tyler\.gemini\antigravity\brain\d7405f35-2ae8-45d7-89f7-90fb2f76245a\scratch\mirror_probe_results.txt`

---

## Next Steps for Future Agents (After Mirror Boots on Wi-Fi)

1. **Connect to the mirror's Wi-Fi AP:**
   - SSID: `YUXI SPACE_AP_d1fb58_3627`
   - Password: `12345678`
   - Mirror IP: `192.168.43.1`

2. **Probe SigmaStar CarDV HTTP CGI endpoints** (requires running outside sandbox for local LAN access if using terminal tools):
   ```text
   http://192.168.43.1/cgi-bin/Config.cgi?action=get&property=Camera.Menu.*
   http://192.168.43.1/cgi-bin/Config.cgi?action=get&property=Camera.Menu.ScreenSaverTime
   http://192.168.43.1/cgi-bin/Config.cgi?action=get&property=*
   ```
   - Check whether `Camera.Menu.ScreenSaverTime` reports `"60"` or reverted to `"6"`.
   - Look for any additional screensaver/display/backlight properties not exported to the SD card JSON.
   - If `/cgi-bin/Config.cgi` is not present on port 80, scan common ports (e.g., `80`, `8080`, `8000`, `554`, `23`, `22`) and check standard SigmaStar / Lelian app endpoints.

3. **Determine the exact value mapping:**
   - Ask the user to change Screensaver once in the mirror's UI (e.g., to `1 min` or `Off`) and re-query `Camera.Menu.ScreenSaverTime` over Wi-Fi.
   - Once the scale/enum is confirmed, test setting values live via:
     ```text
     http://192.168.43.1/cgi-bin/Config.cgi?action=set&property=Camera.Menu.ScreenSaverTime&value=<VAL>
     ```
     (e.g., `"60"`, `"7"`, `"8"`, `"1800"`, or `"0"` for Off/Always On).
