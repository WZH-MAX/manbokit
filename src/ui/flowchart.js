import { FLOW_NODES } from '../data/steps.js';

const EDGES = [
  ['measure', 'way_clear'],
  ['way_clear', 'drive_on'],
  ['way_clear', 'stop_beep'],
  ['stop_beep', 'stuck_check'],
  ['stuck_check', 'back_off'],
  ['stuck_check', 'look_around'],
  ['look_around', 'room_to_turn'],
  ['room_to_turn', 'back_again'],
  ['room_to_turn', 'pick_clear_side'],
];

export function renderFlowchartSvg(activeNodeId, selectedNodeId, lang = 'zh', compact = false) {
  const zh = lang === 'zh';
  const nodeMap = Object.fromEntries(FLOW_NODES.map((n) => [n.id, n]));

  const edgesSvg = EDGES.map(([fromId, toId]) => {
    const a = nodeMap[fromId];
    const b = nodeMap[toId];
    const x1 = a.x + 56;
    const y1 = a.y + 20;
    const x2 = b.x + 56;
    const y2 = b.y + 20;
    return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#b9b29f" stroke-width="2" />`;
  }).join('');

  const nodesSvg = FLOW_NODES.map((n) => {
    const isActive = activeNodeId === n.id;
    const isSelected = selectedNodeId === n.id;
    const label = zh ? n.labelZh : n.labelEn;
    let fill = '#faf7ee';
    let stroke = '#cfc7b2';
    let textColor = '#1a2440';

    if (n.type === 'start') {
      fill = '#1e3a5c';
      stroke = '#1e3a5c';
      textColor = '#ffffff';
    } else if (n.type === 'decision') {
      fill = '#ffd977';
      stroke = '#e0a928';
      textColor = '#2b2611';
    }

    if (isActive) {
      stroke = '#1f9a78';
      if (n.type === 'action') fill = '#e8f7f1';
    }
    if (isSelected) {
      stroke = '#0e1932';
    }

    const cx = n.x + 56;
    const cy = n.y + 20;
    const shape =
      n.type === 'decision'
        ? `<polygon points="${cx},${cy - 22} ${cx + 58},${cy} ${cx},${cy + 22} ${cx - 58},${cy}" fill="${fill}" stroke="${stroke}" stroke-width="${isActive || isSelected ? 3 : 1.6}" />`
        : `<rect x="${n.x}" y="${n.y}" width="112" height="40" rx="${n.type === 'start' ? 20 : 8}" fill="${fill}" stroke="${stroke}" stroke-width="${isActive || isSelected ? 3 : 1.6}" />`;

    return `
      <g class="flow-node ${isActive ? 'is-active' : ''} ${isSelected ? 'is-selected' : ''}" data-flow-id="${n.id}" style="cursor:${compact ? 'default' : 'pointer'}">
        ${shape}
        <text x="${cx}" y="${cy + 4}" text-anchor="middle" font-size="11.5" font-weight="600" fill="${textColor}" font-family="'Roboto Condensed','Noto Sans SC',sans-serif">${label}</text>
      </g>
    `;
  }).join('');

  return `<svg viewBox="0 -10 980 205" class="flow-svg" xmlns="http://www.w3.org/2000/svg">${edgesSvg}${nodesSvg}</svg>`;
}
