import assert from 'node:assert/strict';
import { solveIK, solveFK, computeQuadrupedPose, AutoPetController, STAND_HEIGHT } from '../src/sim/ik.js';

// 1. Verify IK -> FK roundtrip across reachable targets
const samples = [
  { y: -STAND_HEIGHT, z: 0 },
  { y: -STAND_HEIGHT, z: 1.8 },
  { y: -STAND_HEIGHT, z: -1.8 },
  { y: -4.0, z: 2.2 },
  { y: -7.5, z: -0.9 },
];

for (const s of samples) {
  const { hipRad, kneeRad } = solveIK(s.y, s.z, -1);
  const fk = solveFK(hipRad, kneeRad);
  assert.ok(Math.abs(fk.y - s.y) < 1e-4, `FK y mismatch for (${s.y}, ${s.z}): got ${fk.y}`);
  assert.ok(Math.abs(fk.z - s.z) < 1e-4, `FK z mismatch for (${s.y}, ${s.z}): got ${fk.z}`);
  assert.ok(kneeRad <= 0, `Expected backward-bending knee (kneeRad <= 0), got ${kneeRad}`);
}

// 2. Verify reach clamping does not produce NaN
const extreme = solveIK(-20, 15, -1);
assert.ok(Number.isFinite(extreme.hipRad) && Number.isFinite(extreme.kneeRad), 'Extreme target must clamp cleanly');

// 3. Verify all pet poses produce finite joint angles
for (const action of ['stand', 'sit', 'wave', 'mambo', 'stretch', 'sleep']) {
  const pose = computeQuadrupedPose({ action, time: 1.25 });
  for (const k of ['fl', 'fr', 'rl', 'rr']) {
    assert.ok(Number.isFinite(pose.joints[k].hipRad), `${action} ${k} hip finite`);
    assert.ok(Number.isFinite(pose.joints[k].kneeRad), `${action} ${k} knee finite`);
  }
}

// 4. Verify autonomous obstacle avoidance state transitions
const auto = new AutoPetController();
let out = auto.step(0.1, { frontDistCm: 65, leftDistCm: 80, rightDistCm: 50 });
assert.equal(out.activeNode, 'drive_on', 'Clear path should trot forward');
assert.ok(out.throttle > 0, 'Should move forward when path is clear');

out = auto.step(0.1, { frontDistCm: 15, leftDistCm: 80, rightDistCm: 35 });
assert.equal(out.activeNode, 'stop_beep', 'Close obstacle should stop and alert');
assert.equal(out.throttle, 0, 'Should stop immediately');

// Advance through alert -> scan right -> scan left -> decide turn
for (let i = 0; i < 20; i++) {
  out = auto.step(0.1, { frontDistCm: 15, leftDistCm: 80, rightDistCm: 35 });
}
assert.ok(out.turn > 0, 'Should turn left where there is more room (80 vs 35 cm)');

console.log('All ManboKit IK & autonomous state machine checks passed.');
