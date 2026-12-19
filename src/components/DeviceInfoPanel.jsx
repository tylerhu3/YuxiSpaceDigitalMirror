import React, { useMemo, useState } from 'react';
import {
  Cpu,
  Monitor,
  Video,
  Volume2,
  RefreshCw,
  Download,
  Search,
  Edit3,
  Check,
  X,
  Radar,
  Sun,
} from 'lucide-react';
import {
  PROPERTY_CATEGORIES,
  ALL_KNOWN_PROPERTIES,
  decodeScreenSaverValue,
  parseHardwareId,
} from '../data/mirrorCatalog';

export default function DeviceInfoPanel({
  properties,
  lastFetchedAt,
  busy,
  onFetchAll,
  onRunFullProbeSuite,
  onGetProperty,
  onSetAndVerifyProperty,
}) {
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [editingKey, setEditingKey] = useState(null);
  const [editDraft, setEditDraft] = useState('');
  const [brightnessDraft, setBrightnessDraft] = useState(null);

  const hw = useMemo(() => parseHardwareId(properties['Camera.Menu.8567']), [properties]);
  const ssDecoded = useMemo(
    () => decodeScreenSaverValue(properties['Camera.Menu.ScreenSaverTime']),
    [properties]
  );

  const knownKeysSet = useMemo(
    () => new Set(ALL_KNOWN_PROPERTIES.map((p) => p.key)),
    []
  );

  // Build unified list including any unexpected properties returned by the mirror
  const tableRows = useMemo(() => {
    const extraKeys = Object.keys(properties)
      .filter((k) => !knownKeysSet.has(k))
      .sort()
      .map((key) => ({
        key,
        hint: 'Discovered live from mirror',
        editable: true,
        categoryId: 'other',
        categoryTitle: 'Other / Discovered',
      }));

    const combined = [...ALL_KNOWN_PROPERTIES, ...extraKeys];
    const q = searchQuery.trim().toLowerCase();

    return combined.filter((item) => {
      if (selectedCategory !== 'all' && item.categoryId !== selectedCategory) {
        return false;
      }
      if (!q) return true;
      const val = String(properties[item.key] ?? '').toLowerCase();
      return (
        item.key.toLowerCase().includes(q) ||
        item.hint.toLowerCase().includes(q) ||
        val.includes(q)
      );
    });
  }, [properties, knownKeysSet, selectedCategory, searchQuery]);

  const populatedCount = Object.keys(properties).length;

  const currentBrightness =
    brightnessDraft !== null
      ? brightnessDraft
      : Number(properties['Camera.Menu.Brightness'] ?? 20);

  const handleStartEdit = (key) => {
    setEditingKey(key);
    setEditDraft(properties[key] ?? '');
  };

  const handleSaveEdit = async (key) => {
    await onSetAndVerifyProperty(key, editDraft);
    setEditingKey(null);
  };

  const handleExportSnapshot = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      parameterCount: Object.keys(properties).length,
      hardwareDecoded: hw,
      screenSaverDecoded: ssDecoded,
      properties,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `digital-mirror-snapshot-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Top Action Bar */}
      <div className="card">
        <div className="card-header" style={{ marginBottom: 14 }}>
          <div>
            <h2 className="card-title">
              <Cpu size={19} color="var(--cyan)" />
              Digital Mirror Device Information &amp; All Parameters
            </h2>
            <p className="card-subtitle">
              Queries <span className="mono">Camera.Menu.*</span> (returns Menu, Operator &amp; Preview keys in one call) and{' '}
              <span className="mono">*</span> (hardware ID).{' '}
              {lastFetchedAt ? (
                <span>
                  Last synced: <strong>{lastFetchedAt}</strong> ({populatedCount} keys loaded)
                </span>
              ) : (
                <span>Click &ldquo;Retrieve All Mirror Info&rdquo; to pull live data.</span>
              )}
            </p>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            <button
              type="button"
              className="btn btn-primary"
              onClick={onFetchAll}
              disabled={busy}
            >
              <RefreshCw size={15} className={busy ? 'spin' : ''} />
              Retrieve All Mirror Info
            </button>
            <button
              type="button"
              className="btn"
              onClick={onRunFullProbeSuite}
              disabled={busy}
              title="Runs all Step 1 read-only namespace & hidden screensaver probes from probe_mirror.ps1"
            >
              <Radar size={15} />
              Run Full Probe Suite
            </button>
            <button
              type="button"
              className="btn"
              onClick={handleExportSnapshot}
              disabled={populatedCount === 0}
              title="Download all retrieved parameters as JSON"
            >
              <Download size={15} />
              Export JSON
            </button>
          </div>
        </div>

        {/* 4 Telemetry Summary Cards */}
        <div className="grid-4">
          <div className="card-elevated">
            <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontWeight: 700, fontSize: '0.86rem', marginBottom: 10, color: 'var(--text-accent-cyan)' }}>
              <Cpu size={15} />
              Hardware &amp; Firmware
            </div>
            <div className="kv-list">
              <div className="kv-row">
                <span className="kv-key">Firmware</span>
                <span className="kv-val">{properties['Camera.Menu.FWversion'] || '—'}</span>
              </div>
              <div className="kv-row">
                <span className="kv-key">OEM / SP</span>
                <span className="kv-val">{properties['Camera.Menu.sp'] || '—'}</span>
              </div>
              <div className="kv-row">
                <span className="kv-key">Platform / SoC</span>
                <span className="kv-val">{hw ? `${hw.soc} (${hw.model})` : '—'}</span>
              </div>
              <div className="kv-row">
                <span className="kv-key">MAC Address</span>
                <span className="kv-val">{hw?.mac || '—'}</span>
              </div>
              <div className="kv-row">
                <span className="kv-key">Capability</span>
                <span className="kv-val">{properties['Camera.Menu.DeviceCapability'] || '—'}</span>
              </div>
            </div>
          </div>

          <div className="card-elevated">
            <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontWeight: 700, fontSize: '0.86rem', marginBottom: 10, color: 'var(--text-accent-amber)' }}>
              <Monitor size={15} />
              Display &amp; Panel
            </div>
            <div className="kv-list">
              <div className="kv-row">
                <span className="kv-key">Screensaver</span>
                <span className="kv-val" style={{ color: 'var(--text-accent-cyan)' }}>
                  {ssDecoded.label} ({properties['Camera.Menu.ScreenSaverTime'] ?? '—'})
                </span>
              </div>
              <div className="kv-row">
                <span className="kv-key">Brightness</span>
                <span className="kv-val">{properties['Camera.Menu.Brightness'] ?? '—'} / 100</span>
              </div>
              <div className="kv-row">
                <span className="kv-key">Auto Brightness</span>
                <span className="kv-val">{properties['Camera.Menu.AUTO_BRIGHTNESS_ENABLE'] === '1' ? 'ON (1)' : properties['Camera.Menu.AUTO_BRIGHTNESS_ENABLE'] ?? '—'}</span>
              </div>
              <div className="kv-row">
                <span className="kv-key">Display Mode</span>
                <span className="kv-val">
                  Mode {properties['Camera.Operator.DisPlayMode'] ?? '—'} · Half {properties['Camera.Operator.HalfDisPlayMode'] ?? '—'}
                </span>
              </div>
              <div className="kv-row">
                <span className="kv-key">Camera Y2 / Flip</span>
                <span className="kv-val">
                  Y={properties['Camera.Operator.CameraMove_Y2'] ?? '—'} · H0={properties['Camera.Operator.VideoMirror_H0'] ?? '—'}
                </span>
              </div>
            </div>
          </div>

          <div className="card-elevated">
            <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontWeight: 700, fontSize: '0.86rem', marginBottom: 10, color: 'var(--text-accent-emerald)' }}>
              <Video size={15} />
              Recording &amp; Storage
            </div>
            <div className="kv-list">
              <div className="kv-row">
                <span className="kv-key">SD Card (SD0)</span>
                <span className="kv-val">{properties['Camera.Menu.SD0'] || '—'}</span>
              </div>
              <div className="kv-row">
                <span className="kv-key">Video Res</span>
                <span className="kv-val">{properties['Camera.Menu.VideoRes'] || '—'}</span>
              </div>
              <div className="kv-row">
                <span className="kv-key">Looping Clip</span>
                <span className="kv-val">{properties['Camera.Menu.LoopingVideo'] || '—'}</span>
              </div>
              <div className="kv-row">
                <span className="kv-key">Flicker / Timelapse</span>
                <span className="kv-val">
                  {properties['Camera.Menu.Flicker'] || '—'} · {properties['Camera.Menu.TimelapseTime'] || '—'}
                </span>
              </div>
              <div className="kv-row">
                <span className="kv-key">Rear Camera</span>
                <span className="kv-val">{properties['Camera.Menu.RearStarus'] || '—'}</span>
              </div>
            </div>
          </div>

          <div className="card-elevated">
            <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontWeight: 700, fontSize: '0.86rem', marginBottom: 10, color: 'var(--text-accent-violet)' }}>
              <Volume2 size={15} />
              Audio, Wi-Fi &amp; Stream
            </div>
            <div className="kv-list">
              <div className="kv-row">
                <span className="kv-key">Wi-Fi State</span>
                <span className="kv-val">{properties['Camera.Menu.WiFi'] || '—'}</span>
              </div>
              <div className="kv-row">
                <span className="kv-key">Sound Record</span>
                <span className="kv-val">{properties['Camera.Menu.SoundRecord'] || '—'}</span>
              </div>
              <div className="kv-row">
                <span className="kv-key">Voice Control</span>
                <span className="kv-val">{properties['Camera.Menu.VoiceControl'] || '—'}</span>
              </div>
              <div className="kv-row">
                <span className="kv-key">Mic Sensitivity</span>
                <span className="kv-val">{properties['Camera.Menu.MicSens'] ?? '—'}</span>
              </div>
              <div className="kv-row">
                <span className="kv-key">Preview / RTSP</span>
                <span className="kv-val">
                  {properties['Camera.Preview.Source.1.Camid'] || '—'} · av={properties['Camera.Preview.RTSP.av'] ?? '—'}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Quick Brightness Control (example from README) */}
        <div
          className="card-elevated"
          style={{
            marginTop: 14,
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 185 }}>
            <Sun size={16} color="var(--amber)" />
            <span style={{ fontSize: '0.84rem', fontWeight: 700 }}>Quick Brightness</span>
            <span className="badge badge-amber mono">{currentBrightness}</span>
          </div>
          <div style={{ flex: 1, minWidth: 180 }}>
            <input
              type="range"
              className="range-slider"
              min={0}
              max={100}
              step={5}
              value={Number.isNaN(currentBrightness) ? 20 : currentBrightness}
              onChange={(e) => setBrightnessDraft(Number(e.target.value))}
              aria-label="Mirror screen brightness"
            />
          </div>
          <button
            type="button"
            className="btn btn-sm btn-amber"
            disabled={busy}
            onClick={async () => {
              await onSetAndVerifyProperty('Camera.Menu.Brightness', String(currentBrightness));
              setBrightnessDraft(null);
            }}
          >
            SET &amp; Verify Brightness
          </button>
        </div>
      </div>

      {/* Full Searchable & Inline-Editable Parameter Table */}
      <div className="card">
        <div className="card-header" style={{ marginBottom: 12 }}>
          <div className="pill-tabs">
            <button
              type="button"
              className={`pill-tab ${selectedCategory === 'all' ? 'active' : ''}`}
              onClick={() => setSelectedCategory('all')}
            >
              All Properties ({ALL_KNOWN_PROPERTIES.length})
            </button>
            {PROPERTY_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                className={`pill-tab ${selectedCategory === cat.id ? 'active' : ''}`}
                onClick={() => setSelectedCategory(cat.id)}
              >
                {cat.title}
              </button>
            ))}
          </div>

          <div style={{ position: 'relative', minWidth: 230 }}>
            <Search
              size={14}
              style={{
                position: 'absolute',
                left: 10,
                top: '50%',
                transform: 'translateY(-50%)',
                color: 'var(--text-muted)',
              }}
            />
            <input
              className="input"
              style={{ paddingLeft: 32, width: '100%' }}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter key, value, or hint..."
              aria-label="Filter mirror parameters"
            />
          </div>
        </div>

        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th style={{ width: '32%' }}>Property Key</th>
                <th style={{ width: '22%' }}>Current Value</th>
                <th style={{ width: '28%' }}>Notes / Meaning</th>
                <th style={{ width: '18%', textAlign: 'right' }}>Live Actions</th>
              </tr>
            </thead>
            <tbody>
              {tableRows.map((item) => {
                const val = properties[item.key];
                const isEditing = editingKey === item.key;

                return (
                  <tr key={item.key}>
                    <td>
                      <div className="mono" style={{ fontWeight: 600, color: 'var(--text-primary)', fontSize: '0.81rem' }}>
                        {item.key}
                      </div>
                      <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                        {item.categoryTitle}
                      </div>
                    </td>
                    <td>
                      {isEditing ? (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <input
                            className="input mono"
                            style={{ padding: '4px 8px', width: 130, fontSize: '0.8rem' }}
                            value={editDraft}
                            onChange={(e) => setEditDraft(e.target.value)}
                            autoFocus
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') handleSaveEdit(item.key);
                              if (e.key === 'Escape') setEditingKey(null);
                            }}
                          />
                          <button
                            type="button"
                            className="btn btn-sm btn-emerald"
                            onClick={() => handleSaveEdit(item.key)}
                            disabled={busy}
                            title="SET and verify with GET"
                          >
                            <Check size={13} />
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm btn-ghost"
                            onClick={() => setEditingKey(null)}
                            title="Cancel"
                          >
                            <X size={13} />
                          </button>
                        </div>
                      ) : (
                        <span
                          className="mono"
                          style={{
                            color: val !== undefined && val !== '' ? 'var(--text-accent-cyan)' : 'var(--text-muted)',
                            fontWeight: 600,
                            wordBreak: 'break-all',
                          }}
                        >
                          {val !== undefined ? (val === '' ? '(empty)' : val) : '—'}
                        </span>
                      )}
                    </td>
                    <td style={{ color: 'var(--text-secondary)', fontSize: '0.79rem' }}>
                      {item.hint}
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'inline-flex', gap: 6 }}>
                        <button
                          type="button"
                          className="btn btn-sm"
                          onClick={() => onGetProperty(item.key)}
                          disabled={busy}
                          title={`GET ${item.key}`}
                        >
                          GET
                        </button>
                        {item.editable && !isEditing && (
                          <button
                            type="button"
                            className="btn btn-sm btn-amber"
                            onClick={() => handleStartEdit(item.key)}
                            disabled={busy}
                            title={`SET ${item.key}`}
                          >
                            <Edit3 size={12} />
                            SET
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
              {tableRows.length === 0 && (
                <tr>
                  <td colSpan={4} style={{ textAlign: 'center', padding: 24, color: 'var(--text-muted)' }}>
                    No properties match &ldquo;{searchQuery}&rdquo;.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
