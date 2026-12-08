import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {
  createOledFace,
  createPcbTexture,
  createBatteryWrapTexture,
  createTransducerMeshTexture,
} from './textures.js';
import { L1, L2 } from '../sim/ik.js';

// Shared PBR materials factory (each mesh gets a clone so opacity/emissive highlighting stays isolated)
const MAT = {
  cream: new THREE.MeshStandardMaterial({ color: 0xf4efe0, roughness: 0.36, metalness: 0.04 }),
  creamWarm: new THREE.MeshStandardMaterial({ color: 0xebe4d1, roughness: 0.42, metalness: 0.04 }),
  amber: new THREE.MeshStandardMaterial({ color: 0xf6c047, roughness: 0.32, metalness: 0.06 }),
  amberDeep: new THREE.MeshStandardMaterial({ color: 0xe3a52b, roughness: 0.35, metalness: 0.08 }),
  navy: new THREE.MeshStandardMaterial({ color: 0x1e3a5c, roughness: 0.4, metalness: 0.12 }),
  servoBlue: new THREE.MeshStandardMaterial({ color: 0x184378, roughness: 0.32, metalness: 0.08 }),
  brass: new THREE.MeshStandardMaterial({ color: 0xd4a644, roughness: 0.25, metalness: 0.85 }),
  gold: new THREE.MeshStandardMaterial({ color: 0xe8be54, roughness: 0.22, metalness: 0.9 }),
  silver: new THREE.MeshStandardMaterial({ color: 0xd5dbe3, roughness: 0.22, metalness: 0.88 }),
  darkSteel: new THREE.MeshStandardMaterial({ color: 0x3b424d, roughness: 0.35, metalness: 0.72 }),
  darkPlastic: new THREE.MeshStandardMaterial({ color: 0x20252f, roughness: 0.55, metalness: 0.1 }),
  rubber: new THREE.MeshStandardMaterial({ color: 0x1b1e24, roughness: 0.82, metalness: 0.02 }),
  greenTerm: new THREE.MeshStandardMaterial({ color: 0x1f9a78, roughness: 0.38, metalness: 0.05 }),
  whiteHorn: new THREE.MeshStandardMaterial({ color: 0xf7f5ee, roughness: 0.3, metalness: 0.02 }),
};

function makeRoundedBox(w, h, d, r, mat, seg = 3) {
  const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, seg, r), mat.clone());
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

function makeCyl(rTop, rBot, h, seg, mat) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, h, seg), mat.clone());
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

function makeScrew(r = 0.16) {
  const g = new THREE.Group();
  const head = makeCyl(r, r, r * 0.65, 12, MAT.silver);
  g.add(head);
  const slot1 = makeRoundedBox(r * 1.15, r * 0.22, r * 0.22, 0.02, MAT.darkSteel, 1);
  slot1.position.y = r * 0.3;
  const slot2 = makeRoundedBox(r * 0.22, r * 0.22, r * 1.15, 0.02, MAT.darkSteel, 1);
  slot2.position.y = r * 0.3;
  g.add(slot1, slot2);
  return g;
}

function makePinHeaderRow(count, pitch = 0.22, baseColor = 0x20252f, pinLen = 0.42) {
  const g = new THREE.Group();
  const base = makeRoundedBox(
    count * pitch,
    0.2,
    pitch,
    0.03,
    new THREE.MeshStandardMaterial({ color: baseColor, roughness: 0.5 }),
    1
  );
  base.position.y = 0.1;
  g.add(base);

  const pinGeo = new THREE.BoxGeometry(0.055, pinLen, 0.055);
  for (let i = 0; i < count; i++) {
    const pin = new THREE.Mesh(pinGeo, MAT.gold.clone());
    pin.position.set((i - (count - 1) / 2) * pitch, 0.1 + pinLen / 2, 0);
    pin.castShadow = true;
    g.add(pin);
  }
  return g;
}

function makeElectrolyticCap(r = 0.34, h = 0.78) {
  const g = new THREE.Group();
  const body = makeCyl(r, r, h, 18, MAT.darkPlastic);
  body.position.y = h / 2;
  const top = makeCyl(r * 0.88, r * 0.88, 0.04, 18, MAT.silver);
  top.position.y = h + 0.01;
  const stripe = makeRoundedBox(r * 0.3, h * 0.92, 0.06, 0.01, MAT.whiteHorn, 1);
  stripe.position.set(0, h / 2, r * 0.96);
  g.add(body, top, stripe);
  return g;
}

