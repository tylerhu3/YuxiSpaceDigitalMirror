import React, { useState } from 'react';
import {
  Eye,
  ExternalLink,
  RefreshCw,
  ClipboardPaste,
  ChevronDown,
  ChevronRight,
  ShieldAlert,
  CheckCircle2,
} from 'lucide-react';
import { buildCgiUrl } from '../services/mirrorClient';

export default function MirrorResponseViewer({
  host,
  frameUrl,
  frameNonce,
  corsDetected,
  onReloadFrame,
  onLoadFrameUrl,
  onImportRawText,
}) {
  const [pasteText, setPasteText] = useState('');
  const [importFeedback, setImportFeedback] = useState(null);
  const [showCorsTip, setShowCorsTip] = useState(false);

  const defaultAllUrl = buildCgiUrl(host, { action: 'get', property: 'Camera.Menu.*' });
  const defaultSsUrl = buildCgiUrl(host, { action: 'get', property: 'Camera.Menu.ScreenSaverTime' });
  const activeUrl = frameUrl || defaultSsUrl;

  const handleImport = () => {
    if (!pasteText.trim()) return;
    const count = onImportRawText(pasteText);
    setImportFeedback(
      count > 0
        ? `Parsed and imported ${count} parameter${count === 1 ? '' : 's'} into the dashboard!`
        : 'No Key=Value lines detected. Paste the full plaintext response from the mirror tab or frame.'
    );
    if (count > 0) {
      setPasteText('');
    }
    setTimeout(() => setImportFeedback(null), 5000);
  };

  return (
    <section className="card" style={{ borderColor: corsDetected ? 'rgba(245, 158, 11, 0.45)' : 'var(--border-subtle)' }}>
      <div className="card-header" style={{ marginBottom: 12 }}>
        <div>
          <h3 className="card-title">
            <Eye size={18} color={corsDetected ? 'var(--amber)' : 'var(--cyan)'} />
            Live Mirror Response Frame &amp; Raw Output Importer (Zero-Backend CORS Helper)
          </h3>
          <p className="card-subtitle">
            Because the mirror&apos;s embedded HTTP server doesn&apos;t send CORS headers, browsers allow{' '}
            <strong>sending</strong> <span className="mono">SET</span> commands via <span className="mono">no-cors</span>,
            and display live <span className="mono">GET</span> responses directly inside this embedded frame without any backend.
          </p>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => onLoadFrameUrl(defaultSsUrl)}
          >
            Load ScreenSaver GET
          </button>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => onLoadFrameUrl(defaultAllUrl)}
          >
            Load Camera.Menu.*
          </button>
          <button
            type="button"
            className="btn btn-sm"
            onClick={onReloadFrame}
            title="Reload embedded response frame"
          >
            <RefreshCw size={13} />
            Reload
          </button>
          <a
            className="btn btn-sm btn-primary"
            href={activeUrl}
            target="_blank"
            rel="noreferrer"
          >
            <ExternalLink size={13} />
            Open in New Tab
          </a>
        </div>
      </div>

      {corsDetected && (
        <div className="callout callout-amber" style={{ marginBottom: 12 }}>
          <ShieldAlert size={17} style={{ flexShrink: 0, marginTop: 1 }} />
          <div>
            <strong>Browser CORS Read-Block Active:</strong> Your mirror at <span className="mono">{host}</span> IS
            reachable! <span className="mono">SET</span> commands were delivered, and the live <span className="mono">GET</span>{' '}
            verification output is shown directly in the frame below.
          </div>
        </div>
      )}

      <div className="grid-2">
        {/* Live Iframe Preview */}
        <div>
          <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: 6 }}>
            Live Frame URL: <span className="mono" style={{ color: 'var(--text-accent-cyan)' }}>{activeUrl}</span>
          </div>
          <iframe
            key={`${activeUrl}::${frameNonce}`}
            src={activeUrl}
            title="Live Digital Mirror CGI Output"
            className="mirror-iframe"
          />
          <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginTop: 5 }}>
            Tip: Click inside the white frame (or click &ldquo;Open in New Tab&rdquo;), press <span className="mono">Ctrl+A</span>{' '}
            then <span className="mono">Ctrl+C</span>, and paste on the right to populate all cards &amp; tables automatically.
          </div>
        </div>

        {/* Paste-to-Parse Drawer */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-secondary)' }}>
            Paste Raw Mirror Output to Populate Dashboard
          </div>
          <textarea
            className="textarea mono"
            style={{ width: '100%', height: 132, resize: 'vertical', fontSize: '0.78rem' }}
            value={pasteText}
            onChange={(e) => setPasteText(e.target.value)}
            placeholder={'Paste plaintext from Camera.Menu.* or single GET here...\nExample:\n0\nOK\nCamera.Menu.ScreenSaverTime=60\nCamera.Menu.Brightness=20'}
          />
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
            <button
              type="button"
              className="btn btn-emerald btn-sm"
              onClick={handleImport}
              disabled={!pasteText.trim()}
            >
              <ClipboardPaste size={14} />
              Parse &amp; Load into Dashboard
            </button>
            <button
              type="button"
              className="btn btn-sm btn-ghost"
              onClick={() => setShowCorsTip((v) => !v)}
            >
              {showCorsTip ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
              Want 100% Auto-Read (No Copy/Paste)?
            </button>
          </div>
          {importFeedback && (
            <div className="callout callout-emerald" style={{ padding: '8px 10px', fontSize: '0.78rem' }}>
              <CheckCircle2 size={15} style={{ flexShrink: 0, marginTop: 1 }} />
              <span>{importFeedback}</span>
            </div>
          )}
        </div>
      </div>

      {showCorsTip && (
        <div className="callout callout-cyan" style={{ marginTop: 12 }}>
          <div style={{ width: '100%' }}>
            <strong>Optional: Launch a dedicated Chrome window with CORS disabled while on the mirror&apos;s offline Wi-Fi</strong>
            <p style={{ margin: '4px 0 8px', fontSize: '0.8rem' }}>
              Since the mirror Wi-Fi has no internet access, running a separate temporary Chrome profile lets this pure-frontend
              React app read every <span className="mono">GET</span> response automatically via <span className="mono">fetch()</span>:
            </p>
            <pre className="log-raw" style={{ margin: 0 }}>
{`start chrome --disable-web-security --user-data-dir="%TEMP%\\mirror-chrome-profile" "file:///PATH_TO/mirror-control/dist/index.html"`}
            </pre>
          </div>
        </div>
      )}
    </section>
  );
}
