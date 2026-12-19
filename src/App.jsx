import React, { useState, useCallback, useEffect } from 'react';
import { Clock, Cpu, Terminal, Eye } from 'lucide-react';
import HeaderBar from './components/HeaderBar';
import ScreenSaverPanel from './components/ScreenSaverPanel';
import DeviceInfoPanel from './components/DeviceInfoPanel';
import LiveProbeConsole from './components/LiveProbeConsole';
import MirrorResponseViewer from './components/MirrorResponseViewer';
import {
  DEFAULT_HOST,
  PROBE_WILDCARD_QUERIES,
  EXTRA_SCREENSAVER_PROBES,
} from './data/mirrorCatalog';
import {
  executeMirrorCommand,
  buildCgiUrl,
  parseCgiResponse,
} from './services/mirrorClient';

function nowTime() {
  return new Date().toLocaleTimeString([], {
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

const THEME_STORAGE_KEY = 'mirror-console-theme';

function getInitialTheme() {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'light' || saved === 'dark') {
      return saved;
    }
  } catch {
    // Ignore storage access errors (e.g., restricted file:// origins)
  }
  return 'light';
}

export default function App() {
  const [theme, setTheme] = useState(getInitialTheme);
  const [host, setHost] = useState(DEFAULT_HOST);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage access errors
    }
  }, [theme]);

  const handleToggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  }, []);
  const [mode, setMode] = useState('live'); // 'live' | 'simulator'
  const [activeTab, setActiveTab] = useState('screensaver'); // 'screensaver' | 'info' | 'probe'
  const [connectionState, setConnectionState] = useState('idle'); // 'idle' | 'connected' | 'cors-viewer' | 'offline'
  const [busy, setBusy] = useState(false);

  const [properties, setProperties] = useState({});
  const [lastFetchedAt, setLastFetchedAt] = useState(null);
  const [lastScreenSaverVerify, setLastScreenSaverVerify] = useState(null);
  const [logs, setLogs] = useState([]);

  // Live iframe CORS fallback state
  const [corsDetected, setCorsDetected] = useState(false);
  const [showResponseViewer, setShowResponseViewer] = useState(false);
  const [frameUrl, setFrameUrl] = useState('');
  const [frameNonce, setFrameNonce] = useState(0);

  const appendLog = useCallback((result, { isVerify = false } = {}) => {
    const parsedCount = Object.keys(result.parsed?.properties || {}).length;
    let statusKind = 'err';
    let statusLabel = result.httpStatus ? `HTTP ${result.httpStatus}` : 'ERROR';
    let summary = result.error || '';

    if (result.corsBlocked) {
      statusKind = 'cors';
      statusLabel = result.action === 'set' ? 'SENT (NO-CORS)' : 'CORS VIEWER';
      summary = result.notice || '';
    } else if (result.ok) {
      statusKind = 'ok';
      statusLabel = `200 OK`;
      if (result.action === 'set') {
        summary = `Mirror acknowledged SET ${result.property}=${result.value}`;
      } else if (parsedCount === 1) {
        const [k, v] = Object.entries(result.parsed.properties)[0];
        summary = `${k}=${v === '' ? '(empty)' : v}`;
      } else if (parsedCount > 1) {
        summary = `Parsed ${parsedCount} properties`;
      } else {
        summary = 'Returned 0 OK (empty body)';
      }
    }

    setLogs((prev) => [
      {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        timestamp: nowTime(),
        action: result.action,
        isVerify,
        url: result.url,
        transport: result.transport,
        durationMs: result.durationMs,
        statusKind,
        statusLabel,
        summary,
        raw: result.raw || '',
      },
      ...prev.slice(0, 149),
    ]);
  }, []);

  const mergeParsedProperties = useCallback((parsedProps) => {
    if (!parsedProps || Object.keys(parsedProps).length === 0) return;
    setProperties((prev) => ({ ...prev, ...parsedProps }));
    setLastFetchedAt(nowTime());
  }, []);

  const triggerFrameView = useCallback((url) => {
    setFrameUrl(url);
    setFrameNonce((n) => n + 1);
    setShowResponseViewer(true);
  }, []);

  const runCommand = useCallback(
    async ({ action, property, value, isVerify = false, skipBusy = false }) => {
      if (!skipBusy) setBusy(true);
      try {
        const res = await executeMirrorCommand({
          host,
          action,
          property,
          value,
          mode,
        });

        appendLog(res, { isVerify });

        if (mode === 'live') {
          if (res.corsBlocked) {
            setCorsDetected(true);
            setConnectionState('cors-viewer');
            if (action === 'get') {
              triggerFrameView(res.url);
            }
          } else if (res.ok) {
            setCorsDetected(false);
            setConnectionState('connected');
          } else {
            setConnectionState('offline');
          }
        }

        if (res.ok && !res.corsBlocked && res.parsed?.properties) {
          mergeParsedProperties(res.parsed.properties);
        }

        return res;
      } finally {
        if (!skipBusy) setBusy(false);
      }
    },
    [host, mode, appendLog, mergeParsedProperties, triggerFrameView]
  );

  // Switch between Live Mirror and Offline Simulator cleanly
  const handleModeChange = (nextMode) => {
    setMode(nextMode);
    if (nextMode === 'simulator') {
      setCorsDetected(false);
      setConnectionState('idle');
    } else {
      setConnectionState('idle');
    }
  };

  // Ping connectivity using ScreenSaverTime GET (same as probe_mirror.ps1 Step 0)
  const handlePing = async () => {
    const res = await runCommand({
      action: 'get',
      property: 'Camera.Menu.ScreenSaverTime',
    });
    if (res.ok && !res.corsBlocked) {
      setLastScreenSaverVerify({
        status: 'get-only',
        returnedValue: res.parsed.properties['Camera.Menu.ScreenSaverTime'],
        timestamp: nowTime(),
      });
    } else if (res.corsBlocked) {
      setLastScreenSaverVerify({
        status: 'cors-iframe',
        timestamp: nowTime(),
      });
    } else {
      setLastScreenSaverVerify({
        status: 'error',
        message: res.error || 'Could not reach mirror.',
        timestamp: nowTime(),
      });
    }
  };

  // Retrieve ALL relevant mirror information (Camera.Menu.* + *)
  const handleFetchAll = async () => {
    setBusy(true);
    try {
      const menuRes = await runCommand({
        action: 'get',
        property: 'Camera.Menu.*',
        skipBusy: true,
      });

      if (menuRes.corsBlocked) {
        triggerFrameView(menuRes.url);
        return;
      }

      if (menuRes.ok) {
        await runCommand({
          action: 'get',
          property: '*',
          skipBusy: true,
        });
      }
    } finally {
      setBusy(false);
    }
  };

  // Run the full Step 1 read-only probe suite from probe_mirror.ps1
  const handleRunFullProbeSuite = async () => {
    setBusy(true);
    try {
      const allQueries = [
        ...PROBE_WILDCARD_QUERIES.map((q) => q.property),
        ...EXTRA_SCREENSAVER_PROBES,
      ];
      for (const prop of allQueries) {
        const res = await runCommand({
          action: 'get',
          property: prop,
          skipBusy: true,
        });
        if (!res.ok && !res.corsBlocked) {
          // Mirror unreachable; stop early
          break;
        }
        if (res.corsBlocked && prop === 'Camera.Menu.*') {
          triggerFrameView(res.url);
          break;
        }
      }
    } finally {
      setBusy(false);
    }
  };

  // Screen Saver: SET only
  const handleScreenSaverSetOnly = async (val) => {
    const res = await runCommand({
      action: 'set',
      property: 'Camera.Menu.ScreenSaverTime',
      value: val,
    });
    if (res.corsBlocked) {
      const verifyUrl = buildCgiUrl(host, {
        action: 'get',
        property: 'Camera.Menu.ScreenSaverTime',
      });
      triggerFrameView(verifyUrl);
      setLastScreenSaverVerify({
        status: 'cors-iframe',
        timestamp: nowTime(),
      });
    } else if (!res.ok) {
      setLastScreenSaverVerify({
        status: 'error',
        message: res.error || 'SET command failed.',
        timestamp: nowTime(),
      });
    }
  };

  // Screen Saver: SET followed by automatic GET verification (250ms delay like probe_mirror.ps1)
  const handleScreenSaverSetAndVerify = async (val) => {
    setBusy(true);
    try {
      const setRes = await runCommand({
        action: 'set',
        property: 'Camera.Menu.ScreenSaverTime',
        value: val,
        skipBusy: true,
      });

      if (!setRes.ok && !setRes.corsBlocked) {
        setLastScreenSaverVerify({
          status: 'error',
          message: setRes.error || 'SET failed before verification.',
          timestamp: nowTime(),
        });
        return;
      }

      await new Promise((r) => setTimeout(r, 250));

      const getRes = await runCommand({
        action: 'get',
        property: 'Camera.Menu.ScreenSaverTime',
        isVerify: true,
        skipBusy: true,
      });

      if (getRes.corsBlocked) {
        triggerFrameView(getRes.url);
        setLastScreenSaverVerify({
          status: 'cors-iframe',
          timestamp: nowTime(),
        });
        return;
      }

      if (!getRes.ok) {
        setLastScreenSaverVerify({
          status: 'error',
          message: getRes.error || 'GET verification failed.',
          timestamp: nowTime(),
        });
        return;
      }

      const returnedVal = getRes.parsed.properties['Camera.Menu.ScreenSaverTime'];
      setLastScreenSaverVerify({
        status: String(returnedVal) === String(val) ? 'verified' : 'mismatch',
        expectedValue: String(val),
        returnedValue: returnedVal,
        timestamp: nowTime(),
      });
    } finally {
      setBusy(false);
    }
  };

  // Generic SET + GET verify for any property (used by DeviceInfoPanel & LiveProbeConsole)
  const handleSetAndVerifyProperty = async (prop, val) => {
    setBusy(true);
    try {
      const setRes = await runCommand({
        action: 'set',
        property: prop,
        value: val,
        skipBusy: true,
      });
      if (!setRes.ok && !setRes.corsBlocked) return;

      await new Promise((r) => setTimeout(r, 250));
      const getRes = await runCommand({
        action: 'get',
        property: prop,
        isVerify: true,
        skipBusy: true,
      });

      if (prop === 'Camera.Menu.ScreenSaverTime') {
        if (getRes.corsBlocked) {
          setLastScreenSaverVerify({ status: 'cors-iframe', timestamp: nowTime() });
        } else if (getRes.ok) {
          const ret = getRes.parsed.properties[prop];
          setLastScreenSaverVerify({
            status: String(ret) === String(val) ? 'verified' : 'mismatch',
            expectedValue: String(val),
            returnedValue: ret,
            timestamp: nowTime(),
          });
        }
      }
    } finally {
      setBusy(false);
    }
  };

  const handleCustomCommand = async ({ action, property, value, autoVerify }) => {
    if (action === 'set' && autoVerify) {
      await handleSetAndVerifyProperty(property, value);
    } else {
      await runCommand({ action, property, value });
    }
  };

  // Manual raw text paste parser for CORS-blocked environments
  const handleImportRawText = (rawText) => {
    const parsed = parseCgiResponse(rawText);
    const count = Object.keys(parsed.properties).length;
    if (count > 0) {
      mergeParsedProperties(parsed.properties);
    }
    return count;
  };

  const paramCount = Object.keys(properties).length;

  return (
    <div className="app-shell">
      <HeaderBar
        host={host}
        onHostChange={setHost}
        mode={mode}
        onModeChange={handleModeChange}
        theme={theme}
        onToggleTheme={handleToggleTheme}
        connectionState={connectionState}
        busy={busy}
        onPing={handlePing}
        onFetchAll={handleFetchAll}
      />

      <main className="main-container">
        {/* Primary Navigation Tabs */}
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
          <nav className="nav-tabs" style={{ borderBottom: 'none', paddingBottom: 0 }}>
            <button
              type="button"
              className={`nav-tab ${activeTab === 'screensaver' ? 'active' : ''}`}
              onClick={() => setActiveTab('screensaver')}
            >
              <Clock size={16} />
              Screen Saver (5m–60m)
            </button>
            <button
              type="button"
              className={`nav-tab ${activeTab === 'info' ? 'active' : ''}`}
              onClick={() => setActiveTab('info')}
            >
              <Cpu size={16} />
              All Mirror Info
              {paramCount > 0 && <span className="tab-count">{paramCount}</span>}
            </button>
            <button
              type="button"
              className={`nav-tab ${activeTab === 'probe' ? 'active' : ''}`}
              onClick={() => setActiveTab('probe')}
            >
              <Terminal size={16} />
              Live Probe (SET / GET)
              {logs.length > 0 && <span className="tab-count">{logs.length}</span>}
            </button>
          </nav>

          <button
            type="button"
            className={`btn btn-sm ${showResponseViewer || corsDetected ? 'btn-amber' : ''}`}
            onClick={() => setShowResponseViewer((v) => !v)}
          >
            <Eye size={14} />
            {showResponseViewer ? 'Hide Live Frame Viewer' : 'Live Frame / Raw Importer'}
          </button>
        </div>

        {/* Active View */}
        {activeTab === 'screensaver' && (
          <ScreenSaverPanel
            host={host}
            currentValue={properties['Camera.Menu.ScreenSaverTime']}
            lastVerifyResult={lastScreenSaverVerify}
            busy={busy}
            onSetOnly={handleScreenSaverSetOnly}
            onSetAndVerify={handleScreenSaverSetAndVerify}
            onGetVerify={handlePing}
          />
        )}

        {activeTab === 'info' && (
          <DeviceInfoPanel
            properties={properties}
            lastFetchedAt={lastFetchedAt}
            busy={busy}
            onFetchAll={handleFetchAll}
            onRunFullProbeSuite={handleRunFullProbeSuite}
            onGetProperty={(prop) => runCommand({ action: 'get', property: prop })}
            onSetAndVerifyProperty={handleSetAndVerifyProperty}
          />
        )}

        {activeTab === 'probe' && (
          <LiveProbeConsole
            host={host}
            busy={busy}
            logs={logs}
            onClearLogs={() => setLogs([])}
            onRunCustomCommand={handleCustomCommand}
            onQuickGet={(prop) => runCommand({ action: 'get', property: prop })}
            onRunFullProbeSuite={handleRunFullProbeSuite}
          />
        )}

        {/* Zero-Backend CORS Fallback Live Frame & Raw Paste Importer */}
        {(showResponseViewer || corsDetected) && (
          <MirrorResponseViewer
            host={host}
            frameUrl={frameUrl}
            frameNonce={frameNonce}
            corsDetected={corsDetected}
            onReloadFrame={() => setFrameNonce((n) => n + 1)}
            onLoadFrameUrl={(url) => triggerFrameView(url)}
            onImportRawText={handleImportRawText}
          />
        )}
      </main>

      <footer className="footer-bar">
        Pure Client-Side React Application · Zero Backend · Works 100% Offline While Connected to{' '}
        <span className="mono">YUXI SPACE_AP_d1fb58_3627 (192.168.43.1)</span>
      </footer>
    </div>
  );
}