function makeCapsuleShape(len, width) {
  const r = width / 2;
  const s = new THREE.Shape();
  s.absarc(0, 0, r, 0, Math.PI, false);
  s.lineTo(-r, -len);
  s.absarc(0, -len, r, Math.PI, Math.PI * 2, false);
  s.lineTo(r, 0);
  return s;
}

export function buildChassisDeck() {
  const g = new THREE.Group();

  // Main rounded cream chassis deck
  const deck = makeRoundedBox(8.2, 0.34, 13.8, 0.14, MAT.cream, 3);
  g.add(deck);

  // Subtle recessed top pocket & weight-saving center slot accent
  const centerInlay = makeRoundedBox(4.8, 0.06, 8.6, 0.06, MAT.creamWarm, 2);
  centerInlay.position.y = 0.16;
  g.add(centerInlay);

  // Chamfered amber side bumpers
  const rails = [];
  for (const side of [-1, 1]) {
    const rail = makeRoundedBox(0.42, 0.48, 12.6, 0.14, MAT.amber, 2);
    rail.position.set(side * 4.05, 0.1, 0);
    rail.userData.baseX = side * 4.05;
    rail.userData.side = side;
    g.add(rail);
    rails.push(rail);
  }

  // 8 Hex brass standoffs with M2 Phillips screws on top
  const standoffCoords = [
    [-3.4, 5.6],
    [3.4, 5.6],
    [-3.4, 1.5],
    [3.4, 1.5],
    [-3.4, -2.5],
    [3.4, -2.5],
    [-3.4, -5.8],
    [3.4, -5.8],
  ];
  const standoffs = [];
  const screws = [];
  for (const [sx, sz] of standoffCoords) {
    const st = makeCyl(0.22, 0.22, 1.8, 6, MAT.brass);
    st.position.set(sx, 1.05, sz);
    st.userData.baseY = 1.05;
    const scr = makeScrew(0.16);
    scr.position.set(sx, 1.98, sz);
    scr.userData.baseY = 1.98;
    g.add(st, scr);
    standoffs.push(st);
    screws.push(scr);
  }

  // Sculpted curved wagging dog tail
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.55, -6.75);
  const tailBase = makeRoundedBox(0.62, 1.3, 0.62, 0.22, MAT.cream, 2);
  tailBase.position.set(0, 0.55, -0.25);
  tailBase.rotation.x = -0.38;
  const tailTip = makeRoundedBox(0.72, 1.15, 0.72, 0.28, MAT.amber, 2);
  tailTip.position.set(0, 1.48, -0.72);
  tailTip.rotation.x = -0.62;
  tailPivot.add(tailBase, tailTip);
  g.add(tailPivot);

  return { group: g, tailPivot, rails, standoffs, screws };
}

export function buildTopShell() {
  const g = new THREE.Group();

  // Rounded cute pet back carapace
  const shellMain = makeRoundedBox(7.8, 2.35, 11.4, 0.95, MAT.cream, 4);
  shellMain.position.set(0, 2.55, -0.45);
  g.add(shellMain);

  // Warm amber racing/saddle stripe down the spine
  const saddle = makeRoundedBox(2.2, 0.22, 9.4, 0.1, MAT.amber, 2);
  saddle.position.set(0, 3.68, -0.5);
  g.add(saddle);

  // Side sculpted cheeks/fairings + cooling louvers
  for (const side of [-1, 1]) {
    const fairing = makeRoundedBox(0.55, 1.35, 8.8, 0.25, MAT.creamWarm, 3);
    fairing.position.set(side * 3.85, 2.05, -0.4);
    g.add(fairing);

    for (let i = 0; i < 3; i++) {
      const louver = makeRoundedBox(0.14, 0.55, 0.34, 0.05, MAT.navy, 1);
      louver.position.set(side * 4.12, 2.1, 1.6 - i * 0.9);
      louver.rotation.x = 0.25;
      g.add(louver);
    }
  }

  // Cute amber paw-print badge on top back
  const pad = makeCyl(0.42, 0.42, 0.08, 16, MAT.amberDeep);
  pad.position.set(0, 3.79, -3.2);
  g.add(pad);
  for (const [tx, tz] of [
    [-0.45, -3.72],
    [-0.16, -3.88],
    [0.16, -3.88],
    [0.45, -3.72],
  ]) {
    const toe = makeCyl(0.14, 0.14, 0.08, 12, MAT.amberDeep);
    toe.position.set(tx, 3.79, tz);
    g.add(toe);
  }

  // Neck collar ring
  const collar = makeRoundedBox(5.6, 0.7, 1.2, 0.3, MAT.navy, 3);
  collar.position.set(0, 2.05, 5.25);
  g.add(collar);

  return g;
}

