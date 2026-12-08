import './styles.css';
import { t } from './data/i18n.js';
import { getParts, getStepThumbnailSvg } from './data/parts.js';
import { getSteps, STEP_ROUTES, FLOW_NODES } from './data/steps.js';
import { computeQuadrupedPose, AutoPetController } from './sim/ik.js';
import { createWorkbench } from './scene/workbench.js';
import { drawMinimap } from './scene/minimap.js';
import { playPetChirp, playAlertBeep, playMamboJingle } from './ui/audio.js';
import { renderFlowchartSvg } from './ui/flowchart.js';

const STORAGE_KEY = 'manbokit_state_v1';

function loadSaved() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
  } catch {
    return {};
  }
}

const saved = loadSaved();

const state = {
  stepIdx: 0,
  board: saved.board === 'esp32' ? 'esp32' : 'stm32',
  lang: saved.lang === 'en' ? 'en' : 'zh',
  checkedBom: saved.checkedBom || {},
  checkedTasks: saved.checkedTasks || {},
  partDetailId: null,
  hoveredPartId: null,
  hoveredWireId: null,
  isPlaying: false,
  playSpeed: 1,
  animPhase: 1,
  exploded: false,
  shellXray: false,
  codeTabIdx: 0,
  settingsOpen: false,
  flowModalOpen: false,
  selectedFlowId: 'way_clear',
  simConfig: {
    target: 'sim',
    buzzerAudio: saved.buzzerAudio ?? true,
    showBeam: saved.showBeam ?? true,
    chaseCam: saved.chaseCam ?? false,
  },
  drive: {
    mode: 'manual', // 'manual' | 'auto' | 'stop'
    speedPct: 70,
    pitchDeg: 0,
    action: 'stand', // stand | sit | wave | mambo | stretch | sleep
    ledOn: false,
    buzzerOn: false,
    mood: 'happy',
    gaitLabel: 'STAND',
    frontDistCm: 48.0,
    keys: { up: false, down: false, left: false, right: false },
    dpad: { throttle: 0, turn: 0 },
    serialLines: [],
  },
};

function saveState() {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        board: state.board,
        lang: state.lang,
        checkedBom: state.checkedBom,
        checkedTasks: state.checkedTasks,
        buzzerAudio: state.simConfig.buzzerAudio,
        showBeam: state.simConfig.showBeam,
        chaseCam: state.simConfig.chaseCam,
      })
    );
  } catch {
    // ignore storage errors
  }
}

function logSerial(msg, level = '') {
  const now = new Date();
  const ts = now.toTimeString().slice(0, 8);
  state.drive.serialLines.push({ ts, msg, level });
  if (state.drive.serialLines.length > 60) state.drive.serialLines.shift();
  const el = document.getElementById('serial-log');
  if (el) {
    el.innerHTML = renderSerialLines();
    el.scrollTop = el.scrollHeight;
  }
}

function renderSerialLines() {
  return state.drive.serialLines
    .map(
      (l) =>
        `<div class="${l.level === 'warn' ? 'serial-line--warn' : l.level === 'ok' ? 'serial-line--ok' : ''}">[${l.ts}] ${escapeHtml(l.msg)}</div>`
    )
    .join('');
}

function escapeHtml(s) {
  return String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}

function syncStepFromHash() {
  const h = window.location.hash || '#parts';
  const idx = STEP_ROUTES.findIndex((r) => r.hash === h);
  state.stepIdx = idx >= 0 ? idx : 0;
  state.partDetailId = null;
  state.hoveredPartId = null;
  state.hoveredWireId = null;
  state.isPlaying = false;
  state.animPhase = 1;
  state.exploded = false;
}

syncStepFromHash();

// Build root shell once (keeping WebGL canvas mounted across UI re-renders!)
const app = document.getElementById('app');
app.innerHTML = `
  <header class="topbar" id="topbar"></header>
  <main class="workspace">
    <section class="left-col">
      <div class="card card--bench" id="bench-card">
        <div class="bench__canvas-wrap" id="canvas-wrap"></div>
        <div class="bench__labels" id="label-layer"></div>
        <div class="bench__top-left" id="bench-top-left"></div>
        <div class="bench__tools" id="bench-tools"></div>
        <div class="bench__progress" id="bench-progress"><div class="bench__progress-fill" id="bench-progress-fill"></div></div>
        <div class="minimap-wrap" id="minimap-wrap" style="display:none;">
          <canvas id="minimap-canvas" width="176" height="176"></canvas>
        </div>
        <div class="flow-mini" id="flow-mini" style="display:none;"></div>
      </div>
      <div class="card card--timeline" id="timeline"></div>
    </section>
    <aside class="card card--lesson" id="lesson-card"></aside>
  </main>
  <div id="modal-root"></div>
`;

const workbench = createWorkbench(
  document.getElementById('canvas-wrap'),
  document.getElementById('label-layer')
);
const autoController = new AutoPetController();

// Initial serial boot log
logSerial('ManboKit 3D Simulator ready', 'ok');
logSerial(`Controller: ${state.board.toUpperCase()} · PCA9685 @ 0x40 · SSD1306 @ 0x3C`);

function isStepDone(step, parts) {
  if (step.id === 'parts') {
    return parts.every((p) => state.checkedBom[p.id]);
  }
  if (step.tasks && step.tasks.length > 0) {
    return step.tasks.every((_, i) => state.checkedTasks[`${step.id}_${i}`]);
  }
  return false;
}

function renderTopbar() {
  const el = document.getElementById('topbar');
  el.innerHTML = `
    <div class="topbar__left">
      <a href="#parts" class="brand">
        <div class="brand__logo">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fdd062" stroke-width="2.2" stroke-linecap="round">
            <path d="M5 10l-1-5 5 2h6l5-2-1 5v6a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4v-6z"/>
            <circle cx="9.5" cy="13" r="1" fill="#fdd062"/>
            <circle cx="14.5" cy="13" r="1" fill="#fdd062"/>
          </svg>
        </div>
        <div class="brand__word">MANBO<span>KIT</span></div>
      </a>
      <div class="topbar__div"></div>
      <div class="topbar__credit">
        <div class="credit__badge">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round">
            <rect x="4" y="4" width="16" height="16" rx="3"/>
            <path d="M9 9h6v6H9z"/>
          </svg>
        </div>
        <div class="credit__text">
          <span class="credit__kicker">${t(state.lang, 'subtitlePrefix')}</span>
          <span class="credit__sub">${t(state.lang, 'subtitleText')}</span>
        </div>
      </div>
    </div>
    <div class="topbar__right">
      <span class="board-label">${t(state.lang, 'boardLabel')}</span>
      <div class="seg" role="radiogroup">
        <button type="button" class="seg__btn ${state.board === 'stm32' ? 'is-active' : ''}" data-board="stm32">STM32F103</button>
        <button type="button" class="seg__btn ${state.board === 'esp32' ? 'is-active' : ''}" data-board="esp32">ESP32</button>
      </div>
      <button type="button" class="icon-pill" id="btn-lang">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>
        </svg>
        <span>${state.lang === 'zh' ? '中文' : 'EN'}</span>
      </button>
      <button type="button" class="icon-pill icon-pill--sq" id="btn-settings" title="${t(state.lang, 'settingsTitle')}">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
          <circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9c.2.64.78 1.08 1.45 1.09H21a2 2 0 1 1 0 4h-.09c-.67.01-1.25.45-1.51 1z"/>
        </svg>
      </button>
    </div>
  `;

  el.querySelectorAll('[data-board]').forEach((btn) => {
    btn.onclick = () => {
      state.board = btn.dataset.board;
      workbench.dog.setBoard(state.board);
      saveState();
      logSerial(`Switched MCU -> ${state.board.toUpperCase()}`);
      renderAll();
    };
  });

  document.getElementById('btn-lang').onclick = () => {
    state.lang = state.lang === 'zh' ? 'en' : 'zh';
    saveState();
    renderAll();
  };

  document.getElementById('btn-settings').onclick = () => {
    state.settingsOpen = true;
    renderModals();
  };
}

