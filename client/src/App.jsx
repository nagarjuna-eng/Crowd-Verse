import React, { useState, useEffect, useRef } from 'react';
import { io } from 'socket.io-client';
import { Canvas, useFrame } from '@react-three/fiber';
import { Sphere, MeshDistortMaterial } from '@react-three/drei';
import { Shield, Activity, Camera, Upload, AlertOctagon, Radio, Siren, CheckCircle, FileText, AlertTriangle, Crosshair, Zap } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

const socket = io('http://localhost:3001');

// Audio Engine
const triggerPhysicalSiren = () => {
  const ctx = new (window.AudioContext || window.webkitAudioContext)();
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.type = 'square';
  gain.gain.value = 0.15; 
  for (let i = 0; i < 6; i++) {
    osc.frequency.setValueAtTime(850, ctx.currentTime + (i * 0.5)); 
    osc.frequency.setValueAtTime(650, ctx.currentTime + (i * 0.5) + 0.25);
  }
  osc.start(ctx.currentTime);
  osc.stop(ctx.currentTime + 3.0);
};

// ==========================================
// 3D HOLOGRAPHIC RADAR CORE
// ==========================================
const HolographicRadar = ({ isStampede, velocity }) => {
  const sphereRef = useRef();
  
  useFrame(({ clock }) => {
    const time = clock.getElapsedTime();
    if(sphereRef.current) {
      sphereRef.current.rotation.x = time * (isStampede ? 1.5 : 0.2);
      sphereRef.current.rotation.y = time * 0.3;
    }
  });

  return (
    <Sphere ref={sphereRef} args={[1.5, 32, 32]} scale={isStampede ? 1.2 : 1}>
      <MeshDistortMaterial 
        color={isStampede ? "#ff003c" : "#00f2ff"} 
        attach="material" 
        distort={isStampede ? 0.8 : (velocity > 5 ? 0.4 : 0.2)} 
        speed={isStampede ? 5 : 2} 
        wireframe={true}
        transparent={true}
        opacity={0.7}
      />
    </Sphere>
  );
};

// ==========================================
// GROUND UNIT MOBILE PROTOCOL
// ==========================================
function GuardMobileView() {
  const [activeOrder, setActiveOrder] = useState(null);

  useEffect(() => {
    socket.on('dispatch_broadcast', (payload) => {
      setActiveOrder(payload);
      if (payload.type === 'ALARM') triggerPhysicalSiren();
    });
    return () => socket.off('dispatch_broadcast');
  }, []);

  return (
    <div className={`guard-view ${activeOrder ? 'alert-mode' : 'standby-mode'}`}>
      <div className="guard-header"><Shield size={24} /> RESPONDER COMM-LINK</div>
      <div className="guard-body">
        {activeOrder ? (
          <div className="active-order-panel">
             <AlertTriangle size={64} className="pulse-icon" />
             <h1 style={{textShadow: '0 0 20px rgba(255,0,0,0.8)'}}>DISPATCH ISSUED</h1>
             <p className="order-text">{activeOrder.msg}</p>
             <button className="ack-btn" onClick={() => setActiveOrder(null)}>ACKNOWLEDGE ORDER</button>
          </div>
        ) : (
          <div className="standby-panel">
            <CheckCircle size={48} color="#00f2ff" />
            <h2 style={{textShadow: '0 0 10px #00f2ff', color: '#fff'}}>STANDBY</h2>
            <p>Awaiting Command Directives...</p>
          </div>
        )}
      </div>

      <style>{`
        .guard-view { height: 100vh; display: flex; flex-direction: column; font-family: 'Inter', sans-serif; transition: 0.3s; color: white}
        .standby-mode { background: #050a15; }
        .alert-mode { background: #1a0000; animation: flashBg 0.5s infinite alternate; }
        @keyframes flashBg { from { background: #2a0000; } to { background: #b30000; } }
        .guard-header { padding: 16px; font-weight: bold; display: flex; align-items: center; gap: 8px; background: rgba(0,242,255,0.05); border-bottom: 1px solid rgba(0,242,255,0.2); }
        .guard-body { flex: 1; display: flex; flex-direction: column; justify-content: center; align-items: center; padding: 24px; text-align: center; }
        .order-text { font-size: 1.5rem; font-weight: bold; margin: 24px 0; border: 2px solid #ff003c; padding: 16px; background: rgba(255,0,0,0.2); backdrop-filter: blur(10px); }
        .ack-btn { padding: 16px 32px; background: white; color: red; font-weight: 900; font-size: 1.2rem; border: none; cursor: pointer; box-shadow: 0 0 20px rgba(255,255,255,0.5); }
      `}</style>
    </div>
  );
}