export function buildMg90Servo() {
  const g = new THREE.Group();
  const body = makeRoundedBox(1.22, 2.22, 2.26, 0.12, MAT.servoBlue, 2);
  g.add(body);

  // Mounting flange with 2 silver screws
  const ears = makeRoundedBox(1.26, 0.24, 3.24, 0.06, MAT.servoBlue, 2);
  ears.position.y = 0.56;
  g.add(ears);
  for (const ez of [-1.42, 1.42]) {
    const scr = makeScrew(0.12);
    scr.position.set(0, 0.7, ez);
    g.add(scr);
  }

  // Stepped gearbox dome
  const gearMain = makeCyl(0.56, 0.58, 0.48, 20, MAT.servoBlue);
  gearMain.position.set(0, 1.28, 0.45);
  const gearSub = makeCyl(0.28, 0.28, 0.48, 14, MAT.servoBlue);
  gearSub.position.set(0, 1.28, -0.15);
  g.add(gearMain, gearSub);

  // Brass splined shaft + white servo horn
  const shaft = makeCyl(0.22, 0.22, 0.28, 16, MAT.brass);
  shaft.position.set(0, 1.62, 0.45);
  const horn = makeRoundedBox(0.45, 0.16, 1.4, 0.07, MAT.whiteHorn, 2);
  horn.position.set(0, 1.72, 0.15);
  const hornScrew = makeScrew(0.11);
  hornScrew.position.set(0, 1.82, 0.45);
  g.add(shaft, horn, hornScrew);

  // 3-color pigtail wire stub
  const colors = [0x4a2e1b, 0xd62828, 0xf77f00];
  colors.forEach((c, idx) => {
    const lead = makeCyl(0.055, 0.055, 0.55, 8, new THREE.MeshStandardMaterial({ color: c, roughness: 0.5 }));
    lead.rotation.x = Math.PI / 2;
    lead.position.set((idx - 1) * 0.12, -0.75, -1.35);
    g.add(lead);
  });

  return g;
}

export function buildThighLink(side) {
  const g = new THREE.Group();
  const shape = makeCapsuleShape(L1, 1.45);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.52,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.08,
    bevelSegments: 2,
    curveSegments: 14,
  });
  geo.rotateY(Math.PI / 2);
  geo.translate(-0.26, 0, 0);
  const thigh = new THREE.Mesh(geo, MAT.cream.clone());
  thigh.castShadow = true;
  thigh.receiveShadow = true;
  g.add(thigh);

  // Amber side accent inlay
  const inlay = makeRoundedBox(0.14, L1 * 0.58, 0.48, 0.06, MAT.amber, 2);
  inlay.position.set(side * 0.31, -L1 * 0.5, 0);
  g.add(inlay);

  // Brass hip & knee joint bolts
  for (const jy of [0, -L1]) {
    const bolt = makeCyl(0.24, 0.24, 0.85, 12, MAT.brass);
    bolt.rotation.z = Math.PI / 2;
    bolt.position.set(0, jy, 0);
    g.add(bolt);
  }
  return g;
}

export function buildShinLink(side) {
  const g = new THREE.Group();
  const shinLen = L2 - 0.55;
  const shape = makeCapsuleShape(shinLen, 1.08);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.44,
    bevelEnabled: true,
    bevelThickness: 0.07,
    bevelSize: 0.07,
    bevelSegments: 2,
    curveSegments: 14,
  });
  geo.rotateY(Math.PI / 2);
  geo.translate(-0.22, 0, 0);
  const shin = new THREE.Mesh(geo, MAT.navy.clone());
  shin.castShadow = true;
  shin.receiveShadow = true;
  g.add(shin);

  // Contoured matte-rubber paw boot flush at y = -L2
  const pawBoot = makeRoundedBox(0.86, 0.68, 1.32, 0.26, MAT.rubber, 3);
  pawBoot.position.set(0, -L2 + 0.34, 0.16);
  g.add(pawBoot);

  // Cute amber toe bumper on front of paw
  const toeTrim = makeRoundedBox(0.62, 0.22, 0.35, 0.08, MAT.amber, 2);
  toeTrim.position.set(0, -L2 + 0.24, 0.72);
  g.add(toeTrim);

  // Knee screw detail
  const scr = makeScrew(0.15);
  scr.rotation.z = side > 0 ? -Math.PI / 2 : Math.PI / 2;
  scr.position.set(side * 0.34, 0, 0);
  g.add(scr);

  return g;
}