function renderBenchOverlays() {
  const isArena = state.stepIdx === 9;
  const topLeft = document.getElementById('bench-top-left');
  const tools = document.getElementById('bench-tools');
  const minimapWrap = document.getElementById('minimap-wrap');
  const flowMini = document.getElementById('flow-mini');

  if (isArena) {
    topLeft.innerHTML = `
      <div class="bench__title-row">
        <div class="badge-circle">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
            <circle cx="12" cy="12" r="9"/><path d="M12 3v4M3 12h4M21 12h-4M12 21v-4"/>
          </svg>
        </div>
        <div class="bench__heading">${t(state.lang, 'arenaTitle')}</div>
        <div class="pill--status"><span class="status-dot"></span><span>${state.simConfig.target === 'real' ? t(state.lang, 'realPill') : t(state.lang, 'simPill')}</span></div>
      </div>
      <div class="hud-row">
        <div class="hud__item"><div class="hud__k">${t(state.lang, 'hudDistance')}</div><div class="hud__v" id="hud-dist">${state.drive.frontDistCm.toFixed(1)} cm</div></div>
        <div class="hud__item"><div class="hud__k">${t(state.lang, 'hudGait')}</div><div class="hud__v" id="hud-gait">${state.drive.gaitLabel}</div></div>
        <div class="hud__item"><div class="hud__k">${t(state.lang, 'hudMode')}</div><div class="hud__v" id="hud-mode">${state.drive.mode.toUpperCase()}</div></div>
        <div class="hud__item"><div class="hud__k">${t(state.lang, 'hudMood')}</div><div class="hud__v" id="hud-mood">${state.drive.mood.toUpperCase()}</div></div>
      </div>
    `;
    tools.innerHTML = `
      <button type="button" class="tool ${state.shellXray ? 'is-active' : ''}" id="tool-xray" title="${t(state.lang, 'xrayTitle')}">
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
          <path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/>
        </svg>
      </button>
      <button type="button" class="tool ${state.simConfig.chaseCam ? 'is-active' : ''}" id="tool-chase" title="${t(state.lang, 'chaseTitle')}">
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
          <path d="M23 7l-7 5 7 5V7z"/><rect x="1" y="5" width="15" height="14" rx="2"/>
        </svg>
      </button>
    `;
    document.getElementById('tool-xray').onclick = () => {
      state.shellXray = !state.shellXray;
      renderBenchOverlays();
    };
    document.getElementById('tool-chase').onclick = () => {
      state.simConfig.chaseCam = !state.simConfig.chaseCam;
      saveState();
      renderBenchOverlays();
    };
    minimapWrap.style.display = 'block';
  } else {
    topLeft.innerHTML = `
      <div class="bench__title-row">
        <div class="badge-circle">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round">
            <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>
          </svg>
        </div>
        <div class="bench__heading">${t(state.lang, 'workbenchTitle')}</div>
      </div>
    `;

    const showPlay = state.stepIdx >= 1 && state.stepIdx <= 8;
    const showXray = state.stepIdx === 8;
    tools.innerHTML = `
      ${
        showPlay
          ? `<button type="button" class="tool tool--primary" id="tool-play" title="${t(state.lang, 'playTitle')}">
              ${
                state.isPlaying
                  ? '<svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg>'
                  : '<svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><polygon points="6,4 20,12 6,20"/></svg>'
              }
             </button>
             <button type="button" class="tool" id="tool-speed" title="${t(state.lang, 'speedTitle')}">${state.playSpeed}×</button>`
          : ''
      }
      ${
        showXray
          ? `<button type="button" class="tool ${state.shellXray ? 'is-active' : ''}" id="tool-xray" title="${t(state.lang, 'xrayTitle')}">
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
                <path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/>
              </svg>
             </button>`
          : ''
      }
      <button type="button" class="tool ${state.exploded ? 'is-active' : ''}" id="tool-explode" title="${t(state.lang, 'explodeTitle')}">
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
          <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"/>
        </svg>
      </button>
    `;

    if (showXray) {
      document.getElementById('tool-xray').onclick = () => {
        state.shellXray = !state.shellXray;
        renderBenchOverlays();
      };
    }

    if (showPlay) {
      document.getElementById('tool-play').onclick = () => {
        state.isPlaying = !state.isPlaying;
        if (state.isPlaying && state.animPhase >= 1) state.animPhase = 0;
        renderBenchOverlays();
      };
      document.getElementById('tool-speed').onclick = () => {
        state.playSpeed = state.playSpeed === 1 ? 2 : state.playSpeed === 2 ? 0.5 : 1;
        renderBenchOverlays();
      };
    }
    document.getElementById('tool-explode').onclick = () => {
      if (state.stepIdx === 0) return;
      state.exploded = !state.exploded;
      renderBenchOverlays();
    };
    minimapWrap.style.display = 'none';
  }

  // Program Flow mini-widget visible on Steps 09 (#code) and 10 (#drive)
  if (state.stepIdx >= 8) {
    flowMini.style.display = 'block';
    const activeId = state.drive.mode === 'auto' ? autoController.activeNode : null;
    flowMini.innerHTML = `
      <div class="flow-mini__svg">${renderFlowchartSvg(activeId, null, state.lang, true)}</div>
      <div class="flow-mini__foot">
        <span id="flow-mini-status">${state.drive.mode === 'auto' ? autoController.statusText : t(state.lang, 'flowAutoOff')}</span>
        <button type="button" class="flow-mini__expand" id="btn-open-flow" title="${t(state.lang, 'flowModalTitle')}">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
            <path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/>
          </svg>
        </button>
      </div>
    `;
    document.getElementById('btn-open-flow').onclick = () => {
      state.flowModalOpen = true;
      renderModals();
    };
  } else {
    flowMini.style.display = 'none';
  }
}