// ==========================================
// MASTER COMMAND CENTER
// ==========================================
export default function App() {
  const isGuardView = window.location.pathname === '/guard';
  
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [password, setPassword] = useState('');
  
  const [cameraStats, setCameraStats] = useState({ density: 0, velocity: 0, stampede: false, status: 'normal', riskScore: 0, predictionData: { prediction: 0, trend: 'stable' }});
  const [history, setHistory] = useState([]);
  const [isUploading, setIsUploading] = useState(false);
  const [dispatchLogs, setDispatchLogs] = useState([{time: new Date().toLocaleTimeString(), msg: "SYS_INIT_ONLINE"}]);

  useEffect(() => {
    if (isGuardView) return;
    socket.on('zone_update', (zone) => {
      setCameraStats(zone);
      setHistory(prev => {
        const newPoint = { time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second:'2-digit' }), count: zone.density, velocity: zone.velocity };
        return [...prev, newPoint].slice(-40); 
      });
      if(zone.stampede && !document.stampede_handled) {
          triggerPhysicalSiren();
          document.stampede_handled = true;
          setTimeout(() => document.stampede_handled = false, 5000);
      }
    });

    socket.on('dispatch_broadcast', (payload) => {
      setDispatchLogs(prev => [{ time: new Date().toLocaleTimeString(), msg: payload.msg }, ...prev].slice(0, 10));
    });
    return () => { socket.off('zone_update'); socket.off('dispatch_broadcast'); };
  }, [isGuardView]);

  if (isGuardView) return <GuardMobileView />;

  const executeDispatch = (actionStr, typeStr) => {
    if (typeStr === 'ALARM') triggerPhysicalSiren();
    socket.emit('dispatch_action', { msg: actionStr, type: typeStr });
  };

  const handleVideoUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setIsUploading(true);
    socket.emit('dispatch_action', {msg: "UPLOADING NEW OPTICAL FEED", type: "SYS"});
    const formData = new FormData();
    formData.append('video', file);
    await fetch('http://localhost:5000/upload', { method: 'POST', body: formData });
    setIsUploading(false);
  };

  if (!isAuthenticated) return (
    <div className="login-screen">
      <div className="login-glass">
         <Shield size={48} color="#00f2ff" style={{marginBottom: '16px', filter: 'drop-shadow(0 0 10px #00f2ff)'}} />
         <h2>CROWDVERSE</h2>
         <p>TACTICAL COMM-LINK</p>
         <form onSubmit={(e) => { e.preventDefault(); if (password === 'admin123') setIsAuthenticated(true); }}>
            <input type="password" value={password} onChange={e=>setPassword(e.target.value)} autoFocus className="neon-input" />
         </form>
      </div>
      <style>{`
        .login-screen { height: 100vh; background: #020617; display: flex; justify-content: center; align-items: center; font-family: 'Inter', sans-serif;}
        .login-glass { background: rgba(15,23,42, 0.6); padding: 50px; border-radius: 16px; border: 1px solid rgba(0,242,255,0.2); backdrop-filter: blur(20px); text-align: center; color: white; box-shadow: 0 0 50px rgba(0,242,255,0.05);}
        .login-glass h2 { letter-spacing: 4px; margin: 0; font-size: 2rem; color: #fff;}
        .login-glass p { color: #00f2ff; font-size: 0.8rem; letter-spacing: 2px; margin-bottom: 30px;}
        .neon-input { background: rgba(0,0,0,0.5); border: 1px solid #00f2ff; color: #00f2ff; padding: 12px; border-radius: 4px; outline: none; text-align: center; letter-spacing: 5px;}
        .neon-input:focus { box-shadow: 0 0 15px rgba(0,242,255,0.5); }
      `}</style>
    </div>
  );

  return (
    <div className={`dashboard-wrapper ${cameraStats.stampede ? 'stampede-bg' : ''}`}>
      
      <nav className="sci-nav no-print">
        <div className="sci-brand"><Crosshair color="#00f2ff" /> CROWDVERSE <span>A.I. MATRIX</span></div>
        <div className="sci-metrics">
           <div className="metric"><span className="label">SYS HEALTH</span><span className="val success">OPTIMAL</span></div>
           <div className="metric"><span className="label">CPU LATENCY</span><span className="val">24ms (Z-LAG)</span></div>
        </div>
        <div className="sci-actions">
           <button onClick={() => window.print()} className="action-btn outline">REPORTING</button>
           <button className="action-btn neon">
             {isUploading ? "PROCESS..." : "INJECT FEED"}
             <input type="file" accept="video/mp4" onChange={handleVideoUpload} style={{opacity:0, position:'absolute', top:0, left:0, cursor:'pointer'}} />
           </button>
        </div>
      </nav>

      <div className="hologram-layout">
        <div className="col sidemenu">
           <div className="glass-panel radar-panel">
              <div className="panel-title">KINEMATIC RADAR</div>
              <div className="canvas-wrapper">
                 <Canvas camera={{ position: [0, 0, 4] }}>
                    <ambientLight intensity={0.5} />
                    <HolographicRadar isStampede={cameraStats.stampede} velocity={cameraStats.velocity} />
                 </Canvas>
                 <div className="radar-overlay">
                    <h2>{cameraStats.velocity} m/s</h2>
                    <p>Vector Velocity</p>
                 </div>
              </div>
           </div>

           <div className="glass-panel">
              <div className="panel-title"><Activity size={14}/> THREAT ANALYSIS</div>
              <div className="threat-data">
                 <div><span>DeepSORT Occupancy</span> <strong>{cameraStats.density} Hmn</strong></div>
                 <div><span>Kinetic Forecast</span> <strong>{cameraStats.predictionData.prediction} Hmn</strong></div>
                 <div>
                    <span>Sector Condition</span> 
                    <strong className={cameraStats.stampede ? 'text-fatal' : (cameraStats.riskScore>50?'text-warn':'text-safe')}>
                       {cameraStats.stampede ? 'STAMPEDE' : cameraStats.predictionData.trend.toUpperCase()}
                    </strong>
                 </div>
              </div>
           </div>

           <div className="glass-panel">
              <div className="panel-title"><Radio size={14}/> GLOBAL COMMANDS</div>
              <button className="fire-btn warn" onClick={()=>executeDispatch("DIVERT TO SECTOR B", "ORDER")}>DIVERT CROWD</button>
              <button className="fire-btn fatal" onClick={()=>executeDispatch("EVAC ALARM ACTIVATED", "ALARM")}>TRIGGER SIREN</button>
           </div>
        </div>

        <div className="col main-feed printable-area">
           <div className="glass-panel feed-panel">
              <div className="panel-title"><Camera size={14}/> SECTOR MATRIX OPTIC</div>
              <div className="video-viewport">
                 <img src="http://localhost:5000/video_feed" alt="AWAITING SIGNAL..." />
                 {cameraStats.stampede && <div className="stampede-overlay">⚠ KINETIC STAMPEDE DETECTED ⚠</div>}
              </div>
           </div>

           <div className="glass-panel chart-panel printable-area">
              <div className="panel-title"><Zap size={14}/> LIVE KINEMATIC TREND</div>
              <ResponsiveContainer width="100%" height={200}>
                <AreaChart data={history}>
                  <defs>
                    <linearGradient id="colorCount" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={cameraStats.stampede?"#ff003c":"#00f2ff"} stopOpacity={0.8}/>
                      <stop offset="95%" stopColor={cameraStats.stampede?"#ff003c":"#00f2ff"} stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" vertical={false} />
                  <XAxis dataKey="time" hide />
                  <YAxis stroke="#4f5b66" tick={{fill: '#4f5b66', fontSize: 10}} />
                  <Tooltip contentStyle={{background: 'rgba(0,0,0,0.8)', border: '1px solid #00f2ff'}} />
                  <Area type="monotone" dataKey="count" stroke={cameraStats.stampede?"#ff003c":"#00f2ff"} strokeWidth={3} fillOpacity={1} fill="url(#colorCount)" isAnimationActive={false} />
                </AreaChart>
              </ResponsiveContainer>
           </div>
        </div>
      </div>

      <style>{`
        body { margin: 0; padding: 0; background: #020617; font-family: 'Inter', system-ui, sans-serif; color: #fff; overflow-x: hidden;}
        .dashboard-wrapper { min-height: 100vh; background: radial-gradient(circle at 50% -20%, #1e1b4b 0%, #020617 100%); transition: 0.5s;}
        .stampede-bg { background: radial-gradient(circle at 50% 50%, #4c0519 0%, #020617 100%); }
        
        /* Navbar */
        .sci-nav { height: 70px; display: flex; justify-content: space-between; align-items: center; padding: 0 30px; border-bottom: 1px solid rgba(0,242,255,0.1); background: rgba(2,6,23,0.8); backdrop-filter: blur(10px);}
        .sci-brand { display: flex; align-items: center; gap: 10px; font-weight: 800; font-size: 1.2rem; letter-spacing: 2px;}
        .sci-brand span { color: #475569; font-weight: 400;}
        .sci-metrics { display: flex; gap: 40px; }
        .metric { display: flex; flex-direction: column; text-align: center; }
        .metric .label { font-size: 0.6rem; color: #94a3b8; letter-spacing: 1px;}
        .metric .val { font-size: 1.1rem; font-weight: bold;}
        .metric .success { color: #10b981; text-shadow: 0 0 10px rgba(16,185,129,0.5);}
        .sci-actions { display: flex; gap: 15px;}
        .action-btn { position: relative; padding: 8px 20px; border-radius: 4px; font-weight: bold; cursor: pointer; text-transform: uppercase; letter-spacing: 1px; font-size: 0.8rem; overflow: hidden;}
        .action-btn.neon { background: #00f2ff; color: #020617; border: none; box-shadow: 0 0 15px rgba(0,242,255,0.4);}
        .action-btn.outline { background: transparent; border: 1px solid #00f2ff; color: #00f2ff;}

        /* Layout */
        .hologram-layout { display: flex; padding: 20px; gap: 20px; height: calc(100vh - 70px); box-sizing: border-box; }
        .col { display: flex; flex-direction: column; gap: 20px; }
        .sidemenu { width: 350px; }
        .main-feed { flex: 1; min-width: 0; }
        
        /* Glass Panels */
        .glass-panel { background: rgba(15,23,42,0.4); border: 1px solid rgba(255,255,255,0.05); border-radius: 12px; backdrop-filter: blur(12px); display: flex; flex-direction: column; overflow: hidden;}
        .panel-title { padding: 12px 20px; font-size: 0.75rem; color: #94a3b8; border-bottom: 1px solid rgba(255,255,255,0.05); display: flex; align-items: center; gap: 8px; letter-spacing: 2px;}
        
        /* Radar */
        .radar-panel { height: 250px; }
        .canvas-wrapper { flex: 1; position: relative; }
        .radar-overlay { position: absolute; bottom: 15px; left: 0; right: 0; text-align: center; pointer-events: none;}
        .radar-overlay h2 { margin: 0; font-size: 1.8rem; color: #fff; text-shadow: 0 0 10px rgba(255,255,255,0.5);}
        .radar-overlay p { margin: 0; font-size: 0.7rem; color: #00f2ff; text-transform: uppercase; letter-spacing: 2px;}

        /* Threat Data */
        .threat-data { padding: 20px; display: flex; flex-direction: column; gap: 15px; }
        .threat-data div { display: flex; justify-content: space-between; align-items: center; font-size: 0.85rem;}
        .threat-data span { color: #94a3b8; }
        .text-safe { color: #10b981; }
        .text-warn { color: #eab308; }
        .text-fatal { color: #ef4444; text-shadow: 0 0 10px rgba(239,68,68,0.5); font-weight: 900 !important; animation: blink 1s infinite;}

        @keyframes blink { 50% { opacity: 0; } }

        /* Commands */
        .fire-btn { margin: 10px 20px; padding: 15px; background: rgba(0,0,0,0.5); border: 1px solid #334155; color: white; border-radius: 8px; cursor: pointer; font-weight: bold; font-family: monospace; letter-spacing: 1px; transition: 0.2s;}
        .fire-btn.warn:hover { border-color: #eab308; box-shadow: 0 0 15px rgba(234,179,8,0.2); }
        .fire-btn.fatal { border-color: rgba(239,68,68,0.5); color: #ef4444;}
        .fire-btn.fatal:hover { background: #ef4444; color: white; box-shadow: 0 0 25px rgba(239,68,68,0.5);}

        /* Feed */
        .feed-panel { flex: 1; }
        .video-viewport { flex: 1; position: relative; background: #000; overflow: hidden; display: flex; justify-content: center; align-items: center;}
        .video-viewport img { width: 100%; height: 100%; object-fit: contain; }
        .stampede-overlay { position: absolute; inset: 0; border: 5px solid #ff003c; background: rgba(255,0,60,0.1); color: #ff003c; display: flex; justify-content: center; align-items: center; font-size: 2rem; font-weight: 900; letter-spacing: 5px; pointer-events: none; animation: flashBg 0.5s infinite alternate;}
        
        /* Prints */
        @media print {
          .no-print, .sidemenu { display: none !important; }
          .dashboard-wrapper { background: white !important; }
          .glass-panel { border: none !important; box-shadow: none !important; }
          .printable-area { page-break-inside: avoid; border: 1px solid #ccc !important; }
          .video-viewport img { filter: invert(1); }
        }
      `}</style>
    </div>
  );
}