export function buildPca9685() {
  const g = new THREE.Group();
  const pcb = makeRoundedBox(4.8, 0.2, 2.6, 0.06, new THREE.MeshStandardMaterial({ map: createPcbTexture('pca9685'), roughness: 0.42 }), 2);
  g.add(pcb);

  // 4 corner screws
  const screws = [];
  for (const [sx, sz] of [
    [-2.15, -1.05],
    [2.15, -1.05],
    [-2.15, 1.05],
    [2.15, 1.05],
  ]) {
    const scr = makeScrew(0.13);
    scr.position.set(sx, 0.14, sz);
    scr.userData.baseY = 0.14;
    g.add(scr);
    screws.push(scr);
  }

  // Green V+/GND terminal block with slotted screws
  const term = makeRoundedBox(0.82, 0.68, 1.16, 0.08, MAT.greenTerm, 2);
  term.position.set(-1.85, 0.44, 0);
  g.add(term);
  for (const tz of [-0.28, 0.28]) {
    const ts = makeScrew(0.14);
    ts.position.set(-1.85, 0.79, tz);
    g.add(ts);
  }

  // 1000 uF electrolytic capacitor
  const cap = makeElectrolyticCap(0.32, 0.75);
  cap.position.set(-1.1, 0.1, -0.55);
  g.add(cap);

  // TSSOP-28 IC
  const ic = makeRoundedBox(0.75, 0.14, 0.55, 0.02, MAT.darkPlastic, 1);
  ic.position.set(0.25, 0.16, -0.35);
  g.add(ic);

  // 16x3 color-coded servo pin headers (4 banks of 4)
  const headerBanks = [];
  for (let b = 0; b < 4; b++) {
    const bank = new THREE.Group();
    const bx = -0.3 + b * 0.88;
    const pwmRow = makePinHeaderRow(4, 0.18, 0xf6c047, 0.36);
    pwmRow.position.set(bx, 0.1, 0.45);
    const vccRow = makePinHeaderRow(4, 0.18, 0xc93b3b, 0.36);
    vccRow.position.set(bx, 0.1, 0.68);
    const gndRow = makePinHeaderRow(4, 0.18, 0x20252f, 0.36);
    gndRow.position.set(bx, 0.1, 0.91);
    bank.add(pwmRow, vccRow, gndRow);
    g.add(bank);
    headerBanks.push(bank);
  }

  // Right-angle 6-pin I2C header
  const i2cHdr = makePinHeaderRow(6, 0.18, 0x20252f, 0.38);
  i2cHdr.rotation.y = Math.PI / 2;
  i2cHdr.position.set(2.25, 0.1, 0);
  g.add(i2cHdr);

  return { group: g, screws, headerBanks };
}

export function buildStm32BluePill() {
  const g = new THREE.Group();
  const pcb = makeRoundedBox(5.2, 0.2, 2.3, 0.06, new THREE.MeshStandardMaterial({ map: createPcbTexture('stm32'), roughness: 0.4 }), 2);
  g.add(pcb);

  // 45-degree rotated LQFP-48 MCU with silver lead skirts
  const mcu = makeRoundedBox(0.88, 0.16, 0.88, 0.03, MAT.darkPlastic, 1);
  mcu.position.set(0, 0.16, 0);
  mcu.rotation.y = Math.PI / 4;
  const leadSkirt = makeRoundedBox(1.04, 0.06, 1.04, 0.02, MAT.silver, 1);
  leadSkirt.position.set(0, 0.12, 0);
  leadSkirt.rotation.y = Math.PI / 4;
  g.add(leadSkirt, mcu);

  // 8 MHz oval metal crystal + 32.768 kHz cylinder crystal
  const xtal = makeRoundedBox(0.45, 0.16, 0.24, 0.08, MAT.silver, 2);
  xtal.position.set(-0.95, 0.18, 0.35);
  const rtcXtal = makeCyl(0.08, 0.08, 0.36, 10, MAT.silver);
  rtcXtal.rotation.z = Math.PI / 2;
  rtcXtal.position.set(-0.95, 0.18, -0.35);
  g.add(xtal, rtcXtal);

  // Yellow BOOT0/BOOT1 jumper blocks
  for (const jz of [-0.25, 0.25]) {
    const jmp = makeRoundedBox(0.42, 0.28, 0.22, 0.04, MAT.amber, 1);
    jmp.position.set(1.35, 0.24, jz);
    g.add(jmp);
  }

  // Tactile RESET button
  const rstBase = makeRoundedBox(0.38, 0.12, 0.38, 0.03, MAT.silver, 1);
  rstBase.position.set(0.85, 0.16, 0);
  const rstBtn = makeCyl(0.1, 0.1, 0.14, 12, MAT.whiteHorn);
  rstBtn.position.set(0.85, 0.24, 0);
  g.add(rstBase, rstBtn);

  // Stainless Micro-USB port + 2x20 gold headers + SWD header
  const usb = makeRoundedBox(0.65, 0.32, 0.78, 0.06, MAT.silver, 2);
  usb.position.set(-2.45, 0.24, 0);
  const hdrTop = makePinHeaderRow(18, 0.22, 0x20252f, 0.38);
  hdrTop.position.set(0, 0.1, -0.95);
  const hdrBot = makePinHeaderRow(18, 0.22, 0x20252f, 0.38);
  hdrBot.position.set(0, 0.1, 0.95);
  const swd = makePinHeaderRow(4, 0.2, 0x20252f, 0.38);
  swd.rotation.y = Math.PI / 2;
  swd.position.set(2.4, 0.1, 0);
  g.add(usb, hdrTop, hdrBot, swd);

  return g;
}

