import * as THREE from 'three';
import { L1, STAND_HEIGHT } from '../sim/ik.js';
import {
  buildChassisDeck,
  buildTopShell,
  buildMg90Servo,
  buildThighLink,
  buildShinLink,
  buildPca9685,
  buildStm32BluePill,
  buildEsp32DevKit,
  buildDogHeadAndOled,
  buildHcSr04,
  buildTtp223,
  buildBuzzerAndLed,
  buildPowerPack,
  buildWireBundles,
} from './components.js';

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const easeOutCubic = (t) => 1 - Math.pow(1 - clamp01(t), 3);
const easeInOutCubic = (t) => {
  const x = clamp01(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};
const easeOutBack = (t) => {
  const x = clamp01(t);
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
};
const subPhase = (p, start, end) => clamp01((p - start) / Math.max(1e-4, end - start));

function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function createRobotDog() {
  const root = new THREE.Group();

  const bodyRoot = new THREE.Group();
  bodyRoot.position.set(0, STAND_HEIGHT, 0);
  root.add(bodyRoot);

  const partGroups = {};

  // 1. CHASSIS + STANDOFFS + TAIL (Step 2)
  const {
    group: chassisGroup,
    tailPivot,
    rails: chassisRails,
    standoffs: chassisStandoffs,
    screws: chassisScrews,
  } = buildChassisDeck();
  chassisGroup.userData = {
    partId: 'chassis',
    step: 2,
    assembledPos: new THREE.Vector3(0, 0, 0),
    matPos: new THREE.Vector3(-8.5, 0.35, -4.5),
    explodeOffset: new THREE.Vector3(0, -0.7, 0),
  };
  bodyRoot.add(chassisGroup);
  partGroups.chassis = chassisGroup;

  // 2. HIP SERVOS (Step 2)
  const hipServosGroup = new THREE.Group();
  const hipCoords = [
    { key: 'fl', x: 4.35, z: 4.8, side: 1 },
    { key: 'fr', x: -4.35, z: 4.8, side: -1 },
    { key: 'rl', x: 4.35, z: -4.8, side: 1 },
    { key: 'rr', x: -4.35, z: -4.8, side: -1 },
  ];
  const hipServoMeshes = [];
  for (const hc of hipCoords) {
    const s = buildMg90Servo();
    s.rotation.z = hc.side > 0 ? -Math.PI / 2 : Math.PI / 2;
    const baseX = hc.x - hc.side * 0.65;
    s.position.set(baseX, -0.15, hc.z);
    s.userData.baseX = baseX;
    s.userData.side = hc.side;
    hipServosGroup.add(s);
    hipServoMeshes.push(s);
  }
  hipServosGroup.userData = {
    partId: 'servos_hip',
    step: 2,
    assembledPos: new THREE.Vector3(0, 0, 0),
    matPos: new THREE.Vector3(-9.5, 1.1, 3.0),
    explodeOffset: new THREE.Vector3(0, 0.35, 0),
  };
  bodyRoot.add(hipServosGroup);
  partGroups.servos_hip = hipServosGroup;

  // 3. LEGS (Thighs + Knee Servos + Shins + Paw Boots, Step 3)
  const legsGroup = new THREE.Group();
  const legPivots = {};
  for (const hc of hipCoords) {
    const hipPivot = new THREE.Group();
    const baseHipX = hc.x + hc.side * 0.45;
    hipPivot.position.set(baseHipX, -0.15, hc.z);
    hipPivot.userData.baseX = baseHipX;
    hipPivot.userData.side = hc.side;

    const thighGroup = new THREE.Group();
    const thighLink = buildThighLink(hc.side);
    thighGroup.add(thighLink);

    const kneeServo = buildMg90Servo();
    kneeServo.scale.setScalar(0.84);
    kneeServo.rotation.z = hc.side > 0 ? -Math.PI / 2 : Math.PI / 2;
    kneeServo.position.set(-hc.side * 0.25, -L1, 0);
    thighGroup.add(kneeServo);

    const shinGroup = new THREE.Group();
    const baseShinX = hc.side * 0.45;
    shinGroup.position.set(baseShinX, -L1, 0);
    shinGroup.userData.baseX = baseShinX;
    shinGroup.userData.side = hc.side;
    const shinLink = buildShinLink(hc.side);
    shinGroup.add(shinLink);

    thighGroup.add(shinGroup);
    hipPivot.add(thighGroup);
    legsGroup.add(hipPivot);

    legPivots[hc.key] = { hipPivot, thighGroup, shinGroup };
  }
  legsGroup.userData = {
    partId: 'legs',
    step: 3,
    assembledPos: new THREE.Vector3(0, 0, 0),
    matPos: new THREE.Vector3(-1.5, 1.2, 4.3),
    explodeOffset: new THREE.Vector3(0, -1.2, 0),
  };
  bodyRoot.add(legsGroup);
  partGroups.legs = legsGroup;

  // 4. PCA9685 DRIVER (Step 4)
  const { group: driverGroup, screws: driverScrews, headerBanks: driverBanks } = buildPca9685();
  driverGroup.position.set(0, 0.48, 3.2);
  driverGroup.userData = {
    partId: 'driver',
    step: 4,
    assembledPos: new THREE.Vector3(0, 0.48, 3.2),
    matPos: new THREE.Vector3(0.5, 0.35, -5.0),
    explodeOffset: new THREE.Vector3(0, 1.8, 0),
  };
  bodyRoot.add(driverGroup);
  partGroups.driver = driverGroup;

  // 5. CONTROLLER (STM32 Blue Pill vs ESP32 DevKit, Step 5)
  const controllerGroup = new THREE.Group();
  const stmMeshGroup = buildStm32BluePill();
  const espMeshGroup = buildEsp32DevKit();
  espMeshGroup.visible = false;
  controllerGroup.add(stmMeshGroup, espMeshGroup);
  controllerGroup.rotation.y = Math.PI / 2;
  controllerGroup.position.set(0, 1.95, -0.2);
  controllerGroup.userData = {
    partId: 'controller',
    step: 5,
    assembledPos: new THREE.Vector3(0, 1.95, -0.2),
    matPos: new THREE.Vector3(7.5, 0.35, -5.0),
    explodeOffset: new THREE.Vector3(0, 2.8, 0),
  };
  bodyRoot.add(controllerGroup);
  partGroups.controller = controllerGroup;

  // 6A. DOG-EAR HEAD & OLED FACE (Step 6)
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 1.45, 6.4);
  const { group: oledGroup, earL, earR, oledFace, oledScreen } = buildDogHeadAndOled();
  oledGroup.userData = {
    partId: 'oled',
    step: 6,
    assembledPos: new THREE.Vector3(0, 0, 0),
    matPos: new THREE.Vector3(8.5, 1.8, 1.1),
    explodeOffset: new THREE.Vector3(0, 1.5, 2.0),
  };
  headPivot.add(oledGroup);
  partGroups.oled = oledGroup;

  // 6B. HC-SR04 ULTRASONIC NOSE (Step 6)
  const { group: usGroup, beamCone } = buildHcSr04();
  usGroup.position.set(0, -1.05, 0.95);
  usGroup.userData = {
    partId: 'ultrasonic',
    step: 6,
    assembledPos: new THREE.Vector3(0, -1.05, 0.95),
    matPos: new THREE.Vector3(8.5, 0.8, 5.1),
    explodeOffset: new THREE.Vector3(0, 0.2, 2.8),
  };
  headPivot.add(usGroup);
  partGroups.ultrasonic = usGroup;

  // 6C. TTP223 HEAD TOUCH PAD (Step 6)
  const touchGroup = buildTtp223();
  touchGroup.position.set(0, 1.96, -0.1);
  touchGroup.userData = {
    partId: 'touch',
    step: 6,
    assembledPos: new THREE.Vector3(0, 1.96, -0.1),
    matPos: new THREE.Vector3(4.2, 0.35, 5.4),
    explodeOffset: new THREE.Vector3(0, 2.9, 1.2),
  };
  headPivot.add(touchGroup);
  partGroups.touch = touchGroup;

  bodyRoot.add(headPivot);

  // 6D. BUZZER + COLLAR LED + 220R (Step 6)
  const { group: audioLedGroup, ledMat } = buildBuzzerAndLed();
  audioLedGroup.userData = {
    partId: 'audio_led',
    step: 6,
    assembledPos: new THREE.Vector3(0, 0, 0),
    matPos: new THREE.Vector3(3.8, 0.55, 1.4),
    explodeOffset: new THREE.Vector3(0, 1.9, 0),
  };
  bodyRoot.add(audioLedGroup);
  partGroups.audio_led = audioLedGroup;

  // 7. POWER SYSTEM (Step 7)
  const {
    group: powerGroup,
    holder: powerHolder,
    cells: powerCells,
    buckGroup: powerBuck,
    swGroup: powerSwitch,
    swKnob: powerSwKnob,
  } = buildPowerPack();
  powerGroup.userData = {
    partId: 'power',
    step: 7,
    assembledPos: new THREE.Vector3(0, 0, 0),
    matPos: new THREE.Vector3(8.2, 1.0, -5.0),
    explodeOffset: new THREE.Vector3(0, 3.4, -0.8),
  };
  bodyRoot.add(powerGroup);
  partGroups.power = powerGroup;

  // 8. WIRES (Step 8)
  const { wiresGroup, wireGroups } = buildWireBundles();
  wiresGroup.userData = {
    partId: 'wires',
    step: 8,
    assembledPos: new THREE.Vector3(0, 0, 0),
    matPos: new THREE.Vector3(-8.2, 0.3, 6.0),
    explodeOffset: new THREE.Vector3(0, 2.2, 0),
  };
  bodyRoot.add(wiresGroup);
  partGroups.wires = wiresGroup;

  // 9. FINISHED MANBO / HAKIMI PET SHELL (Steps 9 & 10)
  const shellGroup = buildTopShell();
  shellGroup.userData = {
    partId: 'shell',
    step: 9,
    isShell: true,
    assembledPos: new THREE.Vector3(0, 0, 0),
    matPos: new THREE.Vector3(0, 0, 0),
    explodeOffset: new THREE.Vector3(0, 4.2, 0),
  };
  bodyRoot.add(shellGroup);
  partGroups.shell = shellGroup;

  // Save original material props on every mesh for clean ghosting/highlighting/X-Ray
  root.traverse((obj) => {
    if (obj.isMesh && obj.material) {
      obj.userData.origMat = {
        opacity: obj.material.opacity ?? 1,
        transparent: Boolean(obj.material.transparent),
        emissive: obj.material.emissive ? obj.material.emissive.clone() : null,
        emissiveIntensity: obj.material.emissiveIntensity ?? 0,
      };
    }
  });

  // Damped internal states
  let currentExplode = 0;
  const smoothPose = {
    bodyY: STAND_HEIGHT,
    bodyPitch: 0,
    bodyRoll: 0,
    bodyYaw: 0,
    tailWag: 0,
    headPitch: 0,
    headYaw: 0,
    earWiggle: 0,
    joints: {
      fl: { hipRad: 0, kneeRad: 0 },
      fr: { hipRad: 0, kneeRad: 0 },
      rl: { hipRad: 0, kneeRad: 0 },
      rr: { hipRad: 0, kneeRad: 0 },
    },
  };

  function setBoard(board) {
    stmMeshGroup.visible = board === 'stm32';
    espMeshGroup.visible = board === 'esp32';
  }

  function setLedState(on) {
    ledMat.emissive.setHex(on ? 0xff2a2a : 0x000000);
    ledMat.emissiveIntensity = on ? 2.0 : 0;
  }

  function setBeamVisible(visible, distCm = 120) {
    beamCone.visible = visible;
    if (visible) {
      const clamped = Math.max(4, Math.min(28, distCm * 0.42));
      beamCone.scale.set(clamped / 22, clamped / 22, clamped / 22);
    }
  }

  function applyPose(pose, dt = 0.016, immediate = false) {
    const k = immediate ? 1 : 1 - Math.exp(-12 * Math.max(0.001, dt));
    smoothPose.bodyY = lerp(smoothPose.bodyY, pose.bodyY, k);
    smoothPose.bodyPitch = lerp(smoothPose.bodyPitch, pose.bodyPitch, k);
    smoothPose.bodyRoll = lerp(smoothPose.bodyRoll, pose.bodyRoll, k);
    smoothPose.bodyYaw = lerp(smoothPose.bodyYaw, pose.bodyYaw, k);
    smoothPose.tailWag = lerp(smoothPose.tailWag, pose.tailWag, k);
    smoothPose.headPitch = lerp(smoothPose.headPitch, pose.headPitch, k);
    smoothPose.headYaw = lerp(smoothPose.headYaw, pose.headYaw, k);
    smoothPose.earWiggle = lerp(smoothPose.earWiggle, pose.earWiggle, k);

    bodyRoot.position.y = smoothPose.bodyY;
    bodyRoot.rotation.set(smoothPose.bodyPitch, smoothPose.bodyYaw, smoothPose.bodyRoll);
    tailPivot.rotation.z = smoothPose.tailWag;
    headPivot.rotation.set(smoothPose.headPitch, smoothPose.headYaw, 0);
    earL.rotation.z = -0.24 - smoothPose.earWiggle;
    earR.rotation.z = 0.24 + smoothPose.earWiggle;

    for (const [legKey, j] of Object.entries(pose.joints)) {
      const p = legPivots[legKey];
      const sp = smoothPose.joints[legKey];
      if (!p || !sp) continue;
      sp.hipRad = lerp(sp.hipRad, j.hipRad, k);
      sp.kneeRad = lerp(sp.kneeRad, j.kneeRad, k);
      p.thighGroup.rotation.x = sp.hipRad;
      p.shinGroup.rotation.x = sp.kneeRad;
    }
  }

  function resetSubPartTransforms() {
    chassisGroup.rotation.set(0, 0, 0);
    chassisRails.forEach((r) => (r.position.x = r.userData.baseX));
    chassisStandoffs.forEach((s) => (s.position.y = s.userData.baseY));
    chassisScrews.forEach((sc) => {
      sc.position.y = sc.userData.baseY;
      sc.rotation.y = 0;
    });
    hipServoMeshes.forEach((s) => (s.position.x = s.userData.baseX));
    for (const p of Object.values(legPivots)) {
      p.hipPivot.position.x = p.hipPivot.userData.baseX;
      p.shinGroup.position.x = p.shinGroup.userData.baseX;
    }
    driverGroup.rotation.set(0, 0, 0);
    driverScrews.forEach((sc) => {
      sc.position.y = sc.userData.baseY;
      sc.rotation.y = 0;
    });
    controllerGroup.rotation.set(0, Math.PI / 2, 0);
    powerHolder.position.y = powerHolder.userData.baseY;
    powerCells.forEach((c) => (c.position.y = c.userData.baseY));
    powerBuck.position.y = powerBuck.userData.baseY;
    powerSwitch.position.y = powerSwitch.userData.baseY;
    powerSwKnob.position.z = 0.18;

    for (const wg of Object.values(wireGroups)) {
      wg.traverse((obj) => {
        if (obj.userData.isWireTube && obj.geometry) {
          obj.geometry.setDrawRange(0, Infinity);
        }
        if (obj.userData.plugRole) {
          obj.scale.setScalar(1);
        }
      });
    }
  }

  function applyBuildState({
    stepNum,
    isMatLayout,
    explodeAmt,
    highlightPartId,
    highlightWireId,
    animPhase,
    isPlaying = false,
    shellXray = false,
    dt = 0.016,
  }) {
    // Smoothly damp exploded view amount
    const expK = 1 - Math.exp(-8.5 * Math.max(0.001, dt));
    currentExplode = lerp(currentExplode, explodeAmt, expK);

    resetSubPartTransforms();

    if (isMatLayout) {
      bodyRoot.position.set(0, 0, 0);
      bodyRoot.rotation.set(0, 0, 0);
      headPivot.position.set(0, 0, 0);
      headPivot.rotation.set(0, 0, 0);
      tailPivot.rotation.set(0, 0, 0);
      for (const p of Object.values(legPivots)) {
        p.thighGroup.rotation.set(0, 0, 0);
        p.shinGroup.rotation.set(0, 0, 0);
      }
    } else {
      headPivot.position.set(0, 1.45, 6.4);
    }

    for (const [id, grp] of Object.entries(partGroups)) {
      const meta = grp.userData;
      if (isMatLayout) {
        grp.visible = !meta.isShell;
        grp.position.copy(meta.matPos);
      } else {
        grp.visible = meta.step <= stepNum;
        const targetPos = meta.assembledPos.clone().addScaledVector(meta.explodeOffset, currentExplode);
        grp.position.copy(targetPos);
      }
    }

    let activeTaskIndex = -1;
    let activeAutoWireId = null;
    let stepSelfTestLed = null;
    let stepSelfTestPose = null;

    // Staged mechanical choreography when playing or mid-animation
    if (!isMatLayout && (isPlaying || animPhase < 0.999)) {
      const p = clamp01(animPhase);

      if (stepNum === 2) {
        // Step 02: Deck + rails -> Standoffs & spinning screws -> Horizontal hip servos
        const pDeck = easeOutCubic(subPhase(p, 0, 0.28));
        chassisGroup.position.y += (1 - pDeck) * 3.0;
        chassisRails.forEach((r) => {
          r.position.x = r.userData.baseX + r.userData.side * (1 - pDeck) * 1.8;
        });

        const pStandoffs = subPhase(p, 0.24, 0.62);
        chassisStandoffs.forEach((st, i) => {
          const t = easeOutBack(subPhase(pStandoffs, i * 0.06, i * 0.06 + 0.45));
          st.position.y = st.userData.baseY + (1 - t) * 2.4;
        });
        chassisScrews.forEach((sc, i) => {
          const t = easeOutCubic(subPhase(pStandoffs, i * 0.06 + 0.15, i * 0.06 + 0.6));
          sc.position.y = sc.userData.baseY + (1 - t) * 2.6;
          sc.rotation.y = (1 - t) * Math.PI * 2.5;
        });

        const pServos = subPhase(p, 0.58, 1.0);
        hipServoMeshes.forEach((s, i) => {
          const t = easeOutBack(subPhase(pServos, i * 0.14, i * 0.14 + 0.5));
          s.position.x = s.userData.baseX + s.userData.side * (1 - t) * 2.5;
        });

        activeTaskIndex = p < 0.55 ? 0 : p < 0.82 ? 1 : 2;
      } else if (stepNum === 3) {
        // Step 03: Thighs slide in -> Shins slide in -> Calibration flex
        const pThigh = subPhase(p, 0, 0.45);
        const pShin = subPhase(p, 0.42, 0.82);
        const pFlex = subPhase(p, 0.8, 1.0);

        Object.values(legPivots).forEach((lp, i) => {
          const t1 = easeOutBack(subPhase(pThigh, i * 0.12, i * 0.12 + 0.52));
          lp.hipPivot.position.x = lp.hipPivot.userData.baseX + lp.hipPivot.userData.side * (1 - t1) * 2.6;

          const t2 = easeOutBack(subPhase(pShin, i * 0.12, i * 0.12 + 0.52));
          lp.shinGroup.position.x = lp.shinGroup.userData.baseX + lp.shinGroup.userData.side * (1 - t2) * 2.1;
        });

        if (pFlex > 0) {
          stepSelfTestPose = { flex: Math.sin(pFlex * Math.PI * 2) * 0.16 };
        }
        activeTaskIndex = p < 0.45 ? 0 : p < 0.82 ? 1 : 2;
      } else if (stepNum === 4) {
        // Step 04: PCA9685 lowers & levels + 4 screws spin -> Header banks pulse
        const pBoard = easeOutCubic(subPhase(p, 0, 0.52));
        driverGroup.position.y += (1 - pBoard) * 3.2;
        driverGroup.rotation.x = (1 - pBoard) * 0.22;

        driverScrews.forEach((sc, i) => {
          const t = easeOutCubic(subPhase(p, 0.28 + i * 0.05, 0.55 + i * 0.05));
          sc.position.y = sc.userData.baseY + (1 - t) * 2.0;
          sc.rotation.y = (1 - t) * Math.PI * 2.2;
        });

        activeTaskIndex = p < 0.55 ? 0 : 1;
      } else if (stepNum === 5) {
        // Step 05: Controller drops onto center headers with gentle settle
        const t = easeOutBack(subPhase(p, 0, 0.65));
        controllerGroup.position.y += (1 - t) * 3.4;
        activeTaskIndex = p < 0.65 ? 0 : 1;
      } else if (stepNum === 6) {
        // Step 06: Head+OLED -> Ultrasonic -> Touch -> Buzzer+LED flash
        const tHead = easeOutBack(subPhase(p, 0, 0.36));
        oledGroup.position.z += (1 - tHead) * 3.0;
        earL.rotation.z = -0.24 - Math.sin(tHead * Math.PI) * 0.22;
        earR.rotation.z = 0.24 + Math.sin(tHead * Math.PI) * 0.22;

        const tUs = easeOutBack(subPhase(p, 0.32, 0.64));
        usGroup.position.z += (1 - tUs) * 2.6;

        const tTouch = easeOutCubic(subPhase(p, 0.58, 0.82));
        touchGroup.position.y += (1 - tTouch) * 2.4;

        const tLed = easeOutCubic(subPhase(p, 0.72, 0.98));
        audioLedGroup.position.y += (1 - tLed) * 2.0;
        if (p > 0.82) stepSelfTestLed = true;

        activeTaskIndex = p < 0.34 ? 0 : p < 0.62 ? 1 : p < 0.82 ? 2 : 3;
      } else if (stepNum === 7) {
        // Step 07: Cradle -> Cell 1 & Cell 2 -> Buck -> Slide switch ON
        const tHolder = easeOutCubic(subPhase(p, 0, 0.3));
        powerHolder.position.y = powerHolder.userData.baseY + (1 - tHolder) * 3.0;

        powerCells.forEach((cell, i) => {
          const tc = easeOutBack(subPhase(p, 0.25 + i * 0.14, 0.55 + i * 0.14));
          cell.position.y = cell.userData.baseY + (1 - tc) * 2.8;
        });

        const tBuck = easeOutCubic(subPhase(p, 0.45, 0.75));
        powerBuck.position.y = powerBuck.userData.baseY + (1 - tBuck) * 2.4;

        const tSw = easeOutCubic(subPhase(p, 0.66, 0.88));
        powerSwitch.position.y = powerSwitch.userData.baseY + (1 - tSw) * 2.0;

        const tKnob = easeInOutCubic(subPhase(p, 0.86, 1.0));
        powerSwKnob.position.z = lerp(-0.22, 0.18, tKnob);

        activeTaskIndex = p < 0.3 ? 0 : p < 0.55 ? 1 : p < 0.8 ? 2 : 3;
      } else if (stepNum === 8) {
        // Step 08: Progressive 7-bundle cable drawing
        const wireOrder = [
          'wire_i2c_driver',
          'wire_i2c_oled',
          'wire_us',
          'wire_touch',
          'wire_buzzer',
          'wire_led',
          'wire_power',
        ];
        const slice = 1 / wireOrder.length;
        const activeIdx = Math.min(wireOrder.length - 1, Math.floor(p / slice));
        activeAutoWireId = wireOrder[activeIdx];

        wireOrder.forEach((wid, idx) => {
          const wg = wireGroups[wid];
          if (!wg) return;
          const localT = clamp01((p - idx * slice) / slice);
          const drawT = easeInOutCubic(localT);

          wg.traverse((obj) => {
            if (obj.userData.isWireTube && obj.geometry) {
              const count = Math.floor(obj.userData.fullDrawCount * drawT);
              obj.geometry.setDrawRange(0, count);
            }
            if (obj.userData.plugRole === 'start') {
              obj.scale.setScalar(localT > 0.02 ? Math.min(1, localT * 6) : 0.001);
            } else if (obj.userData.plugRole === 'end') {
              obj.scale.setScalar(localT > 0.82 ? Math.min(1, (localT - 0.82) * 6) : 0.001);
            }
          });
        });
      } else if (stepNum === 9) {
        // Step 09: Top pet shell glides down & snaps on -> Head look + tail wag POST
        const tShell = easeOutCubic(subPhase(p, 0, 0.45));
        shellGroup.position.y += (1 - tShell) * 4.8;
        const pTest = subPhase(p, 0.45, 1.0);
        if (pTest > 0) {
          stepSelfTestPose = {
            headYaw: Math.sin(pTest * Math.PI * 2) * 0.38,
            tailWag: Math.sin(pTest * Math.PI * 6) * 0.5,
          };
        }
        activeTaskIndex = p < 0.3 ? 0 : p < 0.6 ? 1 : p < 0.85 ? 2 : 3;
      }
    }

    // Highlighting / Ghosting / X-Ray
    const effectiveWireHL = highlightWireId || activeAutoWireId;
    const hasPartHL = Boolean(highlightPartId);
    const hasWireHL = Boolean(effectiveWireHL);

    for (const [id, grp] of Object.entries(partGroups)) {
      if (id === 'wires' && hasWireHL) continue;
      const isHighlighted = hasPartHL && id === highlightPartId;
      const dim = (hasPartHL && !isHighlighted) || hasWireHL;
      const isXrayShell = grp.userData.isShell && shellXray;

      grp.traverse((obj) => {
        if (!obj.isMesh || !obj.userData.origMat || obj === beamCone || obj === oledScreen) return;
        const orig = obj.userData.origMat;
        if (isXrayShell) {
          obj.material.transparent = true;
          obj.material.opacity = 0.24;
          obj.material.depthWrite = false;
          if (obj.material.emissive) obj.material.emissiveIntensity = 0;
        } else if (dim) {
          obj.material.transparent = true;
          obj.material.opacity = 0.22;
          obj.material.depthWrite = true;
          if (obj.material.emissive) obj.material.emissiveIntensity = 0;
        } else {
          obj.material.transparent = orig.transparent;
          obj.material.opacity = orig.opacity;
          obj.material.depthWrite = true;
          if (obj.material.emissive) {
            obj.material.emissive.copy(isHighlighted ? new THREE.Color(0xfdd062) : orig.emissive);
            obj.material.emissiveIntensity = isHighlighted ? 0.35 : orig.emissiveIntensity;
          }
        }
      });
    }

    // Step 04 header bank sequential sweep highlight
    if (stepNum === 4 && (isPlaying || animPhase < 0.999) && animPhase > 0.52) {
      const bankIdx = Math.min(3, Math.floor(((animPhase - 0.52) / 0.48) * 4));
      driverBanks.forEach((bank, idx) => {
        bank.traverse((obj) => {
          if (obj.isMesh && obj.material && obj.material.emissive) {
            obj.material.emissive.setHex(idx === bankIdx ? 0xfdd062 : 0x000000);
            obj.material.emissiveIntensity = idx === bankIdx ? 0.5 : 0;
          }
        });
      });
    }

    for (const [wid, wgrp] of Object.entries(wireGroups)) {
      const isActive = !hasWireHL || wid === effectiveWireHL;
      wgrp.traverse((obj) => {
        if (!obj.isMesh || !obj.userData.origMat) return;
        obj.material.transparent = !isActive;
        obj.material.opacity = isActive ? 1 : 0.14;
        if (obj.material.emissive) {
          obj.material.emissive.setHex(hasWireHL && wid === effectiveWireHL ? 0xfdd062 : 0x000000);
          obj.material.emissiveIntensity = hasWireHL && wid === effectiveWireHL ? 0.55 : 0;
        }
      });
    }

    return { activeTaskIndex, activeAutoWireId, stepSelfTestLed, stepSelfTestPose };
  }

  return {
    root,
    bodyRoot,
    partGroups,
    oledFace,
    setBoard,
    setLedState,
    setBeamVisible,
    applyPose,
    applyBuildState,
  };
}