function renderTimeline() {
  const parts = getParts(state.board, state.lang);
  const steps = getSteps(state.board, state.lang);
  const el = document.getElementById('timeline');

  const cardsHtml = steps
    .map((s, idx) => {
      const done = isStepDone(s, parts);
      return `
        <button type="button" class="stepcard ${idx === state.stepIdx ? 'is-active' : ''} ${done ? 'is-done' : ''}" data-step-idx="${idx}">
          <div class="stepcard__icon">${getStepThumbnailSvg(s.id, state.board)}</div>
          <div class="stepcard__meta">
            <span class="stepcard__num">${done ? '✓ ' : ''}${s.num}</span>
            <span class="stepcard__name">${s.short}</span>
          </div>
        </button>
      `;
    })
    .join('');

  el.innerHTML = `
    <button type="button" class="nav-arrow" id="tl-prev" ${state.stepIdx === 0 ? 'disabled' : ''}>‹</button>
    <div class="timeline-track" id="tl-track">${cardsHtml}</div>
    <button type="button" class="nav-arrow" id="tl-next" ${state.stepIdx === steps.length - 1 ? 'disabled' : ''}>›</button>
  `;

  el.querySelectorAll('[data-step-idx]').forEach((btn) => {
    btn.onclick = () => goToStep(Number(btn.dataset.stepIdx));
  });
  document.getElementById('tl-prev').onclick = () => goToStep(state.stepIdx - 1);
  document.getElementById('tl-next').onclick = () => goToStep(state.stepIdx + 1);

  const activeCard = el.querySelector('.stepcard.is-active');
  if (activeCard) activeCard.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
}

