import React, { useState } from 'react';
import {
  Terminal,
  Send,
  RefreshCw,
  Copy,
  Check,
  ExternalLink,
  Trash2,
  Download,
  ChevronDown,
  ChevronRight,
  Radar,
} from 'lucide-react';
import {
  ALL_KNOWN_PROPERTIES,
  PROBE_WILDCARD_QUERIES,
  EXTRA_SCREENSAVER_PROBES,
} from '../data/mirrorCatalog';
import { buildCgiUrl } from '../services/mirrorClient';

export default function LiveProbeConsole({
  host,
  busy,
  logs,
  onClearLogs,
  onRunCustomCommand,
  onQuickGet,
  onRunFullProbeSuite,
}) {
  const [action, setAction] = useState('get');
  const [property, setProperty] = useState('Camera.Menu.ScreenSaverTime');
  const [value, setValue] = useState('60');
  const [autoVerify, setAutoVerify] = useState(true);
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [expandedLogs, setExpandedLogs] = useState({});

  const previewUrl = buildCgiUrl(host, {
    action,
    property: property.trim(),
    value: action === 'set' ? value : undefined,
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!property.trim()) return;
    onRunCustomCommand({
      action,
      property: property.trim(),
      value: action === 'set' ? value : undefined,
      autoVerify: action === 'set' && autoVerify,
    });
  };

  const toggleExpand = (id) => {
    setExpandedLogs((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleCopyUrl = () => {
    navigator.clipboard?.writeText(previewUrl);
    setCopiedUrl(true);
    setTimeout(() => setCopiedUrl(false), 1500);
  };

  const handleExportLog = () => {
    const text = logs
      .map((entry) => {
        const header = `[${entry.timestamp}] ${entry.action.toUpperCase()} ${entry.url} -> ${entry.statusLabel} (${entry.durationMs}ms)`;
        const body = entry.raw ? `\n${entry.raw.trim()}` : entry.summary ? `\n${entry.summary}` : '';
        return `${header}${body}`;
      })
      .join('\n\n----------------------------------------\n\n');

    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mirror-probe-log-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Custom SET / GET Command Builder */}
      <div className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">
              <Terminal size={19} color="var(--cyan)" />
              Live Probe — Custom SET &amp; GET Command Builder
            </h2>
            <p className="card-subtitle">
              Send any <span className="mono">Config.cgi</span> <span className="mono">action=get</span> or{' '}
              <span className="mono">action=set</span> request directly from your browser.
            </p>
          </div>
          <button
            type="button"
            className="btn btn-sm"
            onClick={onRunFullProbeSuite}
            disabled={busy}
          >
            <Radar size={14} />
            Run Full Step-1 Probe Suite
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: action === 'set' ? '130px 1fr 200px auto' : '130px 1fr auto',
              gap: 10,
              alignItems: 'end',
            }}
          >
            <div>
              <label
                htmlFor="cgi-action"
                style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: 4, fontWeight: 600 }}
              >
                Action
              </label>
              <select
                id="cgi-action"
                className="select mono"
                style={{ width: '100%' }}
                value={action}
                onChange={(e) => setAction(e.target.value)}
              >
                <option value="get">GET</option>
                <option value="set">SET</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="cgi-property"
                style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: 4, fontWeight: 600 }}
              >
                Property (select known or type any custom key)
              </label>
              <input
                id="cgi-property"
                list="mirror-known-properties"
                className="input mono"
                style={{ width: '100%' }}
                value={property}
                onChange={(e) => setProperty(e.target.value)}
                placeholder="Camera.Menu.ScreenSaverTime or Camera.Menu.*"
              />
              <datalist id="mirror-known-properties">
                {PROBE_WILDCARD_QUERIES.map((q) => (
                  <option key={q.property} value={q.property}>
                    {q.label}
                  </option>
                ))}
                {ALL_KNOWN_PROPERTIES.map((p) => (
                  <option key={p.key} value={p.key}>
                    {p.hint}
                  </option>
                ))}
                {EXTRA_SCREENSAVER_PROBES.map((k) => (
                  <option key={`extra-${k}`} value={k} />
                ))}
              </datalist>
            </div>

            {action === 'set' && (
              <div>
                <label
                  htmlFor="cgi-value"
                  style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: 4, fontWeight: 600 }}
                >
                  Value
                </label>
                <input
                  id="cgi-value"
                  className="input mono"
                  style={{ width: '100%' }}
                  value={value}
                  onChange={(e) => setValue(e.target.value)}
                  placeholder="e.g. 60, 0, 50"
                />
              </div>
            )}

            <button
              type="submit"
              className={`btn ${action === 'set' ? 'btn-amber' : 'btn-primary'}`}
              disabled={busy || !property.trim()}
            >
              {action === 'set' ? <Send size={15} /> : <RefreshCw size={15} className={busy ? 'spin' : ''} />}
              {action === 'set' ? (autoVerify ? 'SET & Verify' : 'Send SET') : 'Send GET'}
            </button>
          </div>

          {action === 'set' && (
            <label
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                fontSize: '0.82rem',
                color: 'var(--text-secondary)',
                cursor: 'pointer',
                width: 'fit-content',
              }}
            >
              <input
                type="checkbox"
                checked={autoVerify}
                onChange={(e) => setAutoVerify(e.target.checked)}
              />
              Automatically follow <span className="mono">SET</span> with a verification{' '}
              <span className="mono">GET</span> after 250ms (matches <span className="mono">probe_mirror.ps1</span>)
            </label>
          )}

          {/* Live URL Preview */}
          <div className="url-box">
            <span className="url-box-text">{previewUrl}</span>
            <div style={{ display: 'flex', gap: 4, flexShrink: 0 }}>
              <button type="button" className="btn btn-sm btn-ghost" onClick={handleCopyUrl} title="Copy URL">
                {copiedUrl ? <Check size={13} color="var(--emerald)" /> : <Copy size={13} />}
              </button>
              <a
                className="btn btn-sm btn-ghost"
                href={previewUrl}
                target="_blank"
                rel="noreferrer"
                title="Open URL directly in new browser tab"
              >
                <ExternalLink size={13} />
              </a>
            </div>
          </div>
        </form>

        {/* Quick Live Probe Presets (from probe_mirror.ps1 Step 1) */}
        <div style={{ marginTop: 18 }}>
          <div style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: 8 }}>
            Quick Probe Queries (from <span className="mono">probe_mirror.ps1</span> Step 1)
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }}>
            {PROBE_WILDCARD_QUERIES.map((q) => (
              <button
                key={q.property}
                type="button"
                className="btn btn-sm"
                disabled={busy}
                title={q.note}
                onClick={() => {
                  setAction('get');
                  setProperty(q.property);
                  onQuickGet(q.property);
                }}
              >
                <span className="mono" style={{ color: 'var(--text-accent-cyan)' }}>GET</span>
                <span className="mono">{q.property}</span>
              </button>
            ))}
          </div>
        </div>

        <div style={{ marginTop: 12 }}>
          <div style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: 8 }}>
            Screensaver &amp; Power-Related Property Probes
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }}>
            {EXTRA_SCREENSAVER_PROBES.map((key) => (
              <button
                key={key}
                type="button"
                className="btn btn-sm"
                disabled={busy}
                onClick={() => {
                  setAction('get');
                  setProperty(key);
                  onQuickGet(key);
                }}
              >
                <span className="mono" style={{ color: 'var(--text-accent-cyan)' }}>GET</span>
                <span className="mono">{key.replace('Camera.Menu.', '')}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Live Command & Response Log */}
      <div className="card">
        <div className="card-header" style={{ marginBottom: 12 }}>
          <div>
            <h3 className="card-title">
              Command &amp; Probe History
              <span className="badge badge-slate mono">{logs.length}</span>
            </h3>
            <p className="card-subtitle">
              Chronological log of every <span className="mono">GET</span>, <span className="mono">SET</span>, and verification response this session.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              type="button"
              className="btn btn-sm"
              onClick={handleExportLog}
              disabled={logs.length === 0}
            >
              <Download size={13} />
              Export Log (.txt)
            </button>
            <button
              type="button"
              className="btn btn-sm"
              onClick={onClearLogs}
              disabled={logs.length === 0}
            >
              <Trash2 size={13} />
              Clear
            </button>
          </div>
        </div>

        {logs.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '26px 12px', color: 'var(--text-muted)', fontSize: '0.86rem' }}>
            No commands sent yet. Run any GET, SET, or Retrieve All Info action to inspect traffic here.
          </div>
        ) : (
          <div className="log-list">
            {logs.map((entry) => {
              const isExpanded = !!expandedLogs[entry.id];
              const actionBadgeClass =
                entry.action === 'set'
                  ? 'badge-amber'
                  : entry.isVerify
                  ? 'badge-emerald'
                  : 'badge-cyan';

              const statusBadgeClass =
                entry.statusKind === 'ok'
                  ? 'badge-emerald'
                  : entry.statusKind === 'cors'
                  ? 'badge-amber'
                  : 'badge-rose';

              return (
                <div key={entry.id} className="log-item">
                  <div
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 8,
                    }}
                  >
                    <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
                      <span className="mono" style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}>
                        {entry.timestamp}
                      </span>
                      <span className={`badge ${actionBadgeClass} mono`}>
                        {entry.isVerify ? 'VERIFY GET' : entry.action.toUpperCase()}
                      </span>
                      <span className={`badge ${statusBadgeClass} mono`}>
                        {entry.statusLabel}
                      </span>
                      <span className="mono" style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                        {entry.durationMs}ms · {entry.transport}
                      </span>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <a
                        className="btn btn-sm btn-ghost"
                        href={entry.url}
                        target="_blank"
                        rel="noreferrer"
                        title="Open exact URL in browser tab"
                      >
                        <ExternalLink size={12} />
                      </a>
                      {entry.raw && (
                        <button
                          type="button"
                          className="btn btn-sm btn-ghost"
                          onClick={() => toggleExpand(entry.id)}
                        >
                          {isExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                          Raw
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="mono" style={{ fontSize: '0.78rem', color: 'var(--text-code)', marginTop: 6, wordBreak: 'break-all' }}>
                    {entry.url}
                  </div>

                  {entry.summary && (
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: 4 }}>
                      {entry.summary}
                    </div>
                  )}

                  {isExpanded && entry.raw && (
                    <pre className="log-raw">{entry.raw}</pre>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