export function buildEsp32DevKit() {
  const g = new THREE.Group();
  const pcb = makeRoundedBox(5.4, 0.22, 2.8, 0.07, new THREE.MeshStandardMaterial({ map: createPcbTexture('esp32'), roughness: 0.42 }), 2);
  g.add(pcb);

  // Brushed-silver ESP-WROOM-32 RF shield can
  const rfCan = makeRoundedBox(1.75, 0.34, 1.75, 0.06, MAT.silver, 2);
  rfCan.position.set(0.9, 0.28, 0);
  g.add(rfCan);

  // CP2102 & AMS1117 chips
  const cp = makeRoundedBox(0.5, 0.12, 0.5, 0.02, MAT.darkPlastic, 1);
  cp.position.set(-1.35, 0.16, 0.2);
  const reg = makeRoundedBox(0.55, 0.16, 0.42, 0.02, MAT.darkPlastic, 1);
  reg.position.set(-0.6, 0.18, -0.55);
  g.add(cp, reg);

  // EN & BOOT tactile buttons
  for (const bz of [-0.75, 0.75]) {
    const sw = makeRoundedBox(0.36, 0.16, 0.28, 0.03, MAT.silver, 1);
    sw.position.set(-2.15, 0.18, bz);
    g.add(sw);
  }

  // Stainless USB port + 2x15 gold headers
  const usb = makeRoundedBox(0.7, 0.34, 0.84, 0.07, MAT.silver, 2);
  usb.position.set(-2.5, 0.26, 0);
  const hdrL = makePinHeaderRow(15, 0.26, 0x20252f, 0.4);
  hdrL.position.set(0, 0.11, -1.18);
  const hdrR = makePinHeaderRow(15, 0.26, 0x20252f, 0.4);
  hdrR.position.set(0, 0.11, 1.18);
  g.add(usb, hdrL, hdrR);

  return g;
}

export function buildDogHeadAndOled() {
  const g = new THREE.Group();

  // Sculpted cute rounded puppy head
  const headShell = makeRoundedBox(6.4, 3.8, 1.8, 0.55, MAT.cream, 4);
  g.add(headShell);

  // Cute rounded chin/nose bridge
  const snout = makeRoundedBox(5.2, 1.55, 0.75, 0.35, MAT.creamWarm, 3);
  snout.position.set(0, -1.05, 0.65);
  g.add(snout);

  // Sculpted beveled tear-drop dog ears
  const earShape = new THREE.Shape();
  earShape.moveTo(-0.55, 0);
  earShape.quadraticCurveTo(-0.7, 1.35, 0, 1.95);
  earShape.quadraticCurveTo(0.7, 1.35, 0.55, 0);
  earShape.closePath();

  const earGeo = new THREE.ExtrudeGeometry(earShape, {
    depth: 0.5,
    bevelEnabled: true,
    bevelThickness: 0.14,
    bevelSize: 0.14,
    bevelSegments: 3,
  });

  const earL = new THREE.Group();
  const earLOuter = new THREE.Mesh(earGeo, MAT.cream.clone());
  earLOuter.castShadow = true;
  const earLInner = makeRoundedBox(0.55, 1.15, 0.16, 0.15, MAT.amber, 2);
  earLInner.position.set(0, 0.9, 0.54);
  earL.add(earLOuter, earLInner);
  earL.position.set(2.55, 1.6, -0.25);
  earL.rotation.z = -0.24;

  const earR = new THREE.Group();
  const earROuter = new THREE.Mesh(earGeo, MAT.cream.clone());
  earROuter.castShadow = true;
  const earRInner = makeRoundedBox(0.55, 1.15, 0.16, 0.15, MAT.amber, 2);
  earRInner.position.set(0, 0.9, 0.54);
  earR.add(earROuter, earRInner);
  earR.position.set(-2.55, 1.6, -0.25);
  earR.rotation.z = 0.24;
  g.add(earL, earR);

  // 0.96" SSD1306 OLED Module (bezel + glossy glass + rear carrier PCB & 4 screws)
  const oledFace = createOledFace();
  const bezel = makeRoundedBox(4.5, 2.35, 0.3, 0.14, MAT.darkPlastic, 2);
  bezel.position.set(0, 0.45, 0.85);
  const oledScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(3.95, 1.98),
    new THREE.MeshBasicMaterial({ map: oledFace.texture })
  );
  oledScreen.position.set(0, 0.45, 1.01);
  const oledRearPcb = makeRoundedBox(4.3, 2.25, 0.15, 0.04, MAT.servoBlue, 1);
  oledRearPcb.position.set(0, 0.45, -0.82);
  g.add(bezel, oledScreen, oledRearPcb);

  for (const [sx, sy] of [
    [-1.9, 1.35],
    [1.9, 1.35],
    [-1.9, -0.45],
    [1.9, -0.45],
  ]) {
    const scr = makeScrew(0.11);
    scr.rotation.x = Math.PI / 2;
    scr.position.set(sx, sy, 1.0);
    g.add(scr);
  }

  return { group: g, earL, earR, oledFace, oledScreen };
}