function renderLessonCard() {
  const parts = getParts(state.board, state.lang);
  const steps = getSteps(state.board, state.lang);
  const step = steps[state.stepIdx];
  const card = document.getElementById('lesson-card');

  // Part detail view (.partview)
  if (state.partDetailId) {
    const part = parts.find((p) => p.id === state.partDetailId);
    if (part) {
      const fitStep = steps[part.step - 1];
      card.innerHTML = `
        <div class="lesson__body">
          <div class="partview__top">
            <button type="button" class="pill-back" id="btn-part-back">${t(state.lang, 'backToStep', { n: step.num, short: step.short })}</button>
            <span class="kbd">${t(state.lang, 'escBadge')}</span>
          </div>
          <div class="lesson__kicker">${part.category}</div>
          <h2 class="lesson__title">${part.name}</h2>
          <p class="lesson__intro" style="margin-top:10px;">${part.desc}</p>
          <div class="section-bar"><span class="section-bar__title">${t(state.lang, 'specsHeading')}</span></div>
          <div class="tile-list">
            ${part.specs.map((sp) => `<div class="spec-row"><span class="spec-row__k">${sp.k}</span><span class="spec-row__v">${sp.v}</span></div>`).join('')}
          </div>
          <div class="note-box">${t(state.lang, 'fittedInStep', { n: fitStep.num, short: fitStep.short })}</div>
        </div>
      `;
      document.getElementById('btn-part-back').onclick = () => {
        state.partDetailId = null;
        workbench.frameCamera(state.stepIdx === 0 ? 'mat' : 'bench');
        renderLessonCard();
      };
      return;
    }
  }

  let bodyHtml = '';

  if (step.id === 'parts') {
    const checkedCount = parts.filter((p) => state.checkedBom[p.id]).length;
    bodyHtml = `
      <p class="lesson__intro">${step.intro}</p>
      <div class="section-bar">
        <span class="section-bar__title">${t(state.lang, 'bomHeading')}</span>
        <span class="section-bar__count">${checkedCount} / ${parts.length}</span>
      </div>
      <div class="tile-list">
        ${parts
          .map((p) => {
            const chk = Boolean(state.checkedBom[p.id]);
            return `
              <div class="bom-row ${chk ? 'is-checked' : ''}" data-part-hover="${p.id}">
                <button type="button" class="checkbox" data-bom-toggle="${p.id}">${chk ? '✓' : ''}</button>
                <span class="qty-pill">${p.qty}</span>
                <button type="button" class="bom-row__name" data-part-open="${p.id}">${p.name}</button>
              </div>
            `;
          })
          .join('')}
      </div>
      <div class="section-bar"><span class="section-bar__title">${t(state.lang, 'toolsHeading')}</span></div>
      <div class="tools-grid">${step.tools.map((tl) => `<span class="tool-tag">${tl}</span>`).join('')}</div>
      <div class="note-box">${step.note}</div>
    `;
  } else if (step.id === 'wiring') {
    bodyHtml = `
      <p class="lesson__intro">${step.intro}</p>
      <div class="section-bar">
        <span class="section-bar__title">${t(state.lang, 'pinMapHeading')} · ${state.board.toUpperCase()}</span>
      </div>
      <div class="tile-list">
        ${step.pins
          .map(
            (pr) => `
            <div class="pin-row" data-wire-hover="${pr.id}">
              <span class="pin-row__label">${pr.label}</span>
              <span class="pin-badge">${pr.pin}</span>
            </div>`
          )
          .join('')}
      </div>
      <div class="note-box">${step.note}</div>
    `;
  } else if (step.id === 'code') {
    const doneTasks = step.tasks.filter((_, i) => state.checkedTasks[`${step.id}_${i}`]).length;
    const sk = step.sketches[state.codeTabIdx] || step.sketches[0];
    bodyHtml = `
      <p class="lesson__intro">${step.intro}</p>
      <div class="section-bar">
        <span class="section-bar__title">${t(state.lang, 'doThisHeading')}</span>
        <span class="section-bar__count">${doneTasks} / ${step.tasks.length}</span>
      </div>
      <div class="tile-list">
        ${step.tasks
          .map((tk, i) => {
            const chk = Boolean(state.checkedTasks[`${step.id}_${i}`]);
            return `
              <button type="button" class="task-row ${chk ? 'is-checked' : ''}" data-task-toggle="${step.id}_${i}">
                <span class="checkbox checkbox--num">${chk ? '✓' : i + 1}</span>
                <span class="task-row__text">${tk}</span>
              </button>`;
          })
          .join('')}
      </div>
      <div class="section-bar"><span class="section-bar__title">${t(state.lang, 'sketchesHeading')}</span></div>
      <div class="code-tabs">
        ${step.sketches
          .map((s, idx) => `<button type="button" class="code-tab ${idx === state.codeTabIdx ? 'is-active' : ''}" data-code-tab="${idx}">${s.tab}</button>`)
          .join('')}
      </div>
      <div class="terminal">
        <div class="terminal__bar">
          <span>${sk.filename}</span>
          <div class="terminal__actions">
            <button type="button" class="term-btn" id="btn-copy-code">${t(state.lang, 'copyBtn')}</button>
            <button type="button" class="term-btn" id="btn-dl-code">${t(state.lang, 'downloadBtn')}</button>
          </div>
        </div>
        <pre class="terminal__pre"><code>${escapeHtml(sk.code)}</code></pre>
      </div>
      <div class="section-bar"><span class="section-bar__title">${t(state.lang, 'troubleshootHeading')}</span></div>
      <div class="tile-list">
        ${step.troubleshoot.map((tr) => `<div class="spec-row"><span class="spec-row__k">${tr.q}</span><span class="spec-row__v">${tr.a}</span></div>`).join('')}
      </div>
    `;
  } else if (step.id === 'drive') {
    const d = state.drive;
    bodyHtml = `
      <div class="section-bar" style="margin-top:0;"><span class="section-bar__title">${t(state.lang, 'driveHeading')}</span></div>
      <div class="drive-grid">
        <div class="dpad">
          <div></div>
          <button type="button" class="dpad__btn" data-dpad="up">▲</button>
          <div></div>
          <button type="button" class="dpad__btn" data-dpad="left">◀</button>
          <button type="button" class="dpad__btn dpad__stop" data-dpad="stop">■</button>
          <button type="button" class="dpad__btn" data-dpad="right">▶</button>
          <div></div>
          <button type="button" class="dpad__btn" data-dpad="down">▼</button>
          <div></div>
        </div>
        <div style="display:flex;flex-direction:column;gap:10px;">
          <div class="slider-row">
            <div class="slider-row__head"><span>${t(state.lang, 'speedLabel')}</span><span id="val-speed">${d.speedPct}%</span></div>
            <input type="range" min="20" max="100" value="${d.speedPct}" class="slider" id="rng-speed" />
          </div>
          <div>
            <div style="font-size:12.5px;font-weight:600;margin-bottom:4px;">${t(state.lang, 'modeLabel')}</div>
            <div class="seg" style="width:100%;justify-content:space-between;">
              <button type="button" class="seg__btn ${d.mode === 'manual' ? 'is-active' : ''}" data-mode="manual" style="flex:1;justify-content:center;">${t(state.lang, 'modeManual')}</button>
              <button type="button" class="seg__btn ${d.mode === 'auto' ? 'is-active' : ''}" data-mode="auto" style="flex:1;justify-content:center;">${t(state.lang, 'modeAuto')}</button>
              <button type="button" class="seg__btn ${d.mode === 'stop' ? 'is-active' : ''}" data-mode="stop" style="flex:1;justify-content:center;">${t(state.lang, 'modeStop')}</button>
            </div>
          </div>
        </div>
      </div>

      <div class="section-bar"><span class="section-bar__title">${t(state.lang, 'petActionsHeading')}</span></div>
      <div class="pet-actions">
        ${[
          ['stand', 'actStand'],
          ['sit', 'actSit'],
          ['wave', 'actWave'],
          ['mambo', 'actMambo'],
          ['stretch', 'actStretch'],
          ['sleep', 'actSleep'],
        ]
          .map(([act, key]) => `<button type="button" class="pet-btn ${d.action === act ? 'is-active' : ''}" data-pet-act="${act}">${t(state.lang, key)}</button>`)
          .join('')}
        <button type="button" class="pet-btn" id="btn-head-pat">🐾 ${t(state.lang, 'actPet')}</button>
      </div>

      <div class="section-bar"><span class="section-bar__title">${t(state.lang, 'actuatorsHeading')}</span></div>
      <div class="actuators-row">
        <div class="switch-tile">
          <span>${t(state.lang, 'ledLabel')}</span>
          <button type="button" class="toggle ${d.ledOn ? 'is-on' : ''}" id="tgl-led"></button>
        </div>
        <div class="switch-tile">
          <span>${t(state.lang, 'buzzerLabel')}</span>
          <button type="button" class="toggle ${d.buzzerOn ? 'is-on' : ''}" id="tgl-buzzer"></button>
        </div>
      </div>
      <div class="slider-row" style="margin-top:10px;">
        <div class="slider-row__head"><span>${t(state.lang, 'pitchLabel')}</span><span id="val-pitch">${d.pitchDeg}°</span></div>
        <input type="range" min="-18" max="18" value="${d.pitchDeg}" class="slider" id="rng-pitch" />
      </div>

      <div class="kbd-strip">
        <span><span class="kbd">WASD</span> drive</span>
        <span><span class="kbd">Space</span> stop</span>
        <span><span class="kbd">M</span> mambo</span>
        <span><span class="kbd">L</span> LED</span>
        <span><span class="kbd">C</span> chase</span>
      </div>

      <div class="section-bar">
        <span class="section-bar__title">${t(state.lang, 'serialHeading')}</span>
        <button type="button" class="term-btn" id="btn-clear-serial" style="background:#edeae0;color:var(--ink);">${t(state.lang, 'clearBtn')}</button>
      </div>
      <div class="terminal">
        <div class="serial-log" id="serial-log">${renderSerialLines()}</div>
      </div>
    `;
  } else {
    // Steps 02..07
    const needParts = (step.need || []).map((id) => parts.find((p) => p.id === id)).filter(Boolean);
    const doneTasks = (step.tasks || []).filter((_, i) => state.checkedTasks[`${step.id}_${i}`]).length;
    bodyHtml = `
      <p class="lesson__intro">${step.intro}</p>
      <div class="section-bar"><span class="section-bar__title">${t(state.lang, 'youNeedHeading')}</span></div>
      <div class="tile-list">
        ${needParts
          .map(
            (p) => `
            <button type="button" class="need-chip" data-part-open="${p.id}" data-part-hover="${p.id}">
              <span class="qty-pill">${p.qty}</span>
              <span class="bom-row__name">${p.name}</span>
            </button>`
          )
          .join('')}
      </div>
      <div class="section-bar">
        <span class="section-bar__title">${t(state.lang, 'doThisHeading')}</span>
        <span class="section-bar__count">${doneTasks} / ${step.tasks.length}</span>
      </div>
      <div class="tile-list">
        ${step.tasks
          .map((tk, i) => {
            const chk = Boolean(state.checkedTasks[`${step.id}_${i}`]);
            return `
              <button type="button" class="task-row ${chk ? 'is-checked' : ''}" data-task-toggle="${step.id}_${i}">
                <span class="checkbox checkbox--num">${chk ? '✓' : i + 1}</span>
                <span class="task-row__text">${tk}</span>
              </button>`;
          })
          .join('')}
      </div>
      <div class="note-box">${step.note}</div>
    `;
  }

  const nextStep = steps[state.stepIdx + 1];
  card.innerHTML = `
    <div class="lesson__head">
      <div class="badge-circle badge-circle--lg">${step.num}</div>
      <div>
        <div class="lesson__kicker">${step.kicker}</div>
        <h1 class="lesson__title">${step.title}</h1>
      </div>
    </div>
    <div class="lesson__body">${bodyHtml}</div>
    <div class="lesson__foot">
      <button type="button" class="btn-ghost" id="btn-prev-step" ${state.stepIdx === 0 ? 'disabled' : ''}>${t(state.lang, 'backBtn')}</button>
      <span style="font-size:12px;color:var(--muted);">${t(state.lang, 'stepsHint')}</span>
      <button type="button" class="btn-primary" id="btn-next-step">
        ${nextStep ? `${t(state.lang, 'nextPrefix')}${nextStep.short} →` : t(state.lang, 'startOver')}
      </button>
    </div>
  `;

  bindLessonInteractions(step);
}

