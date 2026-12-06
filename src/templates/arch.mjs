import { esc, each } from './helpers.mjs';

// Architecture diagram of a project, drawn at build time as a blueprint-style SVG.
// Layout comes from profile.json (nodes on a column/row grid, edges, optional
// container group, "mine" = the owner's part); short labels come from content/*.json.

// Two orientations of the same drawing: "wide" (columns left to right) for tablets and
// desktops, and "tall" (the grid turned on its side, top to bottom) for phones, so the
// drawing fits a narrow screen without sideways scrolling. CSS shows one of them.
const LAYOUT = {
  wide: { COLW: 272, ROWH: 116 },
  tall: { COLW: 204, ROWH: 124 },
};
const BOXW = 158;
const BOXH = 62;
const PADX = 24;
const PADY = 44;

function geometry(mode) {
  const { COLW, ROWH } = LAYOUT[mode];
  const box = (n) => ({ x: PADX + n.col * COLW, y: PADY + n.row * ROWH });
  function edgePath(a, b) {
    const pa = box(a);
    const pb = box(b);
    if (a.row === b.row) {
      const leftToRight = a.col < b.col;
      const y = pa.y + BOXH / 2;
      const x1 = leftToRight ? pa.x + BOXW : pa.x;
      const x2 = leftToRight ? pb.x - 6 : pb.x + BOXW + 6;
      // The tall drawing has a narrow gap between columns, so the label goes above the target box.
      if (mode === 'tall') return { x1, y1: y, x2, y2: y, lx: pb.x, ly: pb.y - 10, anchor: 'start' };
      return { x1, y1: y, x2, y2: y, lx: (x1 + x2) / 2, ly: y - 10, anchor: 'middle' };
    }
    const x = pa.x + BOXW / 2;
    const down = a.row < b.row;
    const y1 = down ? pa.y + BOXH : pa.y;
    const y2 = down ? pb.y - 6 : pb.y + BOXH + 6;
    // In the tall drawing the label stays near the start of the arrow, clear of a group frame.
    const ly = mode === 'tall' ? (down ? y1 + 20 : y1 - 10) : (y1 + y2) / 2 + 4;
    return { x1: x, y1, x2: x, y2, lx: x + 10, ly, anchor: 'start' };
  }
  return { COLW, ROWH, box, edgePath };
}

// The tall drawing swaps columns and rows; a group that spanned columns spans rows.
function orient(arch, mode) {
  if (mode === 'wide') return arch;
  return {
    ...arch,
    nodes: arch.nodes.map((n) => ({ ...n, col: n.row, row: n.col })),
    group: arch.group && { label: arch.group.label, rows: arch.group.cols, col: arch.group.row },
  };
}

function drawing(ctx, project, mode) {
  const { t } = ctx;
  const { id } = project;
  const arch = orient(project.arch, mode);
  const { COLW, ROWH, box, edgePath } = geometry(mode);
  const nodes = Object.fromEntries(arch.nodes.map((n) => [n.id, n]));
  const cols = Math.max(...arch.nodes.map((n) => n.col)) + 1;
  const rows = Math.max(...arch.nodes.map((n) => n.row)) + 1;
  const width = PADX * 2 + (cols - 1) * COLW + BOXW;
  const height = PADY + (rows - 1) * ROWH + BOXH + 30;
  const key = `${id}-${mode}`;
  const marker = `arrow-${key}`;
  const mine = new Set(arch.mine || []);

  let group = '';
  if (arch.group) {
    let x, y, w, h;
    if (mode === 'wide') {
      const [c1, c2] = arch.group.cols;
      x = PADX + c1 * COLW - 10;
      y = PADY + arch.group.row * ROWH - 30;
      w = (c2 - c1) * COLW + BOXW + 20;
      h = BOXH + 44;
    } else {
      const [r1, r2] = arch.group.rows;
      x = PADX + arch.group.col * COLW - 10;
      y = PADY + r1 * ROWH - 30;
      w = BOXW + 20;
      h = (r2 - r1) * ROWH + BOXH + 44;
    }
    group = `<g class="arch-group"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6"/>
      <text x="${x + 10}" y="${y + 18}">${esc(arch.group.label)}</text></g>`;
  }

  const edges = each(arch.edges, (e) => {
    const p = edgePath(nodes[e.from], nodes[e.to]);
    return `<g class="arch-edge"><line pathLength="1" x1="${p.x1}" y1="${p.y1}" x2="${p.x2}" y2="${p.y2}" marker-end="url(#${marker})"/>
      <text x="${p.lx}" y="${p.ly}" text-anchor="${p.anchor}">${esc(t(`projects.edges.${e.label}`))}</text></g>`;
  });

  const boxes = each(arch.nodes, (n) => {
    const { x, y } = box(n);
    const own = mine.has(n.id);
    // In the tall drawing an outgoing edge leaves from the bottom, so the label goes above the box.
    const my = mode === 'wide' ? y + BOXH + 18 : y - 8;
    return `<g class="arch-node${own ? ' is-mine' : ''}">
      <rect x="${x}" y="${y}" width="${BOXW}" height="${BOXH}" rx="4"/>
      <text class="arch-name" x="${x + 12}" y="${y + 26}">${esc(n.name)}</text>
      <text class="arch-sub" x="${x + 12}" y="${y + 46}">${esc(t(`projects.items.${id}.nodes.${n.id}`))}</text>
      ${own ? `<text class="arch-mine" x="${x}" y="${my}">${esc(t('projects.myPart'))}</text>` : ''}
    </g>`;
  });

  return `<svg class="arch arch--${mode}" viewBox="0 0 ${width} ${height}" width="${width}" role="img" aria-labelledby="arch-${key}-title">
      <title id="arch-${key}-title">${esc(t(`projects.items.${id}.archSummary`))}</title>
      <defs><marker id="${marker}" class="arch-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z"/></marker></defs>
      ${group}${edges}${boxes}
    </svg>`;
}

export function archSvg(ctx, project) {
  return drawing(ctx, project, 'wide') + drawing(ctx, project, 'tall');
}
