const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const { analyzeTrend } = require('./prediction');
const { calculateRiskScore } = require('./logic/risk_model');

const app = express();
app.use(cors());
const server = http.createServer(app);
const io = new Server(server, {
    cors: {
        origin: "*",
        methods: ["GET", "POST"]
    }
});

// Pure Reality State: Single Active Camera 
let zones = {
    camera_1: { id: 'camera_1', density: 0, velocity: 0, stampede: false, status: 'normal', riskScore: 0, predictionData: { prediction: 0, trend: 'stable' }, history: [] }
};

io.on('connection', (socket) => {
    console.log('Client connected:', socket.id);
    socket.emit('initial_data', zones);

    socket.on('ai_update', (data) => {
        updateZone(data.zone_id, data.count, data.velocity, data.stampede);
    });

    // Master Dispatch Hub
    socket.on('dispatch_action', (payload) => {
        console.log('[NODE CMD] Relaying Dispatch Command:', payload);
        io.emit('dispatch_broadcast', payload);
    });
});

function updateZone(zoneId, count, velocity = 0, stampede = false) {
    if (zones[zoneId]) {
        zones[zoneId].density = count;
        zones[zoneId].velocity = velocity;
        zones[zoneId].stampede = stampede;
        
        let riskScore = 0;
        if (count > 50) riskScore += Math.min((count - 50) * 1.5, 60); 
        if (stampede) riskScore += 40; // Critical hazard spike
        zones[zoneId].riskScore = Math.floor(riskScore);
        
        if (stampede) zones[zoneId].status = 'critical';
        else if (count > 80) zones[zoneId].status = 'danger';
        else if (count > 40) zones[zoneId].status = 'warning';
        else zones[zoneId].status = 'normal';

        zones[zoneId].predictionData.prediction = Math.floor(count * 1.05 + (velocity * 0.5));
        zones[zoneId].predictionData.trend = (velocity > 5) ? 'surging' : (count > 50 ? 'increasing' : 'stable');

        io.emit('zone_update', zones[zoneId]);
    }
}

const PORT = process.env.PORT || 3001;
server.listen(PORT, () => {
    console.log(`CROWDVERSE Pure Reality Backend running on port ${PORT}`);
});
