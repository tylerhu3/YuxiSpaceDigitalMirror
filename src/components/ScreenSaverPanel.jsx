import React, { useState } from 'react';
import {
  Clock,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Send,
  ShieldCheck,
  ExternalLink,
  Copy,
  Check,
  Sliders,
  Info,
} from 'lucide-react';
import {
  FIVE_MIN_INCREMENTS,
  NATIVE_SCREENSAVER_PRESETS,
  decodeScreenSaverValue,
} from '../data/mirrorCatalog';
import { buildCgiUrl } from '../services/mirrorClient';

const PROPERTY = 'Camera.Menu.ScreenSaverTime';

export default function ScreenSaverPanel({
  host,
  currentValue,
  lastVerifyResult,
  busy,
  onSetOnly,
  onSetAndVerify,
  onGetVerify,
}) {
  // Default selection: 30 minutes (value=60)
  const [selectedValue, setSelectedValue] = useState('60');
  const [selectedMinutes, setSelectedMinutes] = useState(30);
  const [customRawMode, setCustomRawMode] = useState(false);
  const [customRawValue, setCustomRawValue] = useState('60');
  const [copiedKey, setCopiedKey] = useState(null);

  const activeTargetValue = customRawMode ? customRawValue.trim() : selectedValue;
  const decodedCurrent = decodeScreenSaverValue(currentValue);
  const decodedTarget = decodeScreenSaverValue(activeTargetValue);

  const setUrl = buildCgiUrl(host, {
    action: 'set',
    property: PROPERTY,
    value: activeTargetValue,
  });
  const getUrl = buildCgiUrl(host, {
    action: 'get',
    property: PROPERTY,
  });

  const handleSelectFiveMin = (item) => {
    setCustomRawMode(false);
    setSelectedMinutes(item.minutes);
    setSelectedValue(item.value);
    setCustomRawValue(item.value);
  };

  const handleSelectNative = (preset) => {
    setCustomRawMode(false);
    setSelectedMinutes(null);
    setSelectedValue(preset.value);
    setCustomRawValue(preset.value);
  };

  const handleSliderChange = (e) => {
    const mins = Number(e.target.value);
    const val = String(mins * 2);
    setCustomRawMode(false);
    setSelectedMinutes(mins);
    setSelectedValue(val);
    setCustomRawValue(val);
  };

  const copyUrl = (key, text) => {
    navigator.clipboard?.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1500);
  };

  const renderVerifyBanner = () => {
    if (!lastVerifyResult) return null;

    if (lastVerifyResult.status === 'verified') {
      return (
        <div className="callout callout-emerald" style={{ marginTop: 14 }}>
          <CheckCircle2 size={18} style={{ flexShrink: 0, marginTop: 1 }} />
          <div>
            <strong>Verified via GET ({lastVerifyResult.timestamp}):</strong> Mirror returned{' '}
            <span className="mono">{PROPERTY}={lastVerifyResult.returnedValue}</span>{' '}
            ({decodeScreenSaverValue(lastVerifyResult.returnedValue).label}), matching requested{' '}
            <span className="mono">value={lastVerifyResult.expectedValue}</span>.
          </div>
        </div>
      );
    }

    if (lastVerifyResult.status === 'get-only') {
      return (
        <div className="callout callout-cyan" style={{ marginTop: 14 }}>
          <CheckCircle2 size={18} style={{ flexShrink: 0, marginTop: 1 }} />
          <div>
            <strong>GET Completed ({lastVerifyResult.timestamp}):</strong> Mirror reports{' '}
            <span className="mono">{PROPERTY}={lastVerifyResult.returnedValue || '(empty)'}</span>{' '}
            ({decodeScreenSaverValue(lastVerifyResult.returnedValue).label}).
          </div>
        </div>
      );
    }

    if (lastVerifyResult.status === 'mismatch') {
      return (
        <div className="callout callout-rose" style={{ marginTop: 14 }}>
          <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: 1 }} />
          <div>
            <strong>Verification Mismatch ({lastVerifyResult.timestamp}):</strong> Requested{' '}
            <span className="mono">value={lastVerifyResult.expectedValue}</span>, but GET returned{' '}
            <span className="mono">{PROPERTY}={lastVerifyResult.returnedValue || '(empty)'}</span>.
          </div>
        </div>
      );
    }

    if (lastVerifyResult.status === 'cors-iframe') {
      return (
        <div className="callout callout-amber" style={{ marginTop: 14 }}>
          <Info size={18} style={{ flexShrink: 0, marginTop: 1 }} />
          <div>
            <strong>Request Sent ({lastVerifyResult.timestamp}) — Verify in Live Response Frame below:</strong>{' '}
            Your browser blocked JavaScript from reading the cross-origin response body, so the live{' '}
            <span className="mono">GET {PROPERTY}</span> URL has been loaded directly inside the{' '}
            <strong>Live Mirror Response Viewer</strong> below.
          </div>
        </div>
      );
    }

    if (lastVerifyResult.status === 'error') {
      return (
        <div className="callout callout-rose" style={{ marginTop: 14 }}>
          <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: 1 }} />
          <div>
            <strong>Command Failed ({lastVerifyResult.timestamp}):</strong> {lastVerifyResult.message}
          </div>
        </div>
      );
    }

    return null;
  };

  return (
    <section className="card">
      <div className="card-header">
        <div>
          <h2 className="card-title">
            <Clock size={19} color="var(--cyan)" />
            Screen Saver Timeout Controller
          </h2>
          <p className="card-subtitle">
            Property <span className="mono" style={{ color: 'var(--text-accent-cyan)' }}>{PROPERTY}</span> · Confirmed scale:{' '}
            <strong>30-second increments</strong> (<span className="mono">value = minutes × 2</span>)
          </p>
        </div>

        {/* Live Current Mirror Value Pill */}
        <div className="card-elevated" style={{ minWidth: 255, padding: '10px 14px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
            <span style={{ fontSize: '0.73rem', textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-muted)', fontWeight: 700 }}>
              Current Mirror Value
            </span>
            <button
              type="button"
              className="btn btn-sm btn-ghost"
              style={{ padding: '2px 6px' }}
              onClick={onGetVerify}
              disabled={busy}
              title="Run GET Camera.Menu.ScreenSaverTime right now"
            >
              <RefreshCw size={13} className={busy ? 'spin' : ''} />
              GET
            </button>
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, marginTop: 4 }}>
            <span style={{ fontSize: '1.35rem', fontWeight: 800, color: 'var(--cyan)' }}>
              {decodedCurrent.label}
            </span>
            <span className="mono" style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
              raw: {currentValue ?? '—'}
            </span>
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: 2 }}>
            {decodedCurrent.detail}
          </div>
        </div>
      </div>

      {/* 5-Minute Increments: 5 min -> 60 min (1 hour) */}
      <div style={{ marginBottom: 18 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 10 }}>
          <div style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-primary)' }}>
            5-Minute Increments (5 min → 60 min / 1 Hour)
          </div>
          <span className="badge badge-cyan">
            Formula: value = minutes × 2 (10 → 120)
          </span>
        </div>

        <div className="increment-grid">
          {FIVE_MIN_INCREMENTS.map((item) => {
            const isSelected = !customRawMode && selectedValue === item.value;
            return (
              <button
                key={item.minutes}
                type="button"
                className={`inc-tile ${isSelected ? 'selected' : ''}`}
                onClick={() => handleSelectFiveMin(item)}
              >
                <span className="inc-tile-main">{item.label}</span>
                <span className="inc-tile-sub">val={item.value} · {item.seconds}s</span>
              </button>
            );
          })}
        </div>

        {/* Synchronized 5-minute step slider */}
        <div
          className="card-elevated"
          style={{ marginTop: 12, display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 14 }}
        >
          <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', minWidth: 115 }}>
            5-Min Step Slider:
          </span>
          <div style={{ flex: 1, minWidth: 200 }}>
            <input
              type="range"
              className="range-slider"
              min={5}
              max={60}
              step={5}
              value={selectedMinutes ?? 30}
              onChange={handleSliderChange}
              aria-label="Screen saver duration in 5-minute increments"
            />
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                fontSize: '0.7rem',
                fontFamily: 'var(--font-mono)',
                color: 'var(--text-muted)',
                marginTop: 2,
              }}
            >
              <span>5m (10)</span>
              <span>15m (30)</span>
              <span>30m (60)</span>
              <span>45m (90)</span>
              <span>60m (120)</span>
            </div>
          </div>
          <span className="badge badge-cyan mono">
            {selectedMinutes ? `${selectedMinutes} min → value=${selectedMinutes * 2}` : 'Preset / Custom'}
          </span>
        </div>
      </div>

      {/* Confirmed Native Firmware Presets */}
      <div style={{ marginBottom: 18 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 10 }}>
          <div style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-primary)' }}>
            Confirmed Native Mirror Presets (Verified on Hardware)
          </div>
          <button
            type="button"
            className="btn btn-sm btn-ghost"
            onClick={() => setCustomRawMode((v) => !v)}
          >
            <Sliders size={13} />
            {customRawMode ? 'Hide Raw Override' : 'Custom Raw Value Override'}
          </button>
        </div>

        <div className="native-preset-grid">
          {NATIVE_SCREENSAVER_PRESETS.map((preset) => {
            const isSelected = !customRawMode && selectedValue === preset.value;
            return (
              <button
                key={preset.value}
                type="button"
                className={`inc-tile ${isSelected ? 'selected-emerald' : ''}`}
                onClick={() => handleSelectNative(preset)}
              >
                <span className="inc-tile-main">{preset.label}</span>
                <span className="inc-tile-sub">val={preset.value} · {preset.sublabel}</span>
              </button>
            );
          })}
        </div>

        {customRawMode && (
          <div className="card-elevated" style={{ marginTop: 12, display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10 }}>
            <label style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-secondary)' }} htmlFor="raw-ss-val">
              Custom Raw Value:
            </label>
            <input
              id="raw-ss-val"
              className="input mono"
              style={{ width: 170 }}
              value={customRawValue}
              onChange={(e) => setCustomRawValue(e.target.value)}
              placeholder="e.g. 8, 60, 120, 30MIN"
            />
            <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
              Useful for testing arbitrary values like <span className="mono">7</span>, <span className="mono">8</span>,{' '}
              <span className="mono">1800</span>, or <span className="mono">30MIN</span> from the probe sweep.
            </span>
          </div>
        )}
      </div>

      {/* Action Buttons */}
      <div
        className="card-elevated"
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 14,
        }}
      >
        <div>
          <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>Selected Target to Apply:</div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, marginTop: 2 }}>
            <span style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--text-primary)' }}>
              {decodedTarget.label}
            </span>
            <span className="mono" style={{ fontSize: '0.82rem', color: 'var(--text-accent-amber)' }}>
              value={activeTargetValue || '(empty)'}
            </span>
            <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
              ({decodedTarget.detail})
            </span>
          </div>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          <button
            type="button"
            className="btn btn-primary"
            disabled={busy || !activeTargetValue}
            onClick={() => onSetAndVerify(activeTargetValue)}
          >
            <ShieldCheck size={16} />
            SET &amp; Verify (GET)
          </button>
          <button
            type="button"
            className="btn btn-amber"
            disabled={busy || !activeTargetValue}
            onClick={() => onSetOnly(activeTargetValue)}
          >
            <Send size={15} />
            SET Only
          </button>
          <button
            type="button"
            className="btn btn-emerald"
            disabled={busy}
            onClick={onGetVerify}
          >
            <RefreshCw size={15} className={busy ? 'spin' : ''} />
            GET to Verify
          </button>
        </div>
      </div>

      {renderVerifyBanner()}

      {/* Exact CGI URL Previews */}
      <div className="grid-2" style={{ marginTop: 14 }}>
        <div>
          <div style={{ fontSize: '0.74rem', fontWeight: 700, color: 'var(--text-accent-amber)', marginBottom: 5, textTransform: 'uppercase' }}>
            SET Command URL
          </div>
          <div className="url-box">
            <span className="url-box-text">{setUrl}</span>
            <div style={{ display: 'flex', gap: 4, flexShrink: 0 }}>
              <button
                type="button"
                className="btn btn-sm btn-ghost"
                onClick={() => copyUrl('set', setUrl)}
                title="Copy SET URL"
              >
                {copiedKey === 'set' ? <Check size={13} color="var(--emerald)" /> : <Copy size={13} />}
              </button>
              <a
                className="btn btn-sm btn-ghost"
                href={setUrl}
                target="_blank"
                rel="noreferrer"
                title="Open SET URL in new browser tab"
              >
                <ExternalLink size={13} />
              </a>
            </div>
          </div>
        </div>

        <div>
          <div style={{ fontSize: '0.74rem', fontWeight: 700, color: 'var(--text-accent-cyan)', marginBottom: 5, textTransform: 'uppercase' }}>
            GET Verify URL
          </div>
          <div className="url-box">
            <span className="url-box-text">{getUrl}</span>
            <div style={{ display: 'flex', gap: 4, flexShrink: 0 }}>
              <button
                type="button"
                className="btn btn-sm btn-ghost"
                onClick={() => copyUrl('get', getUrl)}
                title="Copy GET URL"
              >
                {copiedKey === 'get' ? <Check size={13} color="var(--emerald)" /> : <Copy size={13} />}
              </button>
              <a
                className="btn btn-sm btn-ghost"
                href={getUrl}
                target="_blank"
                rel="noreferrer"
                title="Open GET URL in new browser tab"
              >
                <ExternalLink size={13} />
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Firmware Discovery Note from README */}
      <div className="callout callout-amber" style={{ marginTop: 14 }}>
        <AlertTriangle size={17} style={{ flexShrink: 0, marginTop: 1 }} />
        <div>
          <strong>Firmware Note (from Live Probe):</strong> <span className="mono">Config.cgi</span> echoes{' '}
          <span className="mono">0 OK</span> and stores any value without validation. Values{' '}
          <span className="mono">0</span> (Off) and <span className="mono">1–6</span> (30s–3m) are confirmed on-device.
          In earlier live tests, <span className="mono">value=8</span> and <span className="mono">value=60</span> stayed awake
          past 4 minutes — always confirm actual screen sleep behavior on the mirror after verifying via <span className="mono">GET</span>.
        </div>
      </div>
    </section>
  );
}
