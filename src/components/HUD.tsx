import { useState, useMemo, useEffect, useRef } from 'react';
import type { Location } from '../utils/locations';
import { LOCATIONS, searchLocation } from '../utils/locations';
import { cameraConfig, CameraMode } from '../utils/bridge';

interface HUDProps {
  speed: number;
  currentLocation: Location;
  onLocationChange: (location: Location) => void;
}

export default function HUD({ speed, currentLocation, onLocationChange }: HUDProps) {
  const speedKmh = useMemo(() => Math.abs(Math.round(speed * 3.6)), [speed]);
  const [activeCamMode, setActiveCamMode] = useState<CameraMode>(cameraConfig.mode);

  // Search state
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<Location[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const searchContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!searchQuery.trim()) {
      setSearchResults([]);
      setShowDropdown(false);
      return;
    }

    const timer = setTimeout(async () => {
      setIsSearching(true);
      const results = await searchLocation(searchQuery);
      setSearchResults(results);
      setIsSearching(false);
      setShowDropdown(true);
    }, 350);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (searchContainerRef.current && !searchContainerRef.current.contains(e.target as Node)) {
        setShowDropdown(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelectLocation = (loc: Location) => {
    onLocationChange(loc);
    setSearchQuery('');
    setShowDropdown(false);
  };

  const handleCamModeChange = (mode: CameraMode) => {
    cameraConfig.mode = mode;
    setActiveCamMode(mode);
  };

  return (
    <div style={styles.container}>
      {/* Brand Header */}
      <div style={styles.brand}>
        <span style={styles.brandText}>anyDrive</span>
        <span style={styles.brandSub}>Photorealistic 3D Street Explorer</span>
      </div>

      {/* Top Right: Location Search & Preset Selector */}
      <div style={styles.locationPanel} ref={searchContainerRef}>
        <label style={styles.locationLabel}>🌐 DRIVE ANYWHERE IN THE WORLD</label>

        {/* Global Search Bar */}
        <div style={{ position: 'relative', width: '100%' }}>
          <input
            type="text"
            placeholder="🔍 Search city, landmark or address..."
            style={styles.searchInput}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onFocus={() => {
              if (searchResults.length > 0) setShowDropdown(true);
            }}
          />
          {isSearching && <div style={styles.spinner}></div>}

          {/* Search Dropdown Results */}
          {showDropdown && searchResults.length > 0 && (
            <div style={styles.resultsDropdown}>
              {searchResults.map((res, idx) => (
                <div
                  key={idx}
                  style={styles.resultItem}
                  onClick={() => handleSelectLocation(res)}
                  onMouseEnter={(e) => {
                    (e.currentTarget as HTMLElement).style.background = 'rgba(255, 255, 255, 0.15)';
                  }}
                  onMouseLeave={(e) => {
                    (e.currentTarget as HTMLElement).style.background = 'transparent';
                  }}
                >
                  <span style={{ fontSize: '13px', fontWeight: 600 }}>📍 {res.name}</span>
                  <span style={{ fontSize: '10px', opacity: 0.5, marginLeft: '6px' }}>
                    ({res.lat.toFixed(3)}, {res.lng.toFixed(3)})
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Preset Selector */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '4px' }}>
          <span style={{ fontSize: '11px', opacity: 0.6 }}>Presets:</span>
          <select
            style={styles.locationSelect}
            value={currentLocation.name}
            onChange={(e) => {
              const loc = LOCATIONS.find((l) => l.name === e.target.value);
              if (loc) handleSelectLocation(loc);
            }}
          >
            {LOCATIONS.map((loc) => (
              <option key={loc.name} value={loc.name}>
                {loc.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Top Center: Camera Mode Selector */}
      <div style={styles.cameraBar}>
        <button
          style={{
            ...styles.camBtn,
            ...(activeCamMode === 'street_view' ? styles.camBtnActive : {}),
          }}
          onClick={() => handleCamModeChange('street_view')}
        >
          📷 Street View
        </button>
        <button
          style={{
            ...styles.camBtn,
            ...(activeCamMode === 'cockpit' ? styles.camBtnActive : {}),
          }}
          onClick={() => handleCamModeChange('cockpit')}
        >
          🏎️ Cockpit
        </button>
        <button
          style={{
            ...styles.camBtn,
            ...(activeCamMode === 'chase' ? styles.camBtnActive : {}),
          }}
          onClick={() => handleCamModeChange('chase')}
        >
          🚗 Chase Cam
        </button>
        <button
          style={{
            ...styles.camBtn,
            ...(activeCamMode === 'top_down' ? styles.camBtnActive : {}),
          }}
          onClick={() => handleCamModeChange('top_down')}
        >
          🚁 Drone
        </button>
      </div>

      {/* Bottom Right: Speedometer */}
      <div style={styles.speedPanel}>
        <div style={styles.speedValue}>{speedKmh}</div>
        <div style={styles.speedUnit}>km/h</div>
      </div>

      {/* Bottom Left: Controls Legend */}
      <div style={styles.controlsPanel}>
        <div style={styles.controlsTitle}>Drive & Mouse Controls</div>
        <div style={styles.controlsGrid}>
          <span style={styles.key}>W</span>
          <span style={styles.keyLabel}>Accelerate</span>
          <span style={styles.key}>S</span>
          <span style={styles.keyLabel}>Brake / Reverse</span>
          <span style={styles.key}>A</span>
          <span style={styles.keyLabel}>Steer Left</span>
          <span style={styles.key}>D</span>
          <span style={styles.keyLabel}>Steer Right</span>
          <span style={styles.key}>Space</span>
          <span style={styles.keyLabel}>Handbrake</span>
          <span style={styles.key}>🖱️</span>
          <span style={styles.keyLabel}>Drag mouse to orbit 360°</span>
          <span style={styles.key}>📜</span>
          <span style={styles.keyLabel}>Scroll wheel to zoom</span>
        </div>
      </div>
    </div>
  );
}

const glassStyle: React.CSSProperties = {
  background: 'rgba(10, 10, 30, 0.65)',
  backdropFilter: 'blur(20px)',
  WebkitBackdropFilter: 'blur(20px)',
  border: '1px solid rgba(255, 255, 255, 0.12)',
  borderRadius: '16px',
};

const styles: Record<string, React.CSSProperties> = {
  container: {
    position: 'fixed',
    top: 0,
    left: 0,
    width: '100%',
    height: '100%',
    pointerEvents: 'none',
    zIndex: 100,
    fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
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
    backgroundClip: 'text',
  },
  brandSub: {
    fontSize: '11px',
    fontWeight: 600,
    letterSpacing: '2px',
    textTransform: 'uppercase',
    opacity: 0.6,
  },
  cameraBar: {
    ...glassStyle,
    position: 'absolute',
    top: '24px',
    left: '50%',
    transform: 'translateX(-50%)',
    display: 'flex',
    padding: '4px',
    gap: '4px',
    pointerEvents: 'auto',
    boxShadow: '0 12px 40px rgba(0, 0, 0, 0.5)',
  },
  camBtn: {
    background: 'transparent',
    border: 'none',
    borderRadius: '10px',
    color: 'rgba(255, 255, 255, 0.7)',
    padding: '8px 14px',
    fontSize: '12px',
    fontWeight: 600,
    cursor: 'pointer',
    transition: 'all 0.2s ease',
  },
  camBtnActive: {
    background: 'rgba(255, 255, 255, 0.2)',
    color: '#ffffff',
    boxShadow: '0 2px 10px rgba(0,0,0,0.3)',
  },
  locationPanel: {
    ...glassStyle,
    position: 'absolute',
    top: '24px',
    right: '24px',
    width: '340px',
    padding: '16px 20px',
    display: 'flex',
    flexDirection: 'column',
    gap: '10px',
    pointerEvents: 'auto',
    boxShadow: '0 12px 40px rgba(0, 0, 0, 0.5)',
  },
  locationLabel: {
    fontSize: '10px',
    fontWeight: 700,
    letterSpacing: '1.5px',
    textTransform: 'uppercase',
    opacity: 0.7,
  },
  searchInput: {
    width: '100%',
    background: 'rgba(255, 255, 255, 0.08)',
    border: '1px solid rgba(255, 255, 255, 0.15)',
    borderRadius: '10px',
    color: '#ffffff',
    padding: '10px 14px',
    fontSize: '13px',
    outline: 'none',
    boxSizing: 'border-box',
    transition: 'all 0.2s ease',
  },
  resultsDropdown: {
    position: 'absolute',
    top: '100%',
    left: 0,
    right: 0,
    marginTop: '6px',
    background: 'rgba(15, 15, 35, 0.95)',
    backdropFilter: 'blur(20px)',
    border: '1px solid rgba(255, 255, 255, 0.15)',
    borderRadius: '10px',
    maxHeight: '220px',
    overflowY: 'auto',
    zIndex: 200,
    boxShadow: '0 8px 32px rgba(0, 0, 0, 0.6)',
  },
  resultItem: {
    padding: '10px 14px',
    cursor: 'pointer',
    display: 'flex',
    flexDirection: 'column',
    borderBottom: '1px solid rgba(255, 255, 255, 0.05)',
    transition: 'background 0.15s ease',
  },
  spinner: {
    position: 'absolute',
    right: '12px',
    top: '10px',
    width: '14px',
    height: '14px',
    border: '2px solid rgba(255,255,255,0.2)',
    borderTop: '2px solid #a8dadc',
    borderRadius: '50%',
    animation: 'spin 0.8s linear infinite',
  },
  locationSelect: {
    flex: 1,
    background: 'rgba(255, 255, 255, 0.08)',
    border: '1px solid rgba(255, 255, 255, 0.12)',
    borderRadius: '8px',
    color: '#ffffff',
    padding: '6px 10px',
    fontSize: '12px',
    fontWeight: 500,
    outline: 'none',
    cursor: 'pointer',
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
    boxShadow: '0 12px 40px rgba(0, 0, 0, 0.5)',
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
    boxShadow: '0 12px 40px rgba(0, 0, 0, 0.5)',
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
    width: '28px',
    height: '28px',
    background: 'rgba(255, 255, 255, 0.1)',
    border: '1px solid rgba(255, 255, 255, 0.15)',
    borderRadius: '6px',
    fontSize: '12px',
    fontWeight: 700,
    fontFamily: "monospace",
  },
  keyLabel: {
    fontSize: '12px',
    opacity: 0.7,
  },
};
