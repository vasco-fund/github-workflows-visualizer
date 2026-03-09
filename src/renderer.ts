import type { LayoutResult } from './graph';
import { HEADER_HEIGHT, STEP_ROW_HEIGHT } from './graph';
import type { GraphNode, Step } from './types';

function svgEl<K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number> = {}): SVGElementTagNameMap[K] {
  const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
  return el;
}

function createEdgePath(layout: LayoutResult, svg: SVGSVGElement) {
  const nodeMap = new Map(layout.nodes.map(n => [n.id, n]));

  for (const edge of layout.edges) {
    const from = nodeMap.get(edge.from)!;
    const to = nodeMap.get(edge.to)!;

    const x1 = from.x;
    const y1 = from.y + from.height / 2;
    const x2 = to.x;
    const y2 = to.y - to.height / 2;

    const midY = (y1 + y2) / 2;
    const d = `M ${x1} ${y1} C ${x1} ${midY}, ${x2} ${midY}, ${x2} ${y2}`;

    const path = svgEl('path', { d, class: 'edge' });
    svg.appendChild(path);
  }
}

function getStepLabel(step: Step): string {
  if (step.name) return step.name;
  if (step.uses) return step.uses.split('@')[0].split('/').pop() || step.uses;
  if (step.run) {
    const firstLine = step.run.trim().split('\n')[0];
    return firstLine.length > 40 ? firstLine.slice(0, 39) + '\u2026' : firstLine;
  }
  return 'Step';
}

function getStepType(step: Step): 'action' | 'script' | 'other' {
  if (step.uses) return 'action';
  if (step.run) return 'script';
  return 'other';
}

const TYPE_COLORS: Record<string, string> = {
  action: '#bc8cff',  // purple
  script: '#3fb950',  // green
  other: '#8b949e',   // muted
};

function createStepRow(step: Step, index: number, y: number, nodeWidth: number, g: SVGGElement, onStepClick: (stepIndex: number) => void) {
  const row = svgEl('g', {
    class: 'step-row',
    transform: `translate(0, ${y})`,
    'data-step-index': index,
  });

  // Hover background
  const hoverBg = svgEl('rect', {
    x: 4, y: 0,
    width: nodeWidth - 8,
    height: STEP_ROW_HEIGHT,
    rx: 4,
    class: 'step-row-bg',
  });
  row.appendChild(hoverBg);

  // Type indicator dot
  const stepType = getStepType(step);
  const dot = svgEl('circle', {
    cx: 20, cy: STEP_ROW_HEIGHT / 2,
    r: 3,
    fill: TYPE_COLORS[stepType],
  });
  row.appendChild(dot);

  // Step number
  const num = svgEl('text', {
    x: 32, y: STEP_ROW_HEIGHT / 2 + 4,
    class: 'step-num',
  });
  num.textContent = `${index + 1}`;
  row.appendChild(num);

  // Step name
  const label = svgEl('text', {
    x: 48, y: STEP_ROW_HEIGHT / 2 + 4,
    class: 'step-label',
  });
  label.textContent = truncate(getStepLabel(step), 34);
  row.appendChild(label);

  // Condition indicator
  if (step.if) {
    const condIcon = svgEl('text', {
      x: nodeWidth - 16, y: STEP_ROW_HEIGHT / 2 + 4,
      class: 'step-cond-icon',
      'text-anchor': 'end',
    });
    condIcon.textContent = '?';
    row.appendChild(condIcon);
  }

  row.style.cursor = 'pointer';
  row.addEventListener('click', (e) => {
    e.stopPropagation();
    onStepClick(index);
  });

  g.appendChild(row);
}

function createJobNode(node: GraphNode, svg: SVGSVGElement, onClick: (node: GraphNode, stepIndex?: number) => void) {
  const g = svgEl('g', {
    class: 'job-node',
    transform: `translate(${node.x - node.width / 2}, ${node.y - node.height / 2})`,
    'data-job-id': node.id,
  });

  // Main rect
  const rect = svgEl('rect', {
    width: node.width,
    height: node.height,
    rx: 8,
    class: 'job-bg',
  });
  g.appendChild(rect);

  // Conditional indicator bar
  if (node.job.if) {
    const indicator = svgEl('rect', {
      x: 0, y: 0, width: 4, height: node.height, rx: 2,
      fill: '#d29922',
    });
    g.appendChild(indicator);
  }

  // Job header
  const label = svgEl('text', {
    x: 16, y: 22, class: 'job-label',
  });
  label.textContent = truncate(node.label, 36);
  g.appendChild(label);

  const meta = svgEl('text', {
    x: 16, y: 38, class: 'job-meta',
  });
  meta.textContent = truncate(node.meta, 48);
  g.appendChild(meta);

  // Separator line between header and steps
  if (node.job.steps && node.job.steps.length > 0) {
    const sep = svgEl('line', {
      x1: 8, y1: HEADER_HEIGHT - 2,
      x2: node.width - 8, y2: HEADER_HEIGHT - 2,
      class: 'step-separator',
    });
    g.appendChild(sep);

    // Steps
    for (let i = 0; i < node.job.steps.length; i++) {
      createStepRow(
        node.job.steps[i],
        i,
        HEADER_HEIGHT + i * STEP_ROW_HEIGHT,
        node.width,
        g as unknown as SVGGElement,
        (stepIndex) => onClick(node, stepIndex),
      );
    }
  }

  g.addEventListener('click', () => onClick(node));
  svg.appendChild(g);
}

function truncate(text: string, max: number): string {
  return text.length > max ? text.slice(0, max - 1) + '\u2026' : text;
}

export function renderGraph(
  layout: LayoutResult,
  svg: SVGSVGElement,
  onNodeClick: (node: GraphNode, stepIndex?: number) => void,
) {
  svg.innerHTML = '';
  svg.setAttribute('width', String(layout.width));
  svg.setAttribute('height', String(layout.height));
  svg.setAttribute('viewBox', `0 0 ${layout.width} ${layout.height}`);

  // Arrow marker
  const defs = svgEl('defs');
  const marker = svgEl('marker', {
    id: 'arrowhead', viewBox: '0 0 10 10',
    refX: 10, refY: 5,
    markerWidth: 8, markerHeight: 8,
    orient: 'auto-start-reverse',
  });
  const arrowPath = svgEl('path', { d: 'M 0 0 L 10 5 L 0 10 z', fill: '#30363d' });
  marker.appendChild(arrowPath);
  defs.appendChild(marker);
  svg.appendChild(defs);

  createEdgePath(layout, svg);

  for (const node of layout.nodes) {
    createJobNode(node, svg, onNodeClick);
  }
}

export function selectNode(svg: SVGSVGElement, jobId: string) {
  svg.querySelectorAll('.job-node').forEach(el => el.classList.remove('selected'));
  const node = svg.querySelector(`[data-job-id="${jobId}"]`);
  node?.classList.add('selected');
}
