import { useState } from 'react';
import type { RouteResult } from '../utils/routeEngine';
import { PRESET_ROUTES } from '../utils/routeEngine';

interface HyperlapseHUDProps {
  speed: number;
  routeResult: RouteResult | null;
  currentPointIndex: number;
  isLoadingRoute: boolean;
  onSearchRoute: (origin: string, destination: string) => void;
}

export default function HyperlapseHUD({
  speed,
  routeResult,
  currentPointIndex,
  isLoadingRoute,
  onSearchRoute,
}: HyperlapseHUDProps) {
  const [originInput, setOriginInput] = useState('Shibuya Station, Tokyo');
  const [destInput, setDestInput] = useState('Tokyo Tower, Tokyo');

  const speedKmh = Math.abs(Math.round(speed));

  const totalPoints = routeResult?.points.length || 1;
  const progressPercent = Math.min(100, Math.round((currentPointIndex / Math.max(1, totalPoints - 1)) * 100));

  const currentDistKm = ((routeResult?.points[currentPointIndex]?.distanceFromStart || 0) / 1000).toFixed(1);
  const totalDistKm = ((routeResult?.totalDistanceMeters || 0) / 1000).toFixed(1);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (originInput.trim() && destInput.trim()) {
      onSearchRoute(originInput, destInput);
    }
  };

  const handleSelectPreset = (preset: typeof PRESET_ROUTES[0]) => {
    setOriginInput(preset.origin);
    setDestInput(preset.destination);
    onSearchRoute(preset.origin, preset.destination);
  };

  return (
    <div style={styles.hudContainer}>
      {/* Brand Header */}
      <div style={styles.brand}>
        <span style={styles.brandText}>anyDrive</span>
        <span style={styles.brandSub}>Google Street View Hyperlapse Driver</span>
      </div>

      {/* Top Right: Route Setup & Presets */}
      <div style={styles.routePanel}>
        <div style={styles.panelTitle}>🗺️ DRIVING ROUTE SETUP</div>
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <input
            type="text"
            placeholder="Origin (e.g. Shibuya Station)"
            style={styles.input}
            value={originInput}
            onChange={(e) => setOriginInput(e.target.value)}
          />
          <input
            type="text"
            placeholder="Destination (e.g. Tokyo Tower)"
            style={styles.input}
            value={destInput}
            onChange={(e) => setDestInput(e.target.value)}
          />
          <button type="submit" style={styles.btnDrive} disabled={isLoadingRoute}>
            {isLoadingRoute ? 'Calculating Route...' : '🚀 START DRIVE ROUTE'}
          </button>
        </form>

        {/* Preset Selector */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', marginTop: '6px' }}>
          <span style={{ fontSize: '10px', opacity: 0.6, textTransform: 'uppercase', letterSpacing: '1px' }}>Quick Presets:</span>
          <select
            style={styles.select}
            onChange={(e) => {
              const preset = PRESET_ROUTES.find((p) => p.name === e.target.value);
              if (preset) handleSelectPreset(preset);
            }}
          >
            {PRESET_ROUTES.map((p) => (
              <option key={p.name} value={p.name}>
                {p.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Top Center: Route Progress Bar */}
      {routeResult && (
        <div style={styles.progressContainer}>
          <div style={styles.progressHeader}>
            <span style={{ fontSize: '12px', fontWeight: 700, color: '#a8dadc' }}>
              {routeResult.originName.split(',')[0]} ➔ {routeResult.destinationName.split(',')[0]}
            </span>
            <span style={{ fontSize: '11px', opacity: 0.7 }}>
              {currentDistKm} / {totalDistKm} km ({progressPercent}%)
            </span>
          </div>
          <div style={styles.track}>
            <div style={{ ...styles.bar, width: `${progressPercent}%` }} />
          </div>
        </div>
      )}

      {/* Bottom Right: Digital Speedometer */}
      <div style={styles.speedPanel}>
        <div style={styles.speedValue}>{speedKmh}</div>
        <div style={styles.speedUnit}>km/h</div>
      </div>

      {/* Bottom Left: Controls Legend */}
      <div style={styles.controlsPanel}>
        <div style={styles.controlsTitle}>Drive Controls</div>
        <div style={styles.controlsGrid}>
          <span style={styles.key}>W</span>
          <span style={styles.keyLabel}>Drive Forward (Hold)</span>
          <span style={styles.key}>S</span>
          <span style={styles.keyLabel}>Reverse / Brake</span>
          <span style={styles.key}>A / D</span>
          <span style={styles.keyLabel}>Rotate Steering / Camera</span>
          <span style={styles.key}>🖱️</span>
          <span style={styles.keyLabel}>Drag mouse to orbit 360° POV</span>
        </div>
      </div>
    </div>
  );
}

const glassStyle: React.CSSProperties = {
  background: 'rgba(10, 10, 30, 0.7)',
  backdropFilter: 'blur(20px)',
  WebkitBackdropFilter: 'blur(20px)',
  border: '1px solid rgba(255, 255, 255, 0.12)',
  borderRadius: '16px',
};

const styles: Record<string, React.CSSProperties> = {
  hudContainer: {
    position: 'fixed',
    inset: 0,
    pointerEvents: 'none',
    zIndex: 100,
    fontFamily: "'Inter', -apple-system, sans-serif",
    color: '#ffffff',
    userSelect: 'none',
  },
  brand: {
    position: 'absolute',
    top: '24px',
    left: '24px',
    display: 'flex',
    flexDirection: 'column',
    gap: '2px',
  },
  brandText: {
    fontSize: '26px',
    fontWeight: 800,
    letterSpacing: '-0.5px',
    background: 'linear-gradient(135deg, #f1faee 0%, #a8dadc 50%, #457b9d 100%)',
    WebkitBackgroundClip: 'text',
    WebkitTextFillColor: 'transparent',
  },
  brandSub: {
    fontSize: '11px',
    fontWeight: 600,
    letterSpacing: '2px',
    textTransform: 'uppercase',
    opacity: 0.6,
  },
  routePanel: {
    ...glassStyle,
    position: 'absolute',
    top: '24px',
    right: '24px',
    width: '320px',
    padding: '16px 20px',
    display: 'flex',
    flexDirection: 'column',
    gap: '10px',
    pointerEvents: 'auto',
    boxShadow: '0 12px 40px rgba(0,0,0,0.6)',
  },
  panelTitle: {
    fontSize: '10px',
    fontWeight: 700,
    letterSpacing: '1.5px',
    textTransform: 'uppercase',
    opacity: 0.7,
  },
  input: {
    background: 'rgba(255, 255, 255, 0.08)',
    border: '1px solid rgba(255, 255, 255, 0.15)',
    borderRadius: '8px',
    color: '#ffffff',
    padding: '8px 12px',
    fontSize: '12px',
    outline: 'none',
  },
  btnDrive: {
    background: 'linear-gradient(135deg, #457b9d 0%, #1d3557 100%)',
    border: '1px solid rgba(255, 255, 255, 0.2)',
    borderRadius: '8px',
    color: '#ffffff',
    padding: '10px',
    fontSize: '12px',
    fontWeight: 700,
    cursor: 'pointer',
    letterSpacing: '1px',
  },
  select: {
    background: 'rgba(255, 255, 255, 0.08)',
    border: '1px solid rgba(255, 255, 255, 0.12)',
    borderRadius: '8px',
    color: '#ffffff',
    padding: '6px 10px',
    fontSize: '12px',
    outline: 'none',
    cursor: 'pointer',
  },
  progressContainer: {
    ...glassStyle,
    position: 'absolute',
    top: '24px',
    left: '50%',
    transform: 'translateX(-50%)',
    width: '420px',
    padding: '12px 20px',
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
  },
  progressHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  track: {
    width: '100%',
    height: '6px',
    background: 'rgba(255,255,255,0.1)',
    borderRadius: '3px',
    overflow: 'hidden',
  },
  bar: {
    height: '100%',
    background: 'linear-gradient(90deg, #a8dadc 0%, #457b9d 100%)',
    borderRadius: '3px',
    transition: 'width 0.2s ease',
  },
  speedPanel: {
    ...glassStyle,
    position: 'absolute',
    bottom: '24px',
    right: '24px',
    padding: '18px 24px',
    display: 'flex',
    alignItems: 'baseline',
    gap: '6px',
    boxShadow: '0 12px 40px rgba(0, 0, 0, 0.6)',
  },
  speedValue: {
    fontSize: '52px',
    fontWeight: 800,
    lineHeight: 1,
    letterSpacing: '-2px',
    background: 'linear-gradient(135deg, #ffffff 0%, #a8dadc 100%)',
    WebkitBackgroundClip: 'text',
    WebkitTextFillColor: 'transparent',
  },
  speedUnit: {
    fontSize: '14px',
    fontWeight: 600,
    opacity: 0.6,
    letterSpacing: '1px',
    textTransform: 'uppercase',
  },
  controlsPanel: {
    ...glassStyle,
    position: 'absolute',
    bottom: '24px',
    left: '24px',
    padding: '16px 20px',
    boxShadow: '0 12px 40px rgba(0, 0, 0, 0.6)',
  },
  controlsTitle: {
    fontSize: '10px',
    fontWeight: 700,
    letterSpacing: '1.5px',
    textTransform: 'uppercase',
    opacity: 0.7,
    marginBottom: '10px',
  },
  controlsGrid: {
    display: 'grid',
    gridTemplateColumns: 'auto 1fr',
    gap: '6px 12px',
    alignItems: 'center',
  },
  key: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: '28px',
    height: '28px',
    padding: '0 6px',
    background: 'rgba(255, 255, 255, 0.1)',
    border: '1px solid rgba(255, 255, 255, 0.15)',
    borderRadius: '6px',
    fontSize: '12px',
    fontWeight: 700,
    fontFamily: 'monospace',
  },
  keyLabel: {
    fontSize: '12px',
    opacity: 0.75,
  },
};
