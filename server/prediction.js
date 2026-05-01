/**
 * Temporal Trend Analysis Engine
 * Uses Moving Average Smoothing & Trend Slope Calculation
 */
function analyzeTrend(history) {
    if (history.length < 10) return { trend: 'neutral', prediction: 0 };

    // 1. Moving Average (Smooth out detection jitter)
    const windowSize = 5;
    const movingAverages = [];
    for (let i = windowSize; i <= history.length; i++) {
        const window = history.slice(i - windowSize, i);
        const avg = window.reduce((sum, item) => sum + item.count, 0) / windowSize;
        movingAverages.push(avg);
    }

    // 2. Trend Slope (Linear regression on smoothed data)
    const lastN = movingAverages.slice(-5);
    const xSum = 10; // sum of 0, 1, 2, 3, 4
    const ySum = lastN.reduce((a, b) => a + b, 0);
    const xySum = lastN.reduce((a, b, i) => a + (b * i), 0);
    const x2Sum = 30; // sum of 0^2, 1^2 ... 4^2
    
    const n = lastN.length;
    const slope = (n * xySum - xSum * ySum) / (n * x2Sum - xSum * xSum);

    // 3. Prediction (Trend-aware forecast for 10 mins)
    const latestAvg = movingAverages[movingAverages.length - 1];
    const prediction = latestAvg + (slope * 5); // 5 intervals ahead

    let trend = 'neutral';
    if (slope > 2) trend = 'rising_rapidly';
    else if (slope > 0.5) trend = 'rising';
    else if (slope < -0.5) trend = 'falling';

    return {
        trend,
        slope,
        prediction: Math.round(Math.max(0, prediction)),
        confidence: history.length > 20 ? 0.9 : 0.6
    };
}

module.exports = { analyzeTrend };
