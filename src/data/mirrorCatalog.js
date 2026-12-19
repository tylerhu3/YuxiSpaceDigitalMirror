export const DEFAULT_HOST = '192.168.43.1';

export const WIFI_REFERENCE = {
  ssid: 'YUXI SPACE_AP_d1fb58_3627',
  password: '12345678',
  ip: '192.168.43.1',
  subnet: '255.255.255.0',
  sdConfigFile: 'D:\\.app_conf_6b32000abc58.json',
  magicConstant: '2054928295',
};

// Confirmed live touchscreen presets (30-second increments: value = minutes * 2)
export const NATIVE_SCREENSAVER_PRESETS = [
  { label: 'Off', sublabel: 'Always On', value: '0', seconds: 0, confirmed: true },
  { label: '30 sec', sublabel: 'Live verified', value: '1', seconds: 30, confirmed: true },
  { label: '1 min', sublabel: 'Menu preset', value: '2', seconds: 60, confirmed: true },
  { label: '2 min', sublabel: 'Menu preset', value: '4', seconds: 120, confirmed: true },
  { label: '3 min', sublabel: 'Menu preset', value: '6', seconds: 180, confirmed: true },
];

// 5-minute increments from 5 min up to 60 min (1 hour) using confirmed 30s unit formula (minutes * 2)
export const FIVE_MIN_INCREMENTS = Array.from({ length: 12 }, (_, idx) => {
  const minutes = (idx + 1) * 5;
  const cgiValue = String(minutes * 2);
  return {
    minutes,
    label: minutes === 60 ? '60 min (1 hr)' : `${minutes} min`,
    shortLabel: minutes === 60 ? '1 hr' : `${minutes}m`,
    value: cgiValue,
    seconds: minutes * 60,
  };
});

export const PROPERTY_CATEGORIES = [
  {
    id: 'display',
    title: 'Display & Screensaver',
    description: 'Auto-sleep timer, panel brightness, split-screen layout, and vertical camera offset',
    properties: [
      { key: 'Camera.Menu.ScreenSaverTime', hint: '30s units (0=Off, 1=30s, 2=1m, 4=2m, 6=3m, 60=30m, 120=60m)', editable: true },
      { key: 'Camera.Menu.Brightness', hint: 'Screen brightness (0–100)', editable: true },
      { key: 'Camera.Menu.BrightnessSaved', hint: 'Saved brightness level (0–100)', editable: true },
      { key: 'Camera.Menu.AUTO_BRIGHTNESS_ENABLE', hint: '0=Off, 1=On', editable: true },
      { key: 'Camera.Operator.DisPlayMode', hint: 'Active display mode index', editable: true },
      { key: 'Camera.Operator.HalfDisPlayMode', hint: 'Split display mode index', editable: true },
      { key: 'Camera.Operator.CameraMove_Y2', hint: 'Rear camera vertical pan offset', editable: true },
      { key: 'Camera.Operator.VideoMirror_H0', hint: 'Horizontal mirror flip (0/1)', editable: true },
    ],
  },
  {
    id: 'video',
    title: 'Video & Recording',
    description: 'Resolution, loop segment duration, anti-flicker, timelapse, and overlays',
    properties: [
      { key: 'Camera.Menu.VideoRes', hint: 'Recording resolution (e.g. 1080P30fps)', editable: true },
      { key: 'Camera.Menu.LoopingVideo', hint: 'Loop clip length (e.g. 1MIN, 3MIN)', editable: true },
      { key: 'Camera.Menu.Flicker', hint: 'Anti-flicker frequency (50HZ / 60HZ)', editable: true },
      { key: 'Camera.Menu.TimelapseTime', hint: 'Parking timelapse (OFF / interval)', editable: true },
      { key: 'Camera.Menu.DateLogoStamp', hint: 'Watermark overlay (e.g. DATELOGO)', editable: true },
      { key: 'Camera.Menu.TimeStampLogoTXT', hint: 'Timestamp text mode', editable: true },
      { key: 'Camera.Menu.SpeedStamp', hint: 'GPS speed overlay (0=Off, 1=On)', editable: true },
    ],
  },
  {
    id: 'audio',
    title: 'Audio & Voice Control',
    description: 'Microphone gain, recording audio, playback, and voice commands',
    properties: [
      { key: 'Camera.Menu.SoundRecord', hint: 'Record audio (ON / OFF)', editable: true },
      { key: 'Camera.Menu.AudioPlay', hint: 'Speaker audio playback (0/1)', editable: true },
      { key: 'Camera.Menu.MicSens', hint: 'Microphone sensitivity (0–100)', editable: true },
      { key: 'Camera.Menu.VoiceControl', hint: 'Voice command engine (ON / OFF)', editable: true },
      { key: 'Camera.Menu.VoiceSwitchMute', hint: 'Mute voice toggle (0/1)', editable: true },
      { key: 'Camera.Menu.Speech.IsSupportCn', hint: 'Chinese voice support flag', editable: false },
      { key: 'Camera.Menu.Speech.IsSupportEn', hint: 'English voice support flag', editable: false },
    ],
  },
  {
    id: 'system',
    title: 'System & Hardware',
    description: 'Firmware version, SoC/MAC hardware ID, SD card state, Wi-Fi, and OEM flags',
    properties: [
      { key: 'Camera.Menu.8567', hint: 'Hardware ID (SoC;Model;Rev;MAC)', editable: false },
      { key: 'Camera.Menu.FWversion', hint: 'Installed firmware build string', editable: false },
      { key: 'Camera.Menu.DeviceCapability', hint: 'Firmware capability bitmask', editable: false },
      { key: 'Camera.Menu.sp', hint: 'OEM / Service provider', editable: false },
      { key: 'Camera.Menu.SD0', hint: 'SD card mount state (READY)', editable: false },
      { key: 'Camera.Menu.SDInfo', hint: 'SD info telemetry flag', editable: false },
      { key: 'Camera.Menu.RearStarus', hint: 'Rear camera connection status (ON/OFF)', editable: false },
      { key: 'Camera.Menu.WiFi', hint: 'Wi-Fi AP state (ON/OFF)', editable: false },
      { key: 'Camera.Menu.Language', hint: 'UI language index', editable: true },
      { key: 'Camera.Menu.BootGuide', hint: 'First-boot guide toggle (0/1)', editable: true },
      { key: 'Camera.Menu.AdaptMode', hint: 'Adaptive mode flag', editable: true },
      { key: 'Camera.Menu.PhoneMode', hint: 'Companion phone mode flag', editable: true },
      { key: 'Camera.Menu.PowerSupplyMode', hint: 'Power supply mode index', editable: true },
      { key: 'Camera.Menu.ParkingGuideLine', hint: 'Reverse parking guide lines (0/1)', editable: true },
    ],
  },
  {
    id: 'preview',
    title: 'Preview / ADAS / RTSP',
    description: 'Live stream source, RTSP stream mode, and ADAS alert flags',
    properties: [
      { key: 'Camera.Preview.Source.1.Camid', hint: 'Active preview source (front / rear)', editable: true },
      { key: 'Camera.Preview.RTSP.av', hint: 'RTSP audio/video stream mode', editable: true },
      { key: 'Camera.Preview.Adas.FCWS', hint: 'Forward Collision Warning (0/1)', editable: true },
      { key: 'Camera.Preview.Adas.LDWS', hint: 'Lane Departure Warning (0/1)', editable: true },
      { key: 'Camera.Preview.Adas.SAG', hint: 'Stop & Go alert (0/1)', editable: true },
    ],
  },
];

