// Planar 2-link IK, 8-DOF quadruped gait/pose generator, and autonomous obstacle-avoidance state machine.
// Units: centimeters (cm), matching the 32x22 cm metric workbench mat.

export const L1 = 4.2; // Thigh length (cm)
export const L2 = 4.6; // Shin length (cm)
export const MIN_REACH = 1.2;
export const MAX_REACH = L1 + L2 - 0.15; // 8.65 cm
export const STAND_HEIGHT = 6.2; // Default hip-to-ground height (cm)

/**
 * Forward kinematics matching Three.js right-handed X-axis rotations:
 * Thigh hangs along -Y; rotation.x = hipRad, child shin rotation.x = kneeRad.
 */
export function solveFK(hipRad, kneeRad, l1 = L1, l2 = L2) {
  const y = -(l1 * Math.cos(hipRad) + l2 * Math.cos(hipRad + kneeRad));
  const z = -(l1 * Math.sin(hipRad) + l2 * Math.sin(hipRad + kneeRad));
  return { y, z };
}

/**
 * Planar 2-link inverse kinematics for target (y, z) relative to hip joint.
 * y is negative (downward), z is positive (forward).
 * kneeSign: -1 bends knee backward (-Z, classic dog/cat), +1 bends knee forward (+Z).
 */
export function solveIK(targetY, targetZ, kneeSign = -1, l1 = L1, l2 = L2) {
  let y = targetY;
  let z = targetZ;
  let r = Math.hypot(y, z);

  if (r < 1e-5) {
    y = -MIN_REACH;
    z = 0;
    r = MIN_REACH;
  } else if (r < MIN_REACH) {
    const scale = MIN_REACH / r;
    y *= scale;
    z *= scale;
    r = MIN_REACH;
  } else if (r > MAX_REACH) {
    const scale = MAX_REACH / r;
    y *= scale;
    z *= scale;
    r = MAX_REACH;
  }

  const cosKnee = Math.max(-1, Math.min(1, (r * r - l1 * l1 - l2 * l2) / (2 * l1 * l2)));
  const kneeRad = kneeSign * Math.acos(cosKnee);
  const alpha = Math.atan2(-z, -y);
  const beta = Math.atan2(l2 * Math.sin(kneeRad), l1 + l2 * Math.cos(kneeRad));
  const hipRad = alpha - beta;

  return { hipRad, kneeRad };
}

export const LEG_KEYS = ['fl', 'fr', 'rl', 'rr'];

const DEFAULT_TARGETS = {
  fl: { y: -STAND_HEIGHT, z: 0.4 },
  fr: { y: -STAND_HEIGHT, z: 0.4 },
  rl: { y: -STAND_HEIGHT, z: -0.4 },
  rr: { y: -STAND_HEIGHT, z: -0.4 },
};

function lerp(a, b, t) {
  return a + (b - a) * t;
}

/**
 * Compute 8-DOF leg joint angles + body/head/ear/tail offsets for any pet pose or gait.
 */