export function buildHcSr04() {
  const g = new THREE.Group();
  const pcb = makeRoundedBox(4.4, 1.5, 0.22, 0.05, new THREE.MeshStandardMaterial({ map: createPcbTexture('hcsr04'), roughness: 0.42 }), 2);
  g.add(pcb);

  const meshTex = createTransducerMeshTexture();
  for (const side of [-1, 1]) {
    const can = makeCyl(0.58, 0.58, 0.95, 24, MAT.silver);
    can.rotation.x = Math.PI / 2;
    can.position.set(side * 1.25, 0, 0.48);
    const grille = new THREE.Mesh(
      new THREE.CircleGeometry(0.49, 20),
      new THREE.MeshBasicMaterial({ map: meshTex })
    );
    grille.position.set(side * 1.25, 0, 0.96);
    g.add(can, grille);
  }

  // Central 4 MHz oval crystal
  const xtal = makeRoundedBox(0.75, 0.28, 0.22, 0.1, MAT.silver, 2);
  xtal.position.set(0, 0.48, 0.18);
  g.add(xtal);

  // 4-pin header
  const hdr = makePinHeaderRow(4, 0.22, 0x20252f, 0.36);
  hdr.rotation.x = -Math.PI / 2;
  hdr.position.set(0, -0.62, -0.15);
  g.add(hdr);

  // Translucent coral ultrasonic beam cone
  const beamGeo = new THREE.ConeGeometry(4.2, 22, 24, 1, true);
  beamGeo.translate(0, -11, 0);
  beamGeo.rotateX(Math.PI / 2);
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0xe96b4d,
    transparent: true,
    opacity: 0.22,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const beamCone = new THREE.Mesh(beamGeo, beamMat);
  beamCone.position.set(0, 0, 0.95);
  beamCone.visible = false;
  g.add(beamCone);

  return { group: g, beamCone };
}

export function buildTtp223() {
  const g = new THREE.Group();
  const pcb = makeRoundedBox(1.6, 0.2, 1.6, 0.06, new THREE.MeshStandardMaterial({ map: createPcbTexture('ttp223'), roughness: 0.4 }), 2);
  const pad = makeCyl(0.55, 0.55, 0.06, 20, MAT.gold);
  pad.position.y = 0.11;
  const ic = makeRoundedBox(0.28, 0.1, 0.2, 0.02, MAT.darkPlastic, 1);
  ic.position.set(0, 0.12, 0.55);
  g.add(pcb, pad, ic);
  return g;
}

