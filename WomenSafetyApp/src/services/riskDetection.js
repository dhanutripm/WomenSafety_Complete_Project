import { ACTIVITY_TYPES } from './locationActivity';

export const RISK_THRESHOLDS = {
  IMPACT_G: 2.6,          // Hard jolt / drop / collision threshold (resting is ~1.0 g)
  ROTATION_RAD: 4.5,      // Rapid twist / tumble threshold
  STILL_VARIANCE: 0.02,   // Very low movement after an impact
  POST_IMPACT_WINDOW_MS: 8000, // 8 seconds after impact to check for stillness
  TRIGGER_SCORE: 75,      // Score at which emergency escalation triggers
};

export const INITIAL_RISK_STATE = {
  score: 0,
  level: 'LOW',           // 'LOW' | 'MODERATE' | 'HIGH' | 'CRITICAL'
  reasons: [],
  triggered: false,
  lastImpactAt: null,
  previousSpeedMps: 0,
};

function getRiskLevel(score) {
  if (score >= RISK_THRESHOLDS.TRIGGER_SCORE) return 'CRITICAL';
  if (score >= 50) return 'HIGH';
  if (score >= 25) return 'MODERATE';
  return 'LOW';
}

/**
 * Evaluates current sensors + GPS/activity context and returns the next risk state.
 */
export function evaluateRisk(prevState, context) {
  const {
    accelMagnitude = 1,
    gyroMagnitude = 0,
    speedMps = 0,
    activity = ACTIVITY_TYPES.STILL,
    accelVariance = 0,
    now = Date.now(),
  } = context;

  let score = prevState.score || 0;
  let lastImpactAt = prevState.lastImpactAt || null;
  const reasons = [];

  // 1. Check for sudden hard impact (accelerometer spike)
  if (accelMagnitude >= RISK_THRESHOLDS.IMPACT_G) {
    lastImpactAt = now;
    score = Math.max(score, 45);
    reasons.push(`Hard impact detected (${accelMagnitude.toFixed(2)} g)`);
  }

  // 2. Check for rapid rotational tumble (gyroscope spike)
  if (gyroMagnitude >= RISK_THRESHOLDS.ROTATION_RAD) {
    score = Math.min(100, score + 15);
    reasons.push(`Rapid rotation (${gyroMagnitude.toFixed(2)} rad/s)`);
  }

  // 3. Check for sudden deceleration from vehicle speed
  const speedDrop = (prevState.previousSpeedMps || 0) - speedMps;
  if (prevState.previousSpeedMps >= 5.5 && speedDrop >= 4.0) {
    lastImpactAt = lastImpactAt || now;
    score = Math.min(100, score + 30);
    reasons.push('Sudden vehicle deceleration');
  }

  // 4. Post-impact stillness check (impact within last 8s + now STILL with low variance)
  const timeSinceImpact = lastImpactAt ? now - lastImpactAt : Infinity;
  if (timeSinceImpact <= RISK_THRESHOLDS.POST_IMPACT_WINDOW_MS) {
    if (activity === ACTIVITY_TYPES.STILL && accelVariance < RISK_THRESHOLDS.STILL_VARIANCE) {
      score = Math.min(100, score + 35);
      reasons.push('No movement after impact');
    } else if (activity === ACTIVITY_TYPES.WALKING || activity === ACTIVITY_TYPES.RUNNING) {
      // User resumed normal movement -> reduce risk faster
      score = Math.max(0, score - 10);
    }
  } else {
    // No recent impact -> decay score gradually each tick
    score = Math.max(0, score - 5);
    if (score === 0) {
      lastImpactAt = null;
    }
  }

  const roundedScore = Math.round(score);
  const triggered = roundedScore >= RISK_THRESHOLDS.TRIGGER_SCORE;

  return {
    score: roundedScore,
    level: getRiskLevel(roundedScore),
    reasons,
    triggered,
    lastImpactAt,
    previousSpeedMps: speedMps,
  };
}