export function computeQuadrupedPose({
  action = 'stand',
  time = 0,
  moveThrottle = 0, // -1..1 forward/back
  moveTurn = 0, // -1..1 left/right
  speedPct = 70,
  pitchDeg = 0, // user posture slider -18..18 deg
  headYawDeg = 0, // ultrasonic scan / look around
} = {}) {
  const speedScale = 0.45 + (speedPct / 100) * 1.15;
  const targets = {
    fl: { ...DEFAULT_TARGETS.fl },
    fr: { ...DEFAULT_TARGETS.fr },
    rl: { ...DEFAULT_TARGETS.rl },
    rr: { ...DEFAULT_TARGETS.rr },
  };

  let bodyY = STAND_HEIGHT;
  let bodyPitch = (pitchDeg * Math.PI) / 180;
  let bodyRoll = 0;
  let bodyYaw = 0;
  let earWiggle = 0;
  let tailWag = Math.sin(time * 4.5) * 0.25;
  let headPitch = 0;
  let headYaw = (headYawDeg * Math.PI) / 180;
  let gaitLabel = 'STAND';

  const isMoving = Math.abs(moveThrottle) > 0.05 || Math.abs(moveTurn) > 0.05;

  if (isMoving && action !== 'sleep') {
    // Diagonal trot gait: (FL + RR) phase 0, (FR + RL) phase PI
    gaitLabel = Math.abs(moveTurn) > Math.abs(moveThrottle) ? 'TURN' : 'TROT';
    const omega = time * 8.5 * speedScale;
    const stride = 2.0 * moveThrottle;
    const turnStride = 1.6 * moveTurn;
    const liftH = 1.65;

    const legPhases = { fl: 0, rr: 0, fr: Math.PI, rl: Math.PI };
    for (const k of LEG_KEYS) {
      const isLeft = k === 'fl' || k === 'rl';
      const localStride = stride + (isLeft ? turnStride : -turnStride);
      const clampedStride = Math.max(-2.4, Math.min(2.4, localStride));
      const p = omega + legPhases[k];
      const swing = Math.sin(p);
      const lift = Math.max(0, Math.cos(p));
      targets[k].z += swing * clampedStride;
      targets[k].y += lift * liftH;
    }
    bodyY = STAND_HEIGHT + Math.sin(omega * 2) * 0.22;
    bodyRoll = Math.sin(omega) * 0.045;
    tailWag = Math.sin(time * 12) * 0.55;
    earWiggle = Math.sin(omega * 2) * 0.1;
  } else if (action === 'sit') {
    gaitLabel = 'SIT';
    targets.fl = { y: -6.8, z: 0.9 };
    targets.fr = { y: -6.8, z: 0.9 };
    targets.rl = { y: -3.2, z: 1.6 };
    targets.rr = { y: -3.2, z: 1.6 };
    bodyY = 5.0;
    bodyPitch -= 0.34;
    headPitch = 0.22;
    tailWag = Math.sin(time * 6) * 0.45;
  } else if (action === 'wave') {
    gaitLabel = 'WAVE';
    targets.fl = { y: -6.4, z: 0.5 };
    targets.rl = { y: -3.6, z: 1.2 };
    targets.rr = { y: -3.6, z: 1.2 };
    // Right front paw raised and waving!
    targets.fr = { y: -2.0 + Math.sin(time * 8.5) * 0.8, z: 4.5 };
    bodyY = 5.1;
    bodyPitch -= 0.26;
    bodyRoll = -0.08;
    headPitch = 0.16;
    earWiggle = Math.sin(time * 8.5) * 0.16;
    tailWag = Math.sin(time * 9) * 0.65;
  } else if (action === 'mambo') {
    gaitLabel = 'MAMBO';
    // Signature cute Manbo/Hakimi bounce & alternating paw groove
    const beat = time * 9.0;
    const bounce = Math.abs(Math.sin(beat));
    const sway = Math.sin(beat * 0.5);
    targets.fl = { y: -STAND_HEIGHT + Math.max(0, Math.sin(beat)) * 1.35, z: 0.8 * Math.cos(beat) };
    targets.fr = { y: -STAND_HEIGHT + Math.max(0, -Math.sin(beat)) * 1.35, z: -0.8 * Math.cos(beat) };
    targets.rl = { y: -STAND_HEIGHT + Math.max(0, -Math.sin(beat)) * 1.1, z: -0.5 };
    targets.rr = { y: -STAND_HEIGHT + Math.max(0, Math.sin(beat)) * 1.1, z: -0.5 };
    bodyY = STAND_HEIGHT - 0.45 + bounce * 0.75;
    bodyRoll = sway * 0.14;
    bodyPitch += Math.sin(beat) * 0.1;
    bodyYaw = sway * 0.12;
    earWiggle = Math.sin(beat * 2) * 0.28;
    tailWag = Math.sin(beat * 1.5) * 0.85;
  } else if (action === 'stretch') {
    gaitLabel = 'STRETCH';
    targets.fl = { y: -2.6, z: 3.4 };
    targets.fr = { y: -2.6, z: 3.4 };
    targets.rl = { y: -6.9, z: -1.4 };
    targets.rr = { y: -6.9, z: -1.4 };
    bodyY = 4.75;
    bodyPitch += 0.36;
    headPitch = -0.25;
    tailWag = Math.sin(time * 3.5) * 0.35;
  } else if (action === 'sleep') {
    gaitLabel = 'SLEEP';
    targets.fl = { y: -2.1, z: 1.5 };
    targets.fr = { y: -2.1, z: 1.5 };
    targets.rl = { y: -2.1, z: -1.2 };
    targets.rr = { y: -2.1, z: -1.2 };
    bodyY = 2.1 + Math.sin(time * 1.8) * 0.08;
    headPitch = -0.15;
    tailWag = Math.sin(time * 1.2) * 0.08;
  } else {
    // Idle gentle breathing
    bodyY = STAND_HEIGHT + Math.sin(time * 2.2) * 0.12;
    earWiggle = Math.sin(time * 1.7) * 0.05;
  }

  const joints = {};
  for (const k of LEG_KEYS) {
    joints[k] = solveIK(targets[k].y, targets[k].z, -1);
  }

  return {
    joints,
    targets,
    bodyY,
    bodyPitch,
    bodyRoll,
    bodyYaw,
    earWiggle,
    tailWag,
    headPitch,
    headYaw,
    gaitLabel,
  };
}