export function buildBuzzerAndLed() {
  const g = new THREE.Group();

  // Active buzzer with white '+' polarity label & pinhole
  const buzBody = makeCyl(0.66, 0.66, 0.92, 24, MAT.darkPlastic);
  buzBody.position.set(-3.2, 0.68, 1.8);
  const buzRim = makeCyl(0.52, 0.52, 0.04, 20, MAT.darkSteel);
  buzRim.position.set(-3.2, 1.15, 1.8);
  const buzHole = makeCyl(0.13, 0.13, 0.06, 12, MAT.rubber);
  buzHole.position.set(-3.2, 1.16, 1.8);
  g.add(buzBody, buzRim, buzHole);

  // Domed 5mm ruby-red collar LED + 220 ohm axial resistor
  const ledMat = new THREE.MeshStandardMaterial({
    color: 0xe02828,
    emissive: 0x000000,
    emissiveIntensity: 0,
    roughness: 0.18,
    metalness: 0.05,
  });
  const ledDome = new THREE.Mesh(new THREE.SphereGeometry(0.42, 18, 18), ledMat);
  ledDome.position.set(3.2, 0.8, 4.1);
  const ledCollar = makeCyl(0.46, 0.46, 0.26, 18, ledMat);
  ledCollar.position.set(3.2, 0.54, 4.1);
  const ledMount = makeCyl(0.48, 0.52, 0.25, 16, MAT.darkPlastic);
  ledMount.position.set(3.2, 0.35, 4.1);

  // Axial 220-ohm resistor beside LED
  const resBody = makeRoundedBox(0.22, 0.22, 0.65, 0.08, new THREE.MeshStandardMaterial({ color: 0xdec89c, roughness: 0.5 }), 2);
  resBody.position.set(2.65, 0.35, 3.6);
  const band1 = makeRoundedBox(0.24, 0.24, 0.07, 0.02, new THREE.MeshStandardMaterial({ color: 0xc92a2a }), 1);
  band1.position.set(2.65, 0.35, 3.45);
  const band2 = makeRoundedBox(0.24, 0.24, 0.07, 0.02, new THREE.MeshStandardMaterial({ color: 0xc92a2a }), 1);
  band2.position.set(2.65, 0.35, 3.58);
  const band3 = makeRoundedBox(0.24, 0.24, 0.07, 0.02, new THREE.MeshStandardMaterial({ color: 0x6b3e1b }), 1);
  band3.position.set(2.65, 0.35, 3.71);

  g.add(ledDome, ledCollar, ledMount, resBody, band1, band2, band3);

  return { group: g, ledMat };
}

export function buildPowerPack() {
  const g = new THREE.Group();

  // Dual 18650 cradle
  const holder = makeRoundedBox(4.35, 1.55, 7.25, 0.18, MAT.darkPlastic, 3);
  holder.position.set(0, 2.52, -3.6);
  holder.userData.baseY = 2.52;
  g.add(holder);

  const cellMat = new THREE.MeshStandardMaterial({ map: createBatteryWrapTexture(), roughness: 0.28, metalness: 0.12 });
  const cells = [];
  for (const cx of [-1.02, 1.02]) {
    const cellGrp = new THREE.Group();
    const cell = makeCyl(0.9, 0.9, 6.5, 22, cellMat);
    cell.rotation.x = Math.PI / 2;
    const cap = makeCyl(0.45, 0.45, 0.14, 16, MAT.silver);
    cap.rotation.x = Math.PI / 2;
    cap.position.set(0, 0, 3.28);
    const ring = makeCyl(0.84, 0.84, 0.08, 18, MAT.whiteHorn);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(0, 0, 3.24);
    cellGrp.add(cell, cap, ring);
    cellGrp.position.set(cx, 2.84, -3.6);
    cellGrp.userData.baseY = 2.84;
    g.add(cellGrp);
    cells.push(cellGrp);
  }

  // 5V 3A Buck Converter with 330 inductor, blue trimpot & brass screw, twin caps
  const buckGroup = new THREE.Group();
  const buckPcb = makeRoundedBox(2.5, 0.18, 1.8, 0.05, new THREE.MeshStandardMaterial({ map: createPcbTexture('buck'), roughness: 0.42 }), 2);
  const inductor = makeRoundedBox(0.82, 0.56, 0.82, 0.08, MAT.darkSteel, 2);
  inductor.position.set(0.1, 0.36, 0.15);
  const trimpot = makeRoundedBox(0.48, 0.48, 0.36, 0.04, MAT.servoBlue, 1);
  trimpot.position.set(-0.68, 0.32, -0.45);
  const trimScrew = makeCyl(0.11, 0.11, 0.1, 12, MAT.brass);
  trimScrew.position.set(-0.68, 0.58, -0.45);
  const cap1 = makeElectrolyticCap(0.24, 0.55);
  cap1.position.set(0.82, 0.09, -0.48);
  const cap2 = makeElectrolyticCap(0.24, 0.55);
  cap2.position.set(0.82, 0.09, 0.48);
  buckGroup.add(buckPcb, inductor, trimpot, trimScrew, cap1, cap2);
  buckGroup.position.set(-2.45, 0.36, -4.15);
  buckGroup.userData.baseY = 0.36;
  g.add(buckGroup);

  // Ribbed slide power switch
  const swGroup = new THREE.Group();
  swGroup.position.set(-3.75, 0.44, -1.8);
  swGroup.userData.baseY = 0.44;
  const swBase = makeRoundedBox(0.82, 0.52, 1.42, 0.08, MAT.darkPlastic, 2);
  const swKnob = makeRoundedBox(0.42, 0.35, 0.45, 0.06, MAT.silver, 1);
  swKnob.position.set(0, 0.34, 0.18);
  swGroup.add(swBase, swKnob);
  g.add(swGroup);

  return { group: g, holder, cells, buckGroup, swGroup, swKnob };
}