function bindLessonInteractions(step) {
  const card = document.getElementById('lesson-card');

  card.querySelectorAll('[data-bom-toggle]').forEach((btn) => {
    btn.onclick = () => {
      const id = btn.dataset.bomToggle;
      state.checkedBom[id] = !state.checkedBom[id];
      saveState();
      renderTimeline();
      renderLessonCard();
    };
  });

  card.querySelectorAll('[data-task-toggle]').forEach((btn) => {
    btn.onclick = () => {
      const k = btn.dataset.taskToggle;
      state.checkedTasks[k] = !state.checkedTasks[k];
      saveState();
      renderTimeline();
      renderLessonCard();
    };
  });

  card.querySelectorAll('[data-part-open]').forEach((btn) => {
    btn.onclick = () => {
      state.partDetailId = btn.dataset.partOpen;
      state.hoveredPartId = btn.dataset.partOpen;
      workbench.frameCamera('bench', state.partDetailId);
      renderLessonCard();
    };
  });

  card.querySelectorAll('[data-part-hover]').forEach((row) => {
    row.onmouseenter = () => {
      state.hoveredPartId = row.dataset.partHover;
    };
    row.onmouseleave = () => {
      if (!state.partDetailId) state.hoveredPartId = null;
    };
  });

  card.querySelectorAll('[data-wire-hover]').forEach((row) => {
    row.onmouseenter = () => {
      state.hoveredWireId = row.dataset.wireHover;
    };
    row.onmouseleave = () => {
      state.hoveredWireId = null;
    };
  });

  card.querySelectorAll('[data-code-tab]').forEach((btn) => {
    btn.onclick = () => {
      state.codeTabIdx = Number(btn.dataset.codeTab);
      renderLessonCard();
    };
  });

  const copyBtn = document.getElementById('btn-copy-code');
  if (copyBtn) {
    copyBtn.onclick = () => {
      const sk = step.sketches[state.codeTabIdx];
      navigator.clipboard?.writeText(sk.code).catch(() => {});
      copyBtn.textContent = t(state.lang, 'copiedBtn');
      setTimeout(() => {
        copyBtn.textContent = t(state.lang, 'copyBtn');
      }, 1500);
    };
  }

  const dlBtn = document.getElementById('btn-dl-code');
  if (dlBtn) {
    dlBtn.onclick = () => {
      const sk = step.sketches[state.codeTabIdx];
      const blob = new Blob([sk.code], { type: 'text/plain' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = sk.filename;
      a.click();
    };
  }

  // Drive Step 10 bindings
  if (step.id === 'drive') {
    const setDpad = (dir, active) => {
      if (dir === 'stop') {
        state.drive.mode = 'stop';
        state.drive.dpad = { throttle: 0, turn: 0 };
        logSerial('EMERGENCY STOP');
        renderLessonCard();
        return;
      }
      if (active) state.drive.mode = 'manual';
      state.drive.dpad = active
        ? {
            throttle: dir === 'up' ? 1 : dir === 'down' ? -1 : 0,
            turn: dir === 'left' ? 1 : dir === 'right' ? -1 : 0,
          }
        : { throttle: 0, turn: 0 };
    };
    card.querySelectorAll('[data-dpad]').forEach((btn) => {
      const dir = btn.dataset.dpad;
      btn.onpointerdown = () => setDpad(dir, true);
      btn.onpointerup = () => setDpad(dir, false);
      btn.onpointerleave = () => setDpad(dir, false);
    });

    const rngSpeed = document.getElementById('rng-speed');
    rngSpeed.oninput = () => {
      state.drive.speedPct = Number(rngSpeed.value);
      document.getElementById('val-speed').textContent = `${state.drive.speedPct}%`;
    };

    const rngPitch = document.getElementById('rng-pitch');
    rngPitch.oninput = () => {
      state.drive.pitchDeg = Number(rngPitch.value);
      document.getElementById('val-pitch').textContent = `${state.drive.pitchDeg}°`;
    };

    card.querySelectorAll('[data-mode]').forEach((btn) => {
      btn.onclick = () => {
        state.drive.mode = btn.dataset.mode;
        if (state.drive.mode === 'auto') {
          autoController.reset();
          logSerial('Mode -> AUTO (Obstacle avoider active)', 'ok');
        } else {
          logSerial(`Mode -> ${state.drive.mode.toUpperCase()}`);
        }
        renderBenchOverlays();
        renderLessonCard();
      };
    });

    card.querySelectorAll('[data-pet-act]').forEach((btn) => {
      btn.onclick = () => {
        const act = btn.dataset.petAct;
        state.drive.mode = 'manual';
        state.drive.action = act;
        state.drive.mood = act === 'mambo' ? 'mambo' : act === 'sleep' ? 'sleep' : 'happy';
        if (act === 'mambo') playMamboJingle(state.simConfig.buzzerAudio);
        else playPetChirp(state.simConfig.buzzerAudio);
        logSerial(`Pet Action -> ${act.toUpperCase()}`, 'ok');
        renderLessonCard();
      };
    });

    document.getElementById('btn-head-pat').onclick = () => {
      state.drive.mode = 'manual';
      state.drive.mood = 'pet';
      state.drive.action = 'wave';
      playPetChirp(state.simConfig.buzzerAudio);
      logSerial('TTP223 Head Touch -> Happy chirp & wave!', 'ok');
      setTimeout(() => {
        if (state.drive.mood === 'pet') state.drive.mood = 'happy';
      }, 2200);
      renderLessonCard();
    };

    document.getElementById('tgl-led').onclick = () => {
      state.drive.ledOn = !state.drive.ledOn;
      logSerial(`Collar LED: ${state.drive.ledOn ? 'ON' : 'OFF'}`);
      renderLessonCard();
    };

    document.getElementById('tgl-buzzer').onclick = () => {
      state.drive.buzzerOn = !state.drive.buzzerOn;
      if (state.drive.buzzerOn) playAlertBeep(state.simConfig.buzzerAudio);
      logSerial(`Buzzer: ${state.drive.buzzerOn ? 'ON' : 'OFF'}`);
      renderLessonCard();
    };

    document.getElementById('btn-clear-serial').onclick = () => {
      state.drive.serialLines = [];
      document.getElementById('serial-log').innerHTML = '';
    };
  }

  document.getElementById('btn-prev-step').onclick = () => goToStep(state.stepIdx - 1);
  document.getElementById('btn-next-step').onclick = () => {
    if (state.stepIdx < STEP_ROUTES.length - 1) goToStep(state.stepIdx + 1);
    else goToStep(0);
  };
}

function renderModals() {
  const root = document.getElementById('modal-root');
  if (!state.settingsOpen && !state.flowModalOpen) {
    root.innerHTML = '';
    return;
  }

  if (state.settingsOpen) {
    root.innerHTML = `
      <div class="modal-backdrop" id="modal-bg">
        <div class="modal-card">
          <div class="modal-head">
            <div class="modal-title">${t(state.lang, 'settingsTitle')}</div>
            <button type="button" class="icon-pill icon-pill--sq" id="btn-close-modal">✕</button>
          </div>
          <div class="section-bar"><span class="section-bar__title">${t(state.lang, 'connectLabel')}</span></div>
          <div class="seg" style="width:100%;">
            <button type="button" class="seg__btn ${state.simConfig.target === 'sim' ? 'is-active' : ''}" data-target="sim" style="flex:1;justify-content:center;">${t(state.lang, 'simPill')}</button>
            <button type="button" class="seg__btn ${state.simConfig.target === 'real' ? 'is-active' : ''}" data-target="real" style="flex:1;justify-content:center;">${t(state.lang, 'realPill')}</button>
          </div>
          <p style="font-size:13px;color:var(--muted);margin:8px 0 12px;">
            ${state.simConfig.target === 'sim' ? t(state.lang, 'connectSimDesc') : t(state.lang, 'connectRealDesc')}
          </p>
          <div class="section-bar"><span class="section-bar__title">${t(state.lang, 'displaySoundHeading')}</span></div>
          <div class="tile-list">
            <div class="switch-tile"><span>${t(state.lang, 'optBuzzer')}</span><button type="button" class="toggle ${state.simConfig.buzzerAudio ? 'is-on' : ''}" id="set-buzzer"></button></div>
            <div class="switch-tile"><span>${t(state.lang, 'optBeam')}</span><button type="button" class="toggle ${state.simConfig.showBeam ? 'is-on' : ''}" id="set-beam"></button></div>
            <div class="switch-tile"><span>${t(state.lang, 'optChase')}</span><button type="button" class="toggle ${state.simConfig.chaseCam ? 'is-on' : ''}" id="set-chase"></button></div>
          </div>
          <div style="display:flex;justify-content:space-between;margin-top:16px;">
            <button type="button" class="btn-ghost" id="btn-reset-sim">${t(state.lang, 'resetSimBtn')}</button>
            <button type="button" class="btn-primary" id="btn-apply-settings">${t(state.lang, 'applyBtn')}</button>
          </div>
        </div>
      </div>
    `;

    root.querySelectorAll('[data-target]').forEach((b) => {
      b.onclick = () => {
        state.simConfig.target = b.dataset.target;
        renderModals();
      };
    });
    document.getElementById('set-buzzer').onclick = () => {
      state.simConfig.buzzerAudio = !state.simConfig.buzzerAudio;
      renderModals();
    };
    document.getElementById('set-beam').onclick = () => {
      state.simConfig.showBeam = !state.simConfig.showBeam;
      renderModals();
    };
    document.getElementById('set-chase').onclick = () => {
      state.simConfig.chaseCam = !state.simConfig.chaseCam;
      renderModals();
    };
    document.getElementById('btn-reset-sim').onclick = () => {
      workbench.dog.root.position.set(0, 0, 0);
      workbench.dog.root.rotation.set(0, 0, 0);
      autoController.reset();
      logSerial('Simulation pose reset to origin');
      state.settingsOpen = false;
      renderModals();
    };
    document.getElementById('btn-close-modal').onclick =
      document.getElementById('btn-apply-settings').onclick = () => {
        saveState();
        state.settingsOpen = false;
        renderModals();
        renderBenchOverlays();
      };
    document.getElementById('modal-bg').onclick = (e) => {
      if (e.target.id === 'modal-bg') {
        state.settingsOpen = false;
        renderModals();
      }
    };
  } else if (state.flowModalOpen) {
    const sel = FLOW_NODES.find((n) => n.id === state.selectedFlowId) || FLOW_NODES[1];
    const activeId = state.drive.mode === 'auto' ? autoController.activeNode : null;
    const zh = state.lang === 'zh';

    root.innerHTML = `
      <div class="modal-backdrop" id="modal-bg">
        <div class="modal-card modal-card--wide">
          <div class="modal-head">
            <div>
              <span class="modal-title">${t(state.lang, 'flowModalTitle')}</span>
              <span style="margin-left:10px;font-size:13px;color:var(--muted);">${t(state.lang, 'flowModalSub')}</span>
            </div>
            <div style="display:flex;align-items:center;gap:10px;">
              <span style="font-size:12.5px;color:var(--muted);">${t(state.lang, 'flowPickHint')}</span>
              <button type="button" class="icon-pill icon-pill--sq" id="btn-close-modal">✕</button>
            </div>
          </div>
          <div class="flow-svg-box" id="flow-modal-svg">${renderFlowchartSvg(activeId, state.selectedFlowId, state.lang, false)}</div>
          <div class="flow-detail-grid">
            <div class="card" style="padding:12px 14px;">
              <span class="qty-pill" style="background:var(--yellow);color:var(--yellow-ink);">${sel.type.toUpperCase()}</span>
              <h3 style="margin:8px 0 6px;color:var(--ink);">${zh ? sel.labelZh : sel.labelEn}</h3>
              <p style="margin:0;font-size:13.5px;color:var(--ink-soft);">${zh ? sel.descZh : sel.descEn}</p>
            </div>
            <div class="terminal">
              <div class="terminal__bar"><span>${state.board === 'stm32' ? 'manbo_stm32_pet.c' : 'manbo_esp32_pet.ino'} · ${sel.lines}</span></div>
              <pre class="terminal__pre"><code>${escapeHtml(sel.code)}</code></pre>
            </div>
          </div>
        </div>
      </div>
    `;

    root.querySelectorAll('[data-flow-id]').forEach((g) => {
      g.onclick = () => {
        state.selectedFlowId = g.dataset.flowId;
        renderModals();
      };
    });
    document.getElementById('btn-close-modal').onclick = () => {
      state.flowModalOpen = false;
      renderModals();
    };
    document.getElementById('modal-bg').onclick = (e) => {
      if (e.target.id === 'modal-bg') {
        state.flowModalOpen = false;
        renderModals();
      }
    };
  }
}

function goToStep(idx, autoPlay = true) {
  const clamped = Math.max(0, Math.min(STEP_ROUTES.length - 1, idx));
  state.stepIdx = clamped;
  state.partDetailId = null;
  state.hoveredPartId = null;
  state.hoveredWireId = null;
  state.exploded = false;

  const isAnimatedStep = clamped >= 1 && clamped <= 8;
  if (autoPlay && isAnimatedStep) {
    state.isPlaying = true;
    state.animPhase = 0;
  } else {
    state.isPlaying = false;
    state.animPhase = 1;
  }

  // Welcome wave + chirp when entering Step 10 (#drive)
  if (autoPlay && clamped === 9) {
    state.drive.mode = 'manual';
    state.drive.action = 'wave';
    state.drive.mood = 'pet';
    playPetChirp(state.simConfig.buzzerAudio);
    setTimeout(() => {
      if (state.stepIdx === 9 && state.drive.action === 'wave') {
        state.drive.action = 'stand';
        state.drive.mood = 'happy';
        renderLessonCard();
      }
    }, 1500);
  }

  const targetHash = STEP_ROUTES[clamped].hash;
  if (window.location.hash !== targetHash) {
    window.location.hash = targetHash;
  }
  const isArena = clamped === 9;
  const stepId = STEP_ROUTES[clamped].id;
  workbench.setMode(isArena);
  workbench.frameCamera(clamped === 0 ? 'mat' : isArena ? 'arena' : 'bench', null, stepId, false);
  renderAll();
}

function renderAll() {
  renderTopbar();
  renderBenchOverlays();
  renderTimeline();
  renderLessonCard();
  renderModals();
}

window.addEventListener('hashchange', () => {
  if (window.location.hash === STEP_ROUTES[state.stepIdx].hash) return;
  const prevIdx = state.stepIdx;
  syncStepFromHash();
  if (prevIdx !== state.stepIdx && state.stepIdx >= 1 && state.stepIdx <= 8) {
    state.isPlaying = true;
    state.animPhase = 0;
  }
  const isArena = state.stepIdx === 9;
  const stepId = STEP_ROUTES[state.stepIdx].id;
  workbench.setMode(isArena);
  workbench.frameCamera(state.stepIdx === 0 ? 'mat' : isArena ? 'arena' : 'bench', null, stepId, false);
  renderAll();
});

// Keyboard shortcuts
window.addEventListener('keydown', (e) => {
  if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
  const k = e.key.toLowerCase();

  if (e.key === 'Escape') {
    if (state.settingsOpen || state.flowModalOpen) {
      state.settingsOpen = false;
      state.flowModalOpen = false;
      renderModals();
      return;
    }
    if (state.partDetailId) {
      state.partDetailId = null;
      workbench.frameCamera(state.stepIdx === 0 ? 'mat' : 'bench');
      renderLessonCard();
      return;
    }
  }

  if (state.stepIdx !== 9) {
    if (e.key === 'ArrowRight') goToStep(state.stepIdx + 1);
    else if (e.key === 'ArrowLeft') goToStep(state.stepIdx - 1);
    else if (k === 'e' && state.stepIdx > 0) {
      state.exploded = !state.exploded;
      renderBenchOverlays();
    }
    return;
  }

  // Step 10 controls
  if (k === 'w' || e.key === 'ArrowUp') {
    state.drive.mode = 'manual';
    state.drive.keys.up = true;
  } else if (k === 's' || e.key === 'ArrowDown') {
    state.drive.mode = 'manual';
    state.drive.keys.down = true;
  } else if (k === 'a' || e.key === 'ArrowLeft') {
    state.drive.mode = 'manual';
    state.drive.keys.left = true;
  } else if (k === 'd' || e.key === 'ArrowRight') {
    state.drive.mode = 'manual';
    state.drive.keys.right = true;
  } else if (e.code === 'Space') {
    e.preventDefault();
    state.drive.mode = 'stop';
    logSerial('EMERGENCY STOP');
    renderLessonCard();
  } else if (k === 'l') {
    state.drive.ledOn = !state.drive.ledOn;
    renderLessonCard();
  } else if (k === 'm') {
    state.drive.mode = 'manual';
    state.drive.action = 'mambo';
    state.drive.mood = 'mambo';
    playMamboJingle(state.simConfig.buzzerAudio);
    logSerial('Pet Action -> MAMBO!', 'ok');
    renderLessonCard();
  } else if (k === 'x' && state.stepIdx >= 8) {
    state.shellXray = !state.shellXray;
    renderBenchOverlays();
  } else if (k === 'c') {
    state.simConfig.chaseCam = !state.simConfig.chaseCam;
    saveState();
    renderBenchOverlays();
  }
});

window.addEventListener('keyup', (e) => {
  const k = e.key.toLowerCase();
  if (k === 'w' || e.key === 'ArrowUp') state.drive.keys.up = false;
  if (k === 's' || e.key === 'ArrowDown') state.drive.keys.down = false;
  if (k === 'a' || e.key === 'ArrowLeft') state.drive.keys.left = false;
  if (k === 'd' || e.key === 'ArrowRight') state.drive.keys.right = false;
});

// Clicking Step 01 floating label opens Part Detail
document.getElementById('label-layer').addEventListener('click', (e) => {
  const btn = e.target.closest('[data-part-id]');
  if (!btn) return;
  state.partDetailId = btn.dataset.partId;
  state.hoveredPartId = btn.dataset.partId;
  renderLessonCard();
});

// Initial setup & 60 FPS loop
const isInitArena = state.stepIdx === 9;
const initStepId = STEP_ROUTES[state.stepIdx].id;
workbench.dog.setBoard(state.board);
workbench.setMode(isInitArena);
workbench.frameCamera(state.stepIdx === 0 ? 'mat' : isInitArena ? 'arena' : 'bench', null, initStepId, true);
renderAll();

let lastTs = performance.now();
let simTime = 0;
let hudTick = 0;

function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, (now - lastTs) / 1000);
  lastTs = now;
  simTime += dt;

  const isArena = state.stepIdx === 9;
  const isMat = state.stepIdx === 0;

  if (state.isPlaying) {
    const durationSec = state.stepIdx === 7 ? 4.2 : 2.6;
    state.animPhase += (dt / durationSec) * state.playSpeed;
    if (state.animPhase >= 1) {
      state.animPhase = 1;
      state.isPlaying = false;
      renderBenchOverlays();
    }
  } else {
    state.animPhase = 1;
  }

  const progWrap = document.getElementById('bench-progress');
  const progFill = document.getElementById('bench-progress-fill');
  if (progWrap && progFill) {
    progWrap.classList.toggle('is-visible', state.isPlaying);
    progFill.style.width = `${Math.round(state.animPhase * 100)}%`;
  }

  const buildInfo = workbench.dog.applyBuildState({
    stepNum: state.stepIdx + 1,
    isMatLayout: isMat,
    explodeAmt: isMat || isArena ? 0 : state.exploded ? 1 : 0,
    highlightPartId: state.hoveredPartId,
    highlightWireId: state.hoveredWireId,
    animPhase: Math.min(1, state.animPhase),
    isPlaying: state.isPlaying,
    shellXray: state.shellXray,
    dt,
  });

  // Sync active animating task row / pin row highlight without re-rendering DOM
  const lessonCard = document.getElementById('lesson-card');
  if (lessonCard) {
    const taskRows = lessonCard.querySelectorAll('.task-row');
    taskRows.forEach((row, idx) => {
      row.classList.toggle('is-animating', state.isPlaying && idx === buildInfo.activeTaskIndex);
    });
    const pinRows = lessonCard.querySelectorAll('.pin-row');
    pinRows.forEach((row) => {
      row.classList.toggle('is-animating', state.isPlaying && row.dataset.wireHover === buildInfo.activeAutoWireId);
    });
  }

  if (!isMat) {
    let throttle = 0;
    let turn = 0;
    let headYawDeg = 0;
    let action = 'stand';
    let mood = 'happy';
    let ledActive = false;

    if (isArena) {
      const frontDist = workbench.measureDistanceCm(0);
      const leftDist = workbench.measureDistanceCm(Math.PI / 4);
      const rightDist = workbench.measureDistanceCm(-Math.PI / 4);
      state.drive.frontDistCm = frontDist;

      if (state.drive.mode === 'auto') {
        const out = autoController.step(dt, {
          frontDistCm: frontDist,
          leftDistCm: leftDist,
          rightDistCm: rightDist,
        });
        throttle = out.throttle;
        turn = out.turn;
        headYawDeg = out.headYawDeg;
        action = out.action;
        mood = out.mood;
        ledActive = out.ledAlert || state.drive.ledOn;
        if (out.beep) {
          playAlertBeep(state.simConfig.buzzerAudio);
          logSerial(out.statusText, 'warn');
        }
      } else if (state.drive.mode === 'manual') {
        throttle =
          (state.drive.keys.up ? 1 : 0) -
          (state.drive.keys.down ? 1 : 0) +
          state.drive.dpad.throttle;
        turn =
          (state.drive.keys.left ? 1 : 0) -
          (state.drive.keys.right ? 1 : 0) +
          state.drive.dpad.turn;
        throttle = Math.max(-1, Math.min(1, throttle));
        turn = Math.max(-1, Math.min(1, turn));
        action = state.drive.action;
        mood = state.drive.mood;
        ledActive = state.drive.ledOn;
      } else {
        action = 'stand';
        mood = 'alert';
        ledActive = true;
      }

      // Move dog in arena
      if (Math.abs(turn) > 0.02) {
        workbench.dog.root.rotation.y += turn * dt * 2.1 * (0.5 + state.drive.speedPct / 100);
      }
      if (Math.abs(throttle) > 0.02) {
        const moveSpd = throttle * dt * 14 * (0.4 + state.drive.speedPct / 120);
        const yaw = workbench.dog.root.rotation.y;
        const nx = workbench.dog.root.position.x + Math.sin(yaw) * moveSpd;
        const nz = workbench.dog.root.position.z + Math.cos(yaw) * moveSpd;
        if (!workbench.checkCollision(nx, nz)) {
          workbench.dog.root.position.x = nx;
          workbench.dog.root.position.z = nz;
        }
      }

      workbench.dog.setBeamVisible(state.simConfig.showBeam, frontDist);
      workbench.updateChaseCamera(state.simConfig.chaseCam);
      drawMinimap(document.getElementById('minimap-canvas'), {
        dogX: workbench.dog.root.position.x,
        dogZ: workbench.dog.root.position.z,
        dogYaw: workbench.dog.root.rotation.y,
        obstacles: [
          { kind: 'box', x: 0, z: 26, w: 12, d: 8, rot: 0.12, color: '#d49a5a' },
          { kind: 'cylinder', x: -24, z: 18, r: 5.5, color: '#e07a5f' },
          { kind: 'box', x: 25, z: -12, w: 14, d: 10, rot: -0.35, color: '#c99357' },
          { kind: 'cylinder', x: 18, z: 32, r: 4.5, color: '#5c8ab8' },
          { kind: 'box', x: -26, z: -24, w: 11, d: 11, rot: 0.25, color: '#d49a5a' },
          { kind: 'cylinder', x: -6, z: -34, r: 5.0, color: '#e07a5f' },
        ],
        arenaHalfSize: 55,
      });
    } else {
      workbench.dog.setBeamVisible(false);
    }

    const pose = computeQuadrupedPose({
      action,
      time: simTime,
      moveThrottle: throttle,
      moveTurn: turn,
      speedPct: state.drive.speedPct,
      pitchDeg: isArena ? state.drive.pitchDeg : 0,
      headYawDeg,
    });
    if (!isArena && buildInfo.stepSelfTestPose) {
      if (typeof buildInfo.stepSelfTestPose.headYaw === 'number') {
        pose.headYaw = buildInfo.stepSelfTestPose.headYaw;
      }
      if (typeof buildInfo.stepSelfTestPose.tailWag === 'number') {
        pose.tailWag = buildInfo.stepSelfTestPose.tailWag;
      }
      if (typeof buildInfo.stepSelfTestPose.flex === 'number') {
        for (const k of ['fl', 'fr', 'rl', 'rr']) {
          pose.joints[k].hipRad += buildInfo.stepSelfTestPose.flex;
          pose.joints[k].kneeRad -= buildInfo.stepSelfTestPose.flex * 1.4;
        }
      }
    }
    workbench.dog.applyPose(pose, dt, false);
    workbench.dog.setLedState(Boolean(buildInfo.stepSelfTestLed) || ledActive);
    state.drive.gaitLabel = pose.gaitLabel;
    state.drive.mood = mood;

    // Periodic OLED blink
    const blink = simTime % 4.2 > 4.02;
    workbench.dog.oledFace.draw(mood, blink);

    // Lightweight HUD text refresh (10 Hz)
    hudTick += dt;
    if (isArena && hudTick > 0.1) {
      hudTick = 0;
      const distEl = document.getElementById('hud-dist');
      const gaitEl = document.getElementById('hud-gait');
      const moodEl = document.getElementById('hud-mood');
      if (distEl) {
        distEl.textContent = `${state.drive.frontDistCm.toFixed(1)} cm`;
        distEl.classList.toggle('is-alert', state.drive.frontDistCm < 24);
      }
      if (gaitEl) gaitEl.textContent = state.drive.gaitLabel;
      if (moodEl) moodEl.textContent = state.drive.mood.toUpperCase();
      const flowStatus = document.getElementById('flow-mini-status');
      if (flowStatus && state.drive.mode === 'auto') {
        flowStatus.textContent = autoController.statusText;
      }
    }
  } else {
    workbench.dog.setBeamVisible(false);
    workbench.dog.oledFace.draw('happy', false);
  }

  workbench.render(dt);
  workbench.syncMatLabels(getParts(state.board, state.lang), isMat && !state.partDetailId, state.hoveredPartId);
}

requestAnimationFrame(animate);