/**
 * Autonomous obstacle-avoidance state machine for Step 10 Auto Mode.
 * Emits active flowchart node IDs and drive commands.
 */
export class AutoPetController {
  constructor() {
    this.reset();
  }

  reset() {
    this.state = 'MEASURE';
    this.timer = 0;
    this.activeNode = 'measure';
    this.scanRightCm = 120;
    this.scanLeftCm = 120;
    this.turnDir = 1;
    this.justTurned = false;
    this.lastDist = 100;
    this.stuckFrames = 0;
    this.headYawDeg = 0;
    this.action = 'stand';
    this.throttle = 0;
    this.turn = 0;
    this.ledAlert = false;
    this.beep = false;
    this.mood = 'happy';
    this.statusText = 'Measuring distance';
  }

  step(dt, { frontDistCm, leftDistCm, rightDistCm }) {
    this.timer += dt;
    this.beep = false;
    const STOP_CM = 24;
    const TURN_NEED_CM = 22;

    switch (this.state) {
      case 'MEASURE': {
        this.headYawDeg = 0;
        this.activeNode = 'way_clear';
        if (frontDistCm >= STOP_CM && this.stuckFrames < 45) {
          this.state = 'TROT_ON';
          this.timer = 0;
          this.throttle = 0.9;
          this.turn = 0;
          this.justTurned = false;
          this.ledAlert = false;
          this.mood = 'happy';
          this.activeNode = 'drive_on';
          this.statusText = `Path clear (${frontDistCm.toFixed(1)} cm) · Trotting`;
        } else {
          this.state = 'ALERT_STOP';
          this.timer = 0;
          this.throttle = 0;
          this.turn = 0;
          this.ledAlert = true;
          this.beep = true;
          this.mood = 'alert';
          this.activeNode = 'stop_beep';
          this.statusText = `Obstacle at ${frontDistCm.toFixed(1)} cm · Stop & alert`;
        }
        break;
      }

      case 'TROT_ON': {
        this.headYawDeg = 0;
        this.throttle = 0.9;
        this.turn = 0;
        this.action = 'stand';
        this.activeNode = 'drive_on';
        this.mood = 'happy';
        if (Math.abs(frontDistCm - this.lastDist) < 0.04) {
          this.stuckFrames++;
        } else {
          this.stuckFrames = 0;
        }
        this.lastDist = frontDistCm;

        if (frontDistCm < STOP_CM || this.stuckFrames >= 45) {
          this.state = 'ALERT_STOP';
          this.timer = 0;
          this.throttle = 0;
          this.ledAlert = true;
          this.beep = true;
          this.mood = 'alert';
          this.activeNode = 'stop_beep';
          this.statusText = this.stuckFrames >= 45 ? 'Stuck detected · Backing off' : `Obstacle at ${frontDistCm.toFixed(1)} cm`;
        }
        break;
      }

      case 'ALERT_STOP': {
        this.throttle = 0;
        this.turn = 0;
        this.activeNode = this.timer < 0.25 ? 'stop_beep' : 'stuck_check';
        if (this.timer >= 0.45) {
          if (this.stuckFrames >= 45) {
            this.state = 'BACK_OFF';
            this.timer = 0;
            this.stuckFrames = 0;
            this.activeNode = 'back_off';
          } else {
            this.state = 'LOOK_RIGHT';
            this.timer = 0;
            this.activeNode = 'look_around';
          }
        }
        break;
      }

      case 'BACK_OFF': {
        this.throttle = -0.75;
        this.turn = 0;
        this.headYawDeg = 0;
        this.activeNode = 'back_off';
        this.statusText = 'Backing up safely';
        if (this.timer >= 0.65) {
          this.throttle = 0;
          this.state = 'LOOK_RIGHT';
          this.timer = 0;
        }
        break;
      }

      case 'LOOK_RIGHT': {
        this.throttle = 0;
        this.headYawDeg = lerp(0, -45, Math.min(1, this.timer / 0.35));
        this.activeNode = 'look_around';
        this.statusText = 'Scanning right side...';
        if (this.timer >= 0.45) {
          this.scanRightCm = rightDistCm;
          this.state = 'LOOK_LEFT';
          this.timer = 0;
        }
        break;
      }

      case 'LOOK_LEFT': {
        this.throttle = 0;
        this.headYawDeg = lerp(-45, 45, Math.min(1, this.timer / 0.45));
        this.activeNode = 'look_around';
        this.statusText = 'Scanning left side...';
        if (this.timer >= 0.55) {
          this.scanLeftCm = leftDistCm;
          this.headYawDeg = 0;
          this.state = 'DECIDE_TURN';
          this.timer = 0;
          this.activeNode = 'room_to_turn';
        }
        break;
      }

      case 'DECIDE_TURN': {
        this.activeNode = 'room_to_turn';
        if (Math.max(this.scanLeftCm, this.scanRightCm) < TURN_NEED_CM) {
          this.state = 'BACK_OFF';
          this.timer = 0;
          this.activeNode = 'back_again';
          this.statusText = 'Too tight · Backing up';
        } else {
          if (!this.justTurned) {
            this.turnDir = this.scanLeftCm >= this.scanRightCm ? 1 : -1;
            this.activeNode = 'pick_clear_side';
          } else {
            this.activeNode = 'same_way';
          }
          this.justTurned = true;
          this.state = 'TURN';
          this.timer = 0;
          this.statusText = `Left ${this.scanLeftCm.toFixed(0)} cm · Right ${this.scanRightCm.toFixed(0)} cm`;
        }
        break;
      }

      case 'TURN': {
        this.throttle = 0;
        this.turn = this.turnDir * 0.9;
        this.activeNode = 'do_turn';
        this.ledAlert = false;
        this.mood = 'happy';
        if (this.timer >= 0.65) {
          this.turn = 0;
          this.state = 'MEASURE';
          this.timer = 0;
        }
        break;
      }
    }

    return {
      action: this.action,
      throttle: this.throttle,
      turn: this.turn,
      headYawDeg: this.headYawDeg,
      ledAlert: this.ledAlert,
      beep: this.beep,
      mood: this.mood,
      activeNode: this.activeNode,
      statusText: this.statusText,
      scanLeftCm: this.scanLeftCm,
      scanRightCm: this.scanRightCm,
    };
  }
}