export function buildWireBundles() {
  const wiresGroup = new THREE.Group();
  const wireGroups = {};

  const bundleDefs = [
    {
      id: 'wire_i2c_driver',
      strands: [
        { color: 0xf4a261, offset: [0.09, 0, 0] },
        { color: 0x2a9d8f, offset: [-0.09, 0, 0] },
      ],
      pts: [[0.5, 2.05, 0.4], [0.85, 1.4, 1.8], [0.4, 0.72, 3.0]],
    },
    {
      id: 'wire_i2c_oled',
      strands: [
        { color: 0xf4a261, offset: [0.09, 0, 0] },
        { color: 0x2a9d8f, offset: [-0.09, 0, 0] },
      ],
      pts: [[-0.5, 2.05, 0.4], [-0.4, 2.15, 3.5], [0, 1.65, 5.95]],
    },
    {
      id: 'wire_us',
      strands: [
        { color: 0xd62828, offset: [-0.15, 0, 0] },
        { color: 0x3a86ff, offset: [-0.05, 0, 0] },
        { color: 0xf6c047, offset: [0.05, 0, 0] },
        { color: 0x20252f, offset: [0.15, 0, 0] },
      ],
      pts: [[0.9, 2.05, 0.8], [1.65, 1.5, 3.8], [0.8, 0.32, 6.7]],
    },
    {
      id: 'wire_touch',
      strands: [
        { color: 0xe63946, offset: [-0.06, 0, 0] },
        { color: 0x20252f, offset: [0.06, 0, 0] },
      ],
      pts: [[-0.9, 2.05, 0.8], [-1.2, 2.85, 3.6], [0, 3.25, 6.1]],
    },
    {
      id: 'wire_buzzer',
      strands: [
        { color: 0x9b5de5, offset: [0, 0, -0.06] },
        { color: 0x20252f, offset: [0, 0, 0.06] },
      ],
      pts: [[-1.0, 2.05, -0.2], [-2.5, 1.5, 0.8], [-3.2, 0.9, 1.8]],
    },
    {
      id: 'wire_led',
      strands: [
        { color: 0xffbe0b, offset: [0, 0, -0.06] },
        { color: 0x20252f, offset: [0, 0, 0.06] },
      ],
      pts: [[1.0, 2.05, 0.2], [2.4, 1.4, 2.2], [3.2, 0.7, 4.1]],
    },
    {
      id: 'wire_power',
      strands: [
        { color: 0xd62828, offset: [-0.09, 0, 0] },
        { color: 0x20252f, offset: [0.09, 0, 0] },
      ],
      pts: [[-2.5, 0.72, -4.0], [-2.6, 0.95, -0.5], [-1.9, 0.8, 3.2]],
    },
  ];

  for (const bd of bundleDefs) {
    const wg = new THREE.Group();
    for (const st of bd.strands) {
      const curvePts = bd.pts.map(
        (p) => new THREE.Vector3(p[0] + st.offset[0], p[1] + st.offset[1], p[2] + st.offset[2])
      );
      const curve = new THREE.CatmullRomCurve3(curvePts);
      const geo = new THREE.TubeGeometry(curve, 22, 0.055, 8, false);
      const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: st.color, roughness: 0.45 }));
      mesh.castShadow = true;
      mesh.userData.isWireTube = true;
      mesh.userData.fullDrawCount = geo.index ? geo.index.count : geo.attributes.position.count;
      wg.add(mesh);
    }

    // Black Dupont connector housings at both ends
    const housingW = bd.strands.length * 0.14 + 0.08;
    const ends = [
      { pt: bd.pts[0], role: 'start' },
      { pt: bd.pts[bd.pts.length - 1], role: 'end' },
    ];
    for (const { pt, role } of ends) {
      const plug = makeRoundedBox(housingW, 0.28, 0.28, 0.04, MAT.darkPlastic, 1);
      plug.position.set(...pt);
      plug.userData.plugRole = role;
      wg.add(plug);
    }

    wg.userData = { wireId: bd.id };
    wiresGroup.add(wg);
    wireGroups[bd.id] = wg;
  }

  return { wiresGroup, wireGroups };
}
