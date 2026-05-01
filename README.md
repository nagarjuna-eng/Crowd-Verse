<div align="center">
  <img src="https://img.shields.io/badge/YOLO11-Ultralytics-00f2ff?style=for-the-badge&logo=python" alt="YOLOv11"/>
  <img src="https://img.shields.io/badge/React_Three_Fiber-3D-blue?style=for-the-badge&logo=react" alt="React"/>
  <img src="https://img.shields.io/badge/Node.js-Sockets-339933?style=for-the-badge&logo=node.js" alt="NodeJS"/>
  
  <h1>🛡️ CROWDVERSE: Autonomous Threat & Kinematics Engine</h1>
  <p>Zero-Latency DeepSORT tracking mapped to a live 3D React-Three-Fiber holographic Interface.</p>
  
  ---
</div>

## 🌐 The Physics of Disaster
Recent tragedies at the **Chinnaswamy Stadium** and the Elphinstone Railway bridge proved one thing: Human operators watching standard CCTV cameras get visually fatigued. They wait for disasters to happen because they cannot accurately quantify the density of 5,000 moving people. 

**CrowdVerse** mathematically removes human guesswork. We bypass standard "Person Counters" by mapping the **Euclidean Velocity** of every individual. If the exact math shows a crowd cluster suddenly spiking in speed across a dangerous compression zone, CrowdVerse autonomously detects an active mass stampede in milliseconds and instantly pushes the data securely to ground units.

<br>

## ⚙️ Core Architecture
CrowdVerse is a true Enterprise Monorepo, running intensive machine-learning natively on bare metal while blasting pure telemetry up to a Serverless Interface.

1. **The Optic Engine (`/ai`)**: A custom Python engine processing `yolov11n.pt` with DeepSORT. We wrote a **Proprietary Frame-Skipping Algorithm** that perfectly streams video at 60 FPS but expertly throttles intensive tensor-math calculations, enabling zero-lag analysis purely on CPU.
2. **The Command Broker (`/server`)**: An Express/Node.js pipeline operating entirely on `Socket.io` bridging bidirectional commands.
3. **The Command Core (`/client`)**: An unprecedented "Glassmorphism" React dashboard natively supporting `@react-three/drei`. It translates pure velocity integers into a physically distorting Holographic Radar that pulses Blood Red during a Stampede.

<br>

## 🚀 Key Features
*   **Euclidean Velocity Tracking:** Mathematically calculates the (X,Y) frame-delta of deep-tracked ID centroids to generate autonomous real-time crowd speed vectors (m/s).
*   **3D Holographic Rendering:** Pure visual representation of physical environments mapped to a rotating live 3D mesh.
*   **Responder Comm-Link (Mobile):** Central command can trigger a WebSocket dispatch resulting in local cellphones flashing red and emitting native HTML5 `<AudioContext>` emergency sirens via the Cloud.
*   **Deployment Integration:** Configured dynamically with Manifest V3 parameters for Google Chrome Extension Desktop installation.

<br>

## 🛠️ Quick Installation

### 1. Boot the Python Engine (Vision Optic)
```bash
cd ai
pip install -r requirements.txt
python yolo_connector.py
```

### 2. Boot the WebSocket Router (Data Node)
```bash
cd server
npm install
npm start
```

### 3. Spin the Command Interface (React Dashboard)
```bash
cd client
npm install
npm run dev -- --host
```

> **Note:** Access the master terminal at `localhost:3000`. The default authentication masterkey is `admin123`. To run the mobile Guard interface on a connected smartphone, navigate to `http://<YOUR-IP>:3000/guard`.

---
<div align="center">
  <p>Built for the Future of Automation.</p>
</div>
