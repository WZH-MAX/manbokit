import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { createCuttingMatTexture } from './textures.js';
import { createRobotDog } from './robotDog.js';

export const ARENA_HALF_SIZE = 55;

export const ARENA_OBSTACLES = [
  { kind: 'books', x: 0, z: 26, w: 12, d: 8, h: 9, rot: 0.12, color: '#d49a5a' },
  { kind: 'mug', x: -24, z: 18, r: 5.5, h: 10, color: '#e07a5f' },
  { kind: 'wood', x: 25, z: -12, w: 14, d: 10, h: 7, rot: -0.35, color: '#c99357' },
  { kind: 'pencil_cup', x: 18, z: 32, r: 4.5, h: 10, color: '#5c8ab8' },
  { kind: 'wood', x: -26, z: -24, w: 11, d: 11, h: 8, rot: 0.25, color: '#d49a5a' },
  { kind: 'succulent', x: -6, z: -34, r: 5.0, h: 9, color: '#e07a5f' },
];

function buildDesktopProp(obs) {
  const g = new THREE.Group();

  if (obs.kind === 'mug') {
    const ceramic = new THREE.MeshStandardMaterial({ color: 0xe07a5f, roughness: 0.28, metalness: 0.05 });
    const outer = new THREE.Mesh(new THREE.CylinderGeometry(obs.r, obs.r * 0.92, obs.h, 28), ceramic);
    outer.position.y = obs.h / 2;
    outer.castShadow = true;
    outer.receiveShadow = true;
    const coffee = new THREE.Mesh(
      new THREE.CylinderGeometry(obs.r * 0.86, obs.r * 0.86, 0.3, 24),
      new THREE.MeshStandardMaterial({ color: 0x3b2314, roughness: 0.2 })
    );
    coffee.position.y = obs.h - 0.6;
    const handle = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.65, 12, 24, Math.PI), ceramic);
    handle.rotation.z = -Math.PI / 2;
    handle.position.set(obs.r - 0.3, obs.h * 0.52, 0);
    handle.castShadow = true;
    g.add(outer, coffee, handle);
  } else if (obs.kind === 'books') {
    const colors = [0x264653, 0xd49a5a, 0x1f9a78];
    const heights = [3.2, 3.0, 2.6];
    let cy = 0;
    for (let i = 0; i < 3; i++) {
      const h = heights[i];
      const cover = new THREE.Mesh(
        new RoundedBoxGeometry(obs.w - i * 0.6, h, obs.d - i * 0.4, 2, 0.3),
        new THREE.MeshStandardMaterial({ color: colors[i], roughness: 0.55 })
      );
      cover.position.y = cy + h / 2;
      cover.rotation.y = (i - 1) * 0.08;
      cover.castShadow = true;
      cover.receiveShadow = true;
      const pages = new THREE.Mesh(
        new RoundedBoxGeometry(obs.w - i * 0.6 - 0.5, h * 0.78, obs.d - i * 0.4 - 0.5, 1, 0.15),
        new THREE.MeshStandardMaterial({ color: 0xf7f2e4, roughness: 0.85 })
      );
      pages.position.set(0.35, cy + h / 2, 0);
      pages.rotation.y = cover.rotation.y;
      g.add(cover, pages);
      cy += h;
    }
    g.rotation.y = obs.rot || 0;
  } else if (obs.kind === 'pencil_cup') {
    const cup = new THREE.Mesh(
      new THREE.CylinderGeometry(obs.r, obs.r * 0.88, obs.h, 24),
      new THREE.MeshStandardMaterial({ color: 0x3b6796, roughness: 0.4 })
    );
    cup.position.y = obs.h / 2;
    cup.castShadow = true;
    cup.receiveShadow = true;
    g.add(cup);
    const pencilColors = [0xfdd062, 0xe63946, 0x2a9d8f];
    pencilColors.forEach((pc, idx) => {
      const p = new THREE.Mesh(
        new THREE.CylinderGeometry(0.32, 0.32, 8.5, 8),
        new THREE.MeshStandardMaterial({ color: pc, roughness: 0.45 })
      );
      p.position.set((idx - 1) * 1.3, obs.h + 1.2, (idx % 2 === 0 ? 1 : -1) * 0.8);
      p.rotation.z = (idx - 1) * 0.14;
      p.castShadow = true;
      g.add(p);
    });
  } else if (obs.kind === 'succulent') {
    const pot = new THREE.Mesh(
      new THREE.CylinderGeometry(obs.r, obs.r * 0.72, obs.h * 0.72, 22),
      new THREE.MeshStandardMaterial({ color: 0xd97252, roughness: 0.7 })
    );
    pot.position.y = (obs.h * 0.72) / 2;
    pot.castShadow = true;
    pot.receiveShadow = true;
    const soil = new THREE.Mesh(
      new THREE.CylinderGeometry(obs.r * 0.9, obs.r * 0.9, 0.5, 18),
      new THREE.MeshStandardMaterial({ color: 0x423023, roughness: 0.95 })
    );
    soil.position.y = obs.h * 0.7;
    g.add(pot, soil);
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x2a9d6e, roughness: 0.45 });
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2;
      const leaf = new THREE.Mesh(new RoundedBoxGeometry(1.4, 0.7, 3.2, 2, 0.3), leafMat);
      leaf.position.set(Math.cos(ang) * 1.8, obs.h * 0.82, Math.sin(ang) * 1.8);
      leaf.rotation.y = -ang + Math.PI / 2;
      leaf.rotation.x = -0.38;
      leaf.castShadow = true;
      g.add(leaf);
    }
  } else {
    // Chamfered beechwood block
    const block = new THREE.Mesh(
      new RoundedBoxGeometry(obs.w, obs.h, obs.d, 3, 0.55),
      new THREE.MeshStandardMaterial({ color: obs.color, roughness: 0.58 })
    );
    block.position.y = obs.h / 2;
    block.rotation.y = obs.rot || 0;
    block.castShadow = true;
    block.receiveShadow = true;
    g.add(block);
  }

  g.position.set(obs.x, 0, obs.z);
  return g;
}

