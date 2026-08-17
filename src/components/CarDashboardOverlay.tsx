import { useMemo } from 'react';

interface CarDashboardOverlayProps {
  steeringAngle: number; // -1 to 1
  speed: number;
}

export default function CarDashboardOverlay({ steeringAngle }: CarDashboardOverlayProps) {
  const wheelRotationDeg = useMemo(() => steeringAngle * 45, [steeringAngle]);

  return (
    <div style={styles.overlayContainer}>
      {/* Windshield Pillar Frame Top/Sides */}
      <div style={styles.pillarLeft} />
      <div style={styles.pillarRight} />
      <div style={styles.windshieldHeader} />

      {/* Hood Reflection / Gloss Accent */}
      <div style={styles.hoodGloss} />

      {/* Dashboard Bottom Frame */}
      <div style={styles.dashboardBase}>
        {/* Car Hood Curve */}
        <div style={styles.hoodCurve} />

        {/* Dashboard Center Console */}
        <div style={styles.centerConsole}>
          {/* Dashboard Air Vents */}
          <div style={styles.vent} />
          <div style={styles.vent} />
        </div>

        {/* Steering Wheel */}
        <div
          style={{
            ...styles.steeringWheel,
            transform: `rotate(${wheelRotationDeg}deg)`,
          }}
        >
          <div style={styles.wheelOuterRing} />
          <div style={styles.wheelSpokeCenter} />
          <div style={styles.wheelSpokeLeft} />
          <div style={styles.wheelSpokeRight} />
          <div style={styles.wheelBadge}>anyDrive</div>
        </div>
      </div>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  overlayContainer: {
    position: 'absolute',
    inset: 0,
    pointerEvents: 'none',
    zIndex: 10,
    overflow: 'hidden',
  },
  pillarLeft: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: '45px',
    height: '100%',
    background: 'linear-gradient(90deg, #090915 0%, rgba(9,9,21,0.85) 60%, transparent 100%)',
    boxShadow: '10px 0 30px rgba(0,0,0,0.6)',
  },
  pillarRight: {
    position: 'absolute',
    top: 0,
    right: 0,
    width: '45px',
    height: '100%',
    background: 'linear-gradient(-90deg, #090915 0%, rgba(9,9,21,0.85) 60%, transparent 100%)',
    boxShadow: '-10px 0 30px rgba(0,0,0,0.6)',
  },
  windshieldHeader: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: '100%',
    height: '25px',
    background: 'linear-gradient(180deg, rgba(0,0,0,0.8) 0%, rgba(0,0,0,0.2) 70%, transparent 100%)',
  },
  hoodGloss: {
    position: 'absolute',
    bottom: '160px',
    left: '15%',
    right: '15%',
    height: '20px',
    background: 'linear-gradient(180deg, transparent 0%, rgba(255,255,255,0.06) 50%, transparent 100%)',
    borderRadius: '50%',
  },
  dashboardBase: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    width: '100%',
    height: '160px',
    background: 'linear-gradient(180deg, #121224 0%, #080812 100%)',
    borderTop: '2px solid rgba(255, 255, 255, 0.1)',
    boxShadow: '0 -20px 50px rgba(0,0,0,0.8)',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'flex-end',
  },
  hoodCurve: {
    position: 'absolute',
    top: '-35px',
    left: '10%',
    width: '80%',
    height: '40px',
    background: '#121224',
    borderTopLeftRadius: '50% 100%',
    borderTopRightRadius: '50% 100%',
    boxShadow: '0 -10px 30px rgba(0,0,0,0.7), inset 0 2px 0 rgba(255,255,255,0.08)',
  },
  centerConsole: {
    position: 'absolute',
    top: '15px',
    display: 'flex',
    gap: '12px',
  },
  vent: {
    width: '40px',
    height: '16px',
    background: '#090915',
    borderRadius: '4px',
    border: '1px solid rgba(255,255,255,0.08)',
  },
  steeringWheel: {
    position: 'absolute',
    bottom: '-70px',
    left: '180px',
    width: '260px',
    height: '260px',
    borderRadius: '50%',
    transition: 'transform 0.1s ease-out',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  wheelOuterRing: {
    position: 'absolute',
    inset: 0,
    borderRadius: '50%',
    border: '24px solid #1c1c36',
    boxShadow: 'inset 0 0 15px rgba(0,0,0,0.9), 0 5px 25px rgba(0,0,0,0.8)',
  },
  wheelSpokeCenter: {
    width: '70px',
    height: '70px',
    background: '#121224',
    borderRadius: '50%',
    border: '2px solid rgba(255,255,255,0.15)',
    zIndex: 2,
    boxShadow: '0 4px 10px rgba(0,0,0,0.6)',
  },
  wheelSpokeLeft: {
    position: 'absolute',
    width: '90px',
    height: '16px',
    background: '#1c1c36',
    left: '20px',
    top: '120px',
  },
  wheelSpokeRight: {
    position: 'absolute',
    width: '90px',
    height: '16px',
    background: '#1c1c36',
    right: '20px',
    top: '120px',
  },
  wheelBadge: {
    position: 'absolute',
    zIndex: 3,
    fontSize: '9px',
    fontWeight: 800,
    letterSpacing: '1px',
    color: '#a8dadc',
    textTransform: 'uppercase',
  },
};