export const ALL_KNOWN_PROPERTIES = PROPERTY_CATEGORIES.flatMap((cat) =>
  cat.properties.map((p) => ({ ...p, categoryId: cat.id, categoryTitle: cat.title }))
);

export const PROBE_WILDCARD_QUERIES = [
  { property: 'Camera.Menu.*', label: 'All Parameters (Camera.Menu.*)', note: 'Returns Menu, Operator & Preview keys' },
  { property: '*', label: 'Hardware ID (*)', note: 'Returns Camera.Menu.8567' },
  { property: 'Camera.Operator.*', label: 'Camera.Operator.*', note: 'Returned empty 0 OK in probe' },
  { property: 'Camera.Preview.*', label: 'Camera.Preview.*', note: 'Returned Usage notice in probe' },
  { property: 'Net.*', label: 'Net.*', note: 'Network namespace probe' },
  { property: 'UI.*', label: 'UI.*', note: 'UI namespace probe' },
  { property: 'system.*', label: 'system.*', note: 'System namespace probe' },
  { property: 'wireless.*', label: 'wireless.*', note: 'Wireless namespace probe' },
];

export const EXTRA_SCREENSAVER_PROBES = [
  'Camera.Menu.ScreenSaverTime',
  'Camera.Menu.ScreenSaver',
  'Camera.Menu.LCDPowerSave',
  'Camera.Menu.PowerOffDelay',
  'Camera.Menu.AutoPowerOff',
  'Camera.Menu.Backlight',
];