export function createWorkbench(containerEl, labelLayerEl) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xf6f3e8);
  scene.fog = new THREE.Fog(0xf6f3e8, 85, 190);

  const camera = new THREE.PerspectiveCamera(40, 1, 0.5, 400);
  camera.position.set(16, 15, 22);

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  containerEl.appendChild(renderer.domElement);

  // Studio PMREM reflections for crisp metallic pins, brass standoffs & OLED glass
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.62;

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.maxPolarAngle = Math.PI / 2 - 0.04;
  controls.minDistance = 8;
  controls.maxDistance = 95;
  controls.target.set(0, 3.2, 0);

  const camTween = {
    active: false,
    pos: new THREE.Vector3(),
    target: new THREE.Vector3(),
  };
  controls.addEventListener('start', () => {
    camTween.active = false;
  });

  const hemi = new THREE.HemisphereLight(0xfffdf5, 0xd8d0be, 0.9);
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight(0xfff8ea, 1.45);
  keyLight.position.set(22, 38, 24);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.camera.near = 5;
  keyLight.shadow.camera.far = 120;
  keyLight.shadow.camera.left = -45;
  keyLight.shadow.camera.right = 45;
  keyLight.shadow.camera.top = 45;
  keyLight.shadow.camera.bottom = -45;
  keyLight.shadow.bias = -0.0005;
  scene.add(keyLight);

  const fillLight = new THREE.DirectionalLight(0xeef5ff, 0.42);
  fillLight.position.set(-20, 18, -18);
  scene.add(fillLight);

  const floorGeo = new THREE.PlaneGeometry(320, 320);
  const floorMat = new THREE.MeshStandardMaterial({ color: 0xf4f0e4, roughness: 0.92, metalness: 0 });
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  const grid = new THREE.GridHelper(240, 48, 0xe0dacb, 0xe9e4d6);
  grid.position.y = 0.01;
  scene.add(grid);

  const matMesh = new THREE.Mesh(
    new THREE.BoxGeometry(30, 0.16, 20),
    new THREE.MeshStandardMaterial({ map: createCuttingMatTexture(), roughness: 0.78 })
  );
  matMesh.position.set(0, 0.08, 0);
  matMesh.receiveShadow = true;
  scene.add(matMesh);

  const arenaGroup = new THREE.Group();
  const obstacleMeshes = [];
  for (const obs of ARENA_OBSTACLES) {
    const prop = buildDesktopProp(obs);
    arenaGroup.add(prop);
    prop.traverse((child) => {
      if (child.isMesh) obstacleMeshes.push(child);
    });
  }
  arenaGroup.visible = false;
  scene.add(arenaGroup);

  const dog = createRobotDog();
  scene.add(dog.root);

  const labelEls = new Map();

  function syncMatLabels(parts, showLabels, hoveredPartId) {
    if (!labelLayerEl) return;
    if (!showLabels) {
      labelLayerEl.innerHTML = '';
      labelEls.clear();
      return;
    }

    const w = containerEl.clientWidth;
    const h = containerEl.clientHeight;
    if (w === 0 || h === 0) return;

    for (const part of parts) {
      const grp = dog.partGroups[part.id];
      if (!grp) continue;
      let el = labelEls.get(part.id);
      if (!el) {
        el = document.createElement('button');
        el.type = 'button';
        el.className = 'mat-label';
        el.textContent = part.matLabel;
        el.dataset.partId = part.id;
        labelLayerEl.appendChild(el);
        labelEls.set(part.id, el);
      }

      const worldPos = new THREE.Vector3();
      grp.getWorldPosition(worldPos);
      worldPos.y += 1.4;
      worldPos.project(camera);

      const x = (worldPos.x * 0.5 + 0.5) * w;
      const y = (-worldPos.y * 0.5 + 0.5) * h;
      const inBounds = worldPos.z < 1 && x > 28 && x < w - 28 && y > 26 && y < h - 24;

      el.style.display = inBounds ? 'block' : 'none';
      el.style.left = `${x}px`;
      el.style.top = `${y}px`;
      el.classList.toggle('is-active', hoveredPartId === part.id);
    }
  }

  function setMode(isArena) {
    matMesh.visible = !isArena;
    arenaGroup.visible = isArena;
    if (!isArena) {
      dog.root.position.set(0, 0, 0);
      dog.root.rotation.set(0, 0, 0);
    }
  }

  const STEP_CAMERAS = {
    parts: { pos: [0, 26, 17], target: [0, 0.5, 0] },
    frame: { pos: [15, 11, 18], target: [0, 3.8, 0.2] },
    legs: { pos: [15.5, 10.5, 17.5], target: [0, 3.6, 0.2] },
    driver: { pos: [10.5, 12.5, 13.5], target: [0, 4.8, 2.8] },
    controller: { pos: [11, 13.5, 11], target: [0, 6.2, -0.2] },
    face: { pos: [11, 11.5, 18.5], target: [0, 5.5, 5.5] },
    power: { pos: [-14, 13.5, -14], target: [-0.8, 5.8, -3.2] },
    wiring: { pos: [15, 16.5, 15], target: [0, 5.2, 1.5] },
    code: { pos: [15, 13, 18.5], target: [0, 5.2, 1.0] },
  };

  function frameCamera(mode, partId = null, stepId = null, immediate = false) {
    let nextTarget;
    let nextPos;

    if (partId && dog.partGroups[partId]) {
      const wp = new THREE.Vector3();
      dog.partGroups[partId].getWorldPosition(wp);
      nextTarget = wp;
      nextPos = new THREE.Vector3(wp.x + 11, wp.y + 8, wp.z + 13);
    } else if (mode === 'mat') {
      nextTarget = new THREE.Vector3(0, 0.5, 0);
      nextPos = new THREE.Vector3(0, 26, 17);
    } else if (mode === 'arena') {
      nextTarget = new THREE.Vector3(dog.root.position.x, 4, dog.root.position.z);
      nextPos = new THREE.Vector3(dog.root.position.x + 20, 19, dog.root.position.z + 21);
    } else if (stepId && STEP_CAMERAS[stepId]) {
      nextTarget = new THREE.Vector3(...STEP_CAMERAS[stepId].target);
      nextPos = new THREE.Vector3(...STEP_CAMERAS[stepId].pos);
    } else {
      nextTarget = new THREE.Vector3(0, 4.2, 0.5);
      nextPos = new THREE.Vector3(16, 14, 19);
    }

    if (immediate) {
      camTween.active = false;
      controls.target.copy(nextTarget);
      camera.position.copy(nextPos);
    } else {
      camTween.target.copy(nextTarget);
      camTween.pos.copy(nextPos);
      camTween.active = true;
    }
  }

  function updateChaseCamera(enabled) {
    if (!enabled) return;
    const dx = dog.root.position.x;
    const dz = dog.root.position.z;
    const yaw = dog.root.rotation.y;
    const backX = dx - Math.sin(yaw) * 24;
    const backZ = dz - Math.cos(yaw) * 24;
    camera.position.lerp(new THREE.Vector3(backX, 17, backZ), 0.08);
    controls.target.lerp(new THREE.Vector3(dx, 4.5, dz), 0.14);
  }

  const raycaster = new THREE.Raycaster();
  function measureDistanceCm(headingOffsetRad = 0) {
    const yaw = dog.root.rotation.y + headingOffsetRad;
    const dir = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw)).normalize();
    const origin = new THREE.Vector3(
      dog.root.position.x + dir.x * 7.2,
      4.5,
      dog.root.position.z + dir.z * 7.2
    );
    raycaster.set(origin, dir);
    raycaster.far = 140;
    const hits = raycaster.intersectObjects(obstacleMeshes, false);
    let minD = 140;
    if (hits.length > 0) {
      minD = Math.min(minD, hits[0].distance);
    }
    if (Math.abs(dir.x) > 1e-4) {
      const tx = ((dir.x > 0 ? ARENA_HALF_SIZE : -ARENA_HALF_SIZE) - origin.x) / dir.x;
      if (tx > 0) minD = Math.min(minD, tx);
    }
    if (Math.abs(dir.z) > 1e-4) {
      const tz = ((dir.z > 0 ? ARENA_HALF_SIZE : -ARENA_HALF_SIZE) - origin.z) / dir.z;
      if (tz > 0) minD = Math.min(minD, tz);
    }
    return Math.max(2, minD);
  }

  function checkCollision(nx, nz) {
    if (Math.abs(nx) > ARENA_HALF_SIZE - 8 || Math.abs(nz) > ARENA_HALF_SIZE - 8) return true;
    const dogRadius = 7.2;
    for (const obs of ARENA_OBSTACLES) {
      const obsR = obs.r ? obs.r : Math.max(obs.w, obs.d) * 0.55;
      if (Math.hypot(nx - obs.x, nz - obs.z) < dogRadius + obsR) {
        return true;
      }
    }
    return false;
  }

  function resize() {
    const w = containerEl.clientWidth;
    const h = containerEl.clientHeight;
    if (w <= 0 || h <= 0) return;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  }

  const ro = new ResizeObserver(resize);
  ro.observe(containerEl);
  resize();

  function render(dt = 0.016) {
    if (camTween.active) {
      const k = 1 - Math.exp(-6.5 * Math.max(0.001, dt));
      camera.position.lerp(camTween.pos, k);
      controls.target.lerp(camTween.target, k);
      if (camera.position.distanceTo(camTween.pos) < 0.08 && controls.target.distanceTo(camTween.target) < 0.08) {
        camTween.active = false;
      }
    }
    controls.update();
    renderer.render(scene, camera);
  }

  return {
    scene,
    camera,
    controls,
    dog,
    setMode,
    frameCamera,
    updateChaseCamera,
    measureDistanceCm,
    checkCollision,
    syncMatLabels,
    render,
  };
}
