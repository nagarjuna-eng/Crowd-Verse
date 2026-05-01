/**
 * Risk = (Density × Velocity × Zone Criticality)
 */
const ZONE_CRITICALITY = {
    'gate_a': 1.2,        // Entry gates are critical
    'gate_b': 1.0,        // Exit gates
    'gate_c': 0.8,        // Overflow gates
    'central_square': 1.5 // High density gathering zones are most critical
};

function calculateRiskScore(density, velocity, zoneId) {
    const criticality = ZONE_CRITICALITY[zoneId] || 1.0;
    
    // Normalize density (0-200 mapped to 0-1)
    const normDensity = Math.min(density / 200, 1.0);
    
    // Normalize velocity (0-5 units/sec mapped to 0-1)
    const normVelocity = Math.min(velocity / 5, 1.0);
    
    const risk = normDensity * normVelocity * criticality * 100;
    
    return {
        score: Math.min(Math.round(risk), 100),
        formula: `(${density} PAX × ${velocity.toFixed(2)} Vel × ${criticality} Crit)`
    };
}

module.exports = { calculateRiskScore };