// Exact baseline values captured during Tyler's live Wi-Fi probe (mirror_probe_results.txt)
export const INITIAL_SIMULATED_STATE = {
  'Camera.Menu.8567': 'ms;88XX;LL02;LL02;01;D30;1.1;v1.0;54:77:87:d1:fb:58',
  'Camera.Menu.AUTO_BRIGHTNESS_ENABLE': '0',
  'Camera.Menu.AdaptMode': '1',
  'Camera.Menu.AudioPlay': '1',
  'Camera.Menu.BootGuide': '0',
  'Camera.Menu.Brightness': '20',
  'Camera.Menu.BrightnessSaved': '20',
  'Camera.Menu.DateLogoStamp': 'DATELOGO',
  'Camera.Menu.DeviceCapability': '000010013',
  'Camera.Menu.FWversion': 'YUXI SPACE_20231102',
  'Camera.Menu.Flicker': '60HZ',
  'Camera.Menu.Language': '0',
  'Camera.Menu.LoopingVideo': '1MIN',
  'Camera.Menu.MicSens': '70',
  'Camera.Menu.ParkingGuideLine': '1',
  'Camera.Menu.PhoneMode': '1',
  'Camera.Menu.PowerSupplyMode': '1',
  'Camera.Menu.RearStarus': 'ON',
  'Camera.Menu.SD0': 'READY',
  'Camera.Menu.SDInfo': 'ON',
  'Camera.Menu.ScreenSaverTime': '6',
  'Camera.Menu.SoundRecord': 'OFF',
  'Camera.Menu.Speech.IsSupportCn': '1',
  'Camera.Menu.Speech.IsSupportEn': '0',
  'Camera.Menu.VoiceControl': 'ON',
  'Camera.Menu.SpeedStamp': '0',
  'Camera.Menu.TimeStampLogoTXT': 'DATELOGO',
  'Camera.Menu.TimelapseTime': 'OFF',
  'Camera.Menu.VideoRes': '1080P30fps',
  'Camera.Menu.VoiceSwitchMute': '0',
  'Camera.Menu.WiFi': 'ON',
  'Camera.Menu.sp': 'LELIAN',
  'Camera.Operator.CameraMove_Y2': '283',
  'Camera.Operator.DisPlayMode': '2',
  'Camera.Operator.HalfDisPlayMode': '7',
  'Camera.Operator.VideoMirror_H0': '1',
  'Camera.Preview.Adas.FCWS': '0',
  'Camera.Preview.Adas.LDWS': '0',
  'Camera.Preview.Adas.SAG': '0',
  'Camera.Preview.RTSP.av': '4',
  'Camera.Preview.Source.1.Camid': 'front',
};

export function decodeScreenSaverValue(rawValue) {
  if (rawValue === undefined || rawValue === null || rawValue === '') {
    return { label: 'Unknown / Empty', detail: 'Not yet fetched', isOff: false, aboveFirmwareCap: false };
  }
  const str = String(rawValue).trim();
  if (str === '0' || str.toUpperCase() === 'OFF') {
    return { label: 'Off (Always On)', detail: 'value=0 (auto-sleep disabled)', isOff: true, aboveFirmwareCap: false };
  }
  if (/^\d+$/.test(str)) {
    const n = parseInt(str, 10);
    const totalSec = n * 30;
    let formatted;
    if (totalSec < 60) {
      formatted = `${totalSec} sec`;
    } else if (totalSec % 60 === 0) {
      const mins = totalSec / 60;
      formatted = mins === 60 ? '60 min (1 hr)' : `${mins} min`;
    } else {
      const mins = Math.floor(totalSec / 60);
      const secs = totalSec % 60;
      formatted = `${mins}m ${secs}s`;
    }
    return {
      label: formatted,
      detail: `${n} × 30s = ${totalSec}s`,
      isOff: false,
      aboveFirmwareCap: n > 6,
      seconds: totalSec,
    };
  }
  const leading = parseInt(str, 10);
  if (!Number.isNaN(leading)) {
    return {
      label: `Raw "${str}"`,
      detail: `Non-numeric string (C atoi() = ${leading} → ${leading * 30}s)`,
      isOff: false,
      aboveFirmwareCap: leading > 6,
    };
  }
  return {
    label: `Raw "${str}"`,
    detail: 'Arbitrary string echoed by Config.cgi',
    isOff: false,
    aboveFirmwareCap: false,
  };
}

export function parseHardwareId(rawId) {
  if (!rawId) return null;
  const parts = String(rawId).split(';');
  if (parts.length < 3) return { raw: rawId };
  return {
    raw: rawId,
    vendor: parts[0] === 'ms' ? 'MStar / SigmaStar (ms)' : parts[0],
    soc: parts[1] ? `SSC${parts[1]}` : '—',
    model: parts[2] || '—',
    variant: parts[3] || '—',
    channel: parts[4] || '—',
    boardCode: parts[5] || '—',
    hwRev: parts[6] || '—',
    protoVer: parts[7] || '—',
    mac: parts[8] || '—',
  };
}