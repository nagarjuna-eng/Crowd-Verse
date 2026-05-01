import React from 'react';
import { motion } from 'framer-motion';

const TacticalBlueprint = ({ zones, onSelectZone }) => {
  // Hardcoded blueprint layout for the hackathon demo
  const zoneLayouts = {
    gate_a: { top: '20%', left: '20%', width: '150px', height: '150px' },
    central_square: { top: '35%', left: '45%', width: '250px', height: '250px' },
    gate_b: { top: '50%', left: '75%', width: '120px', height: '120px' },
    gate_c: { top: '70%', left: '25%', width: '140px', height: '140px' }
  };

  return (
    <div className="tactical-blueprint">
      <div className="grid-overlay"></div>
      
      {/* Fake radar sweeper animation */}
      <div className="radar-sweep"></div>
      <div className="radar-center"></div>

      {Object.values(zones).map(zone => {
        const layout = zoneLayouts[zone.id] || { top: '50%', left: '50%', width: '100px', height: '100px' };
        
        // Heatmap color intensity based on risk
        let glowColor = 'rgba(0, 242, 255, 0.4)';
        let solidColor = 'var(--neon-cyan)';
        if (zone.status === 'warning') {
            glowColor = 'rgba(255, 170, 0, 0.4)';
            solidColor = 'var(--neon-amber)';
        } else if (zone.status === 'danger') {
            glowColor = 'rgba(255, 62, 62, 0.6)';
            solidColor = 'var(--danger)';
        }

        return (
          <motion.div 
            key={zone.id}
            className="zone-sector"
            style={{
              ...layout,
              borderColor: solidColor,
              boxShadow: `0 0 30px ${glowColor}, inset 0 0 20px ${glowColor}`
            }}
            onClick={() => onSelectZone(zone.id)}
            whileHover={{ scale: 1.05 }}
            animate={{ 
                opacity: [0.8, 1, 0.8], 
                boxShadow: [`0 0 20px ${glowColor}, inset 0 0 10px ${glowColor}`, `0 0 40px ${glowColor}, inset 0 0 30px ${glowColor}`, `0 0 20px ${glowColor}, inset 0 0 10px ${glowColor}`] 
            }}
            transition={{ duration: 2, repeat: Infinity }}
          >
            <div className="zone-info" style={{ color: solidColor }}>
              <span className="zone-name">{zone.name}</span>
              <span className="zone-density">{zone.density} PAX</span>
              {zone.status === 'danger' && <span className="breach-alert">BREACH</span>}
            </div>

            {/* Render moving dots representing people inside the heatmap sector */}
            {Array.from({ length: Math.min(zone.density, 40) }).map((_, i) => (
                <motion.div 
                    key={i}
                    className="person-blip"
                    initial={{ x: Math.random() * parseInt(layout.width) * 0.8, y: Math.random() * parseInt(layout.height) * 0.8 }}
                    animate={{ 
                        x: Math.random() * parseInt(layout.width) * 0.8, 
                        y: Math.random() * parseInt(layout.height) * 0.8 
                    }}
                    transition={{ duration: Math.random() * 5 + 3, repeat: Infinity, ease: "linear" }}
                    style={{ backgroundColor: solidColor }}
                />
            ))}
          </motion.div>
        );
      })}

      <style>{`
        .tactical-blueprint {
          width: 100%;
          height: 100%;
          background-color: #030712;
          position: relative;
          overflow: hidden;
        }

        .grid-overlay {
          position: absolute;
          inset: 0;
          background-image: 
            linear-gradient(rgba(0, 242, 255, 0.05) 1px, transparent 1px),
            linear-gradient(90deg, rgba(0, 242, 255, 0.05) 1px, transparent 1px);
          background-size: 40px 40px;
          pointer-events: none;
        }

        .radar-center {
          position: absolute;
          top: 50%; left: 50%;
          width: 4px; height: 4px;
          background: var(--neon-cyan);
          border-radius: 50%;
          box-shadow: 0 0 20px 10px rgba(0, 242, 255, 0.2);
        }

        .radar-sweep {
          position: absolute;
          top: 50%; left: 50%;
          width: 100vw; height: 100vw;
          background: conic-gradient(from 0deg, transparent 70%, rgba(0, 242, 255, 0.1) 100%);
          border-radius: 50%;
          transform-origin: 0 0;
          animation: sweep 4s linear Infinity;
          pointer-events: none;
        }

        @keyframes sweep {
          100% { transform: rotate(360deg); }
        }

        .zone-sector {
          position: absolute;
          border: 2px solid;
          border-radius: 20px;
          cursor: pointer;
          position: absolute;
          background: rgba(0, 0, 0, 0.6);
          backdrop-filter: blur(4px);
        }

        .zone-info {
          position: absolute;
          top: -30px;
          left: 50%;
          transform: translateX(-50%);
          display: flex;
          flex-direction: column;
          align-items: center;
          font-family: monospace;
          white-space: nowrap;
          text-shadow: 0 0 5px currentColor;
        }
        
        .zone-name { font-weight: bold; font-size: 0.9rem; margin-bottom: 2px;}
        .zone-density { font-size: 0.7rem; opacity: 0.8;}
        
        .breach-alert {
          background: rgba(255,0,0,0.8);
          color: white;
          padding: 2px 6px;
          border-radius: 4px;
          font-size: 0.6rem;
          margin-top: 4px;
          animation: blink 1s step-end infinite;
        }

        @keyframes blink { 50% { opacity: 0; } }

        .person-blip {
            position: absolute;
            width: 4px;
            height: 4px;
            border-radius: 50%;
            box-shadow: 0 0 5px currentColor;
        }
      `}</style>
    </div>
  );
};

export default TacticalBlueprint;
