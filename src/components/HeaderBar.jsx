import React, { useState } from 'react';
import {
  Wifi,
  Cpu,
  Radio,
  FlaskConical,
  RefreshCw,
  Copy,
  Check,
  ShieldAlert,
  Sun,
  Moon,
} from 'lucide-react';
import { WIFI_REFERENCE } from '../data/mirrorCatalog';

export default function HeaderBar({
  host,
  onHostChange,
  mode,
  onModeChange,
  theme,
  onToggleTheme,
  connectionState,
  busy,
  onPing,
  onFetchAll,
}) {
  const [copiedField, setCopiedField] = useState(null);

  const copyText = (field, text) => {
    navigator.clipboard?.writeText(text);
    setCopiedField(field);
    setTimeout(() => setCopiedField(null), 1500);
  };

  const renderStatusBadge = () => {
    if (mode === 'simulator') {
      return (
        <span className="badge badge-violet">
          <FlaskConical size={13} />
          Simulator Mode
        </span>
      );
    }
    if (connectionState === 'connected') {
      return (
        <span className="badge badge-emerald">
          <Wifi size={13} />
          Mirror Online
        </span>
      );
    }
    if (connectionState === 'cors-viewer') {
      return (
        <span className="badge badge-amber">
          <ShieldAlert size={13} />
          Reachable (CORS Viewer)
        </span>
      );
    }
    if (connectionState === 'offline') {
      return (
        <span className="badge badge-rose">
          <Wifi size={13} />
          Unreachable
        </span>
      );
    }
    return (
      <span className="badge badge-slate">
        <Radio size={13} />
        Ready to Probe
      </span>
    );
  };

  return (
    <header className="header-bar">
      <div className="header-inner">
        <div className="brand">
          <div className="brand-icon">
            <Cpu size={20} />
          </div>
          <div>
            <h1>Digital Mirror Live Console</h1>
            <div className="brand-sub">
              <span>SigmaStar SSC88XX · LELIAN LL02 · Zero-Backend Frontend</span>
            </div>
          </div>
        </div>

        <div className="header-controls">
          {renderStatusBadge()}

          <div className="segmented-control" role="group" aria-label="Connection mode">
            <button
              type="button"
              className={`segmented-btn ${mode === 'live' ? 'active-live' : ''}`}
              onClick={() => onModeChange('live')}
              title="Send real HTTP CGI requests directly to the digital mirror"
            >
              <Radio size={14} />
              Live Mirror
            </button>
            <button
              type="button"
              className={`segmented-btn ${mode === 'simulator' ? 'active-sim' : ''}`}
              onClick={() => onModeChange('simulator')}
              title="Test offline against the captured mirror_probe_results.txt snapshot"
            >
              <FlaskConical size={14} />
              Simulator
            </button>
          </div>

          <div className="host-input-wrap" title="Mirror IP address or host">
            <span className="host-prefix">http://</span>
            <input
              className="host-input"
              value={host}
              onChange={(e) => onHostChange(e.target.value)}
              placeholder="192.168.43.1"
              aria-label="Mirror IP host"
            />
          </div>

          <button
            type="button"
            className="btn btn-sm"
            onClick={onPing}
            disabled={busy}
            title="Test connectivity by running GET Camera.Menu.ScreenSaverTime"
          >
            <RefreshCw size={14} className={busy ? 'spin' : ''} />
            Ping
          </button>

          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={onFetchAll}
            disabled={busy}
            title="Retrieve all mirror parameters (Camera.Menu.* and hardware ID)"
          >
            <RefreshCw size={14} className={busy ? 'spin' : ''} />
            Retrieve All Info
          </button>

          <button
            type="button"
            className="btn btn-sm"
            onClick={onToggleTheme}
            aria-label={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
            title={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
          >
            {theme === 'light' ? <Moon size={14} /> : <Sun size={14} />}
            {theme === 'light' ? 'Dark' : 'Light'}
          </button>
        </div>
      </div>

      {/* Compact Wi-Fi quick-reference strip */}
      <div style={{ maxWidth: 1360, margin: '0 auto', padding: '0 20px 10px' }}>
        <div className="wifi-banner">
          <div className="wifi-items">
            <span className="wifi-item" style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>
              <Wifi size={14} color="var(--cyan)" />
              Mirror Wi-Fi AP:
            </span>
            <span className="wifi-item">
              <span style={{ color: 'var(--text-muted)' }}>SSID:</span>
              <button
                type="button"
                className="copy-chip"
                onClick={() => copyText('ssid', WIFI_REFERENCE.ssid)}
                title="Copy Wi-Fi SSID"
              >
                {WIFI_REFERENCE.ssid}
                {copiedField === 'ssid' ? <Check size={12} color="var(--emerald)" /> : <Copy size={12} />}
              </button>
            </span>
            <span className="wifi-item">
              <span style={{ color: 'var(--text-muted)' }}>Pass:</span>
              <button
                type="button"
                className="copy-chip"
                onClick={() => copyText('pass', WIFI_REFERENCE.password)}
                title="Copy Wi-Fi Password"
              >
                {WIFI_REFERENCE.password}
                {copiedField === 'pass' ? <Check size={12} color="var(--emerald)" /> : <Copy size={12} />}
              </button>
            </span>
            <span className="wifi-item">
              <span style={{ color: 'var(--text-muted)' }}>CGI:</span>
              <span className="mono" style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                /cgi-bin/Config.cgi
              </span>
            </span>
          </div>
          <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
            SD Backup: <span className="mono">{WIFI_REFERENCE.sdConfigFile}</span>
          </span>
        </div>
      </div>
    </header>
  );
}
