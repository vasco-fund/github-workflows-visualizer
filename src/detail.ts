import type { GraphNode } from './types';
import type { Job, Step, Workflow } from './types';

function h(tag: string, attrs: Record<string, string> = {}, ...children: (string | Node)[]): HTMLElement {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  for (const child of children) {
    if (typeof child === 'string') el.appendChild(document.createTextNode(child));
    else el.appendChild(child);
  }
  return el;
}

function badge(text: string, color: string): HTMLElement {
  return h('span', { class: `badge badge-${color}` }, text);
}

function kvSection(title: string, pairs: [string, string | HTMLElement][]): HTMLElement {
  if (pairs.length === 0) return document.createDocumentFragment() as unknown as HTMLElement;
  const section = h('div', { class: 'detail-section' });
  section.appendChild(h('h3', {}, title));
  const dl = h('dl', { class: 'detail-kv' });
  for (const [key, val] of pairs) {
    dl.appendChild(h('dt', {}, key));
    if (typeof val === 'string') {
      dl.appendChild(h('dd', {}, val));
    } else {
      const dd = h('dd');
      dd.appendChild(val);
      dl.appendChild(dd);
    }
  }
  section.appendChild(dl);
  return section;
}

function envTable(env: Record<string, string>): HTMLElement {
  const table = h('table', { class: 'env-table' });
  for (const [key, val] of Object.entries(env)) {
    const row = h('tr');
    row.appendChild(h('td', {}, key));
    row.appendChild(h('td', {}, String(val)));
    table.appendChild(row);
  }
  return table;
}

function codeBlock(text: string): HTMLElement {
  return h('div', { class: 'detail-code' }, text);
}

function renderStepCard(step: Step, index: number): HTMLElement {
  const card = h('div', { class: 'step-card' });

  const header = h('div', { class: 'step-header' });
  header.appendChild(h('span', { class: 'step-number' }, `#${index + 1}`));

  const name = step.name || step.uses || (step.run ? 'Run script' : 'Step');
  header.appendChild(h('span', { class: 'step-name' }, name));

  if (step.uses) {
    const usesLabel = step.uses.split('@')[0].split('/').slice(-1)[0];
    header.appendChild(h('span', { class: 'step-uses' }, usesLabel));
  }

  card.appendChild(header);

  // Expandable details
  const details = h('div', { class: 'step-details' });

  if (step.id) {
    details.appendChild(kvSection('Identifier', [['id', step.id]]));
  }

  if (step.uses) {
    details.appendChild(kvSection('Action', [['uses', step.uses]]));
  }

  if (step.if) {
    const section = h('div', { class: 'detail-section' });
    section.appendChild(h('h3', {}, 'Condition'));
    section.appendChild(codeBlock(step.if));
    details.appendChild(section);
  }

  if (step.run) {
    const section = h('div', { class: 'detail-section' });
    section.appendChild(h('h3', {}, step.shell ? `Script (${step.shell})` : 'Script'));
    section.appendChild(codeBlock(step.run));
    details.appendChild(section);
  }

  if (step.with && Object.keys(step.with).length > 0) {
    const section = h('div', { class: 'detail-section' });
    section.appendChild(h('h3', {}, 'Inputs (with)'));
    section.appendChild(envTable(step.with as Record<string, string>));
    details.appendChild(section);
  }

  if (step.env && Object.keys(step.env).length > 0) {
    const section = h('div', { class: 'detail-section' });
    section.appendChild(h('h3', {}, 'Environment'));
    section.appendChild(envTable(step.env));
    details.appendChild(section);
  }

  const extraPairs: [string, string][] = [];
  if (step['working-directory']) extraPairs.push(['working-directory', step['working-directory']]);
  if (step['timeout-minutes']) extraPairs.push(['timeout', `${step['timeout-minutes']}min`]);
  if (step['continue-on-error']) extraPairs.push(['continue-on-error', String(step['continue-on-error'])]);

  if (extraPairs.length > 0) {
    details.appendChild(kvSection('Options', extraPairs));
  }

  card.appendChild(details);

  card.addEventListener('click', (e) => {
    e.stopPropagation();
    card.classList.toggle('expanded');
  });

  return card;
}

function getNeeds(job: Job): string[] {
  if (!job.needs) return [];
  return Array.isArray(job.needs) ? job.needs : [job.needs];
}

export function renderDetail(node: GraphNode, workflow: Workflow, container: HTMLElement, expandStepIndex?: number) {
  container.innerHTML = '';

  const job = node.job;

  // Header
  const header = h('div', { class: 'detail-header' });
  header.appendChild(h('h2', {}, node.label));
  header.appendChild(h('div', { class: 'detail-id' }, node.id));
  container.appendChild(header);

  // Badges
  const badgeSection = h('div', { class: 'detail-section' });
  const badges: HTMLElement[] = [];

  const runsOn = job['runs-on'];
  if (runsOn) {
    const label = typeof runsOn === 'string' ? runsOn : Array.isArray(runsOn) ? runsOn.join(', ') : JSON.stringify(runsOn);
    badges.push(badge(label, 'blue'));
  }
  if (job.uses) badges.push(badge('reusable', 'purple'));
  if (job.if) badges.push(badge('conditional', 'orange'));
  if (job['continue-on-error']) badges.push(badge('continue-on-error', 'red'));
  if (job.strategy?.matrix) badges.push(badge('matrix', 'green'));

  if (badges.length > 0) {
    for (const b of badges) badgeSection.appendChild(b);
    container.appendChild(badgeSection);
  }

  // Condition
  if (job.if) {
    const section = h('div', { class: 'detail-section' });
    section.appendChild(h('h3', {}, 'Condition'));
    section.appendChild(codeBlock(job.if));
    container.appendChild(section);
  }

  // Dependencies
  const needs = getNeeds(job);
  if (needs.length > 0) {
    container.appendChild(kvSection('Dependencies', [['needs', needs.join(', ')]]));
  }

  // Environment
  if (job.environment) {
    const env = typeof job.environment === 'string' ? job.environment : job.environment.name;
    const pairs: [string, string][] = [['name', env]];
    if (typeof job.environment === 'object' && job.environment.url) {
      pairs.push(['url', job.environment.url]);
    }
    container.appendChild(kvSection('Environment', pairs));
  }

  // Strategy
  if (job.strategy) {
    const section = h('div', { class: 'detail-section' });
    section.appendChild(h('h3', {}, 'Strategy'));
    section.appendChild(codeBlock(JSON.stringify(job.strategy, null, 2)));
    container.appendChild(section);
  }

  // Job env
  if (job.env && Object.keys(job.env).length > 0) {
    const section = h('div', { class: 'detail-section' });
    section.appendChild(h('h3', {}, 'Job Environment'));
    section.appendChild(envTable(job.env));
    container.appendChild(section);
  }

  // Permissions
  if (job.permissions) {
    const section = h('div', { class: 'detail-section' });
    section.appendChild(h('h3', {}, 'Permissions'));
    if (typeof job.permissions === 'string') {
      section.appendChild(codeBlock(job.permissions));
    } else {
      section.appendChild(envTable(job.permissions));
    }
    container.appendChild(section);
  }

  // Container / Services
  if (job.container) {
    const section = h('div', { class: 'detail-section' });
    section.appendChild(h('h3', {}, 'Container'));
    section.appendChild(codeBlock(typeof job.container === 'string' ? job.container : JSON.stringify(job.container, null, 2)));
    container.appendChild(section);
  }

  if (job.services && Object.keys(job.services).length > 0) {
    const section = h('div', { class: 'detail-section' });
    section.appendChild(h('h3', {}, 'Services'));
    section.appendChild(codeBlock(JSON.stringify(job.services, null, 2)));
    container.appendChild(section);
  }

  // Outputs
  if (job.outputs && Object.keys(job.outputs).length > 0) {
    const section = h('div', { class: 'detail-section' });
    section.appendChild(h('h3', {}, 'Outputs'));
    section.appendChild(envTable(job.outputs));
    container.appendChild(section);
  }

  // Concurrency
  if (job.concurrency) {
    const section = h('div', { class: 'detail-section' });
    section.appendChild(h('h3', {}, 'Concurrency'));
    section.appendChild(codeBlock(typeof job.concurrency === 'string' ? job.concurrency : JSON.stringify(job.concurrency, null, 2)));
    container.appendChild(section);
  }

  // Timeout
  if (job['timeout-minutes']) {
    container.appendChild(kvSection('Options', [['timeout', `${job['timeout-minutes']} minutes`]]));
  }

  // Reusable workflow
  if (job.uses) {
    const section = h('div', { class: 'detail-section' });
    section.appendChild(h('h3', {}, 'Reusable Workflow'));
    section.appendChild(codeBlock(job.uses));
    if (job.with && Object.keys(job.with).length > 0) {
      section.appendChild(h('h3', { style: 'margin-top: 12px' }, 'Inputs'));
      section.appendChild(envTable(job.with as Record<string, string>));
    }
    if (job.secrets) {
      section.appendChild(h('h3', { style: 'margin-top: 12px' }, 'Secrets'));
      if (typeof job.secrets === 'string') {
        section.appendChild(codeBlock(job.secrets));
      } else {
        section.appendChild(envTable(job.secrets as Record<string, string>));
      }
    }
    container.appendChild(section);
  }

  // Steps
  if (job.steps && job.steps.length > 0) {
    const section = h('div', { class: 'detail-section' });
    section.appendChild(h('h3', {}, `Steps (${job.steps.length})`));
    for (let i = 0; i < job.steps.length; i++) {
      const card = renderStepCard(job.steps[i], i);
      if (i === expandStepIndex) card.classList.add('expanded');
      card.setAttribute('data-step-index', String(i));
      section.appendChild(card);
    }
    container.appendChild(section);

    // Scroll to the expanded step if one was clicked from the graph
    if (expandStepIndex !== undefined) {
      requestAnimationFrame(() => {
        const target = container.querySelector(`[data-step-index="${expandStepIndex}"]`);
        target?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      });
    }
  }

  // Workflow-level info
  if (workflow.env && Object.keys(workflow.env).length > 0) {
    const section = h('div', { class: 'detail-section' });
    section.appendChild(h('h3', {}, 'Workflow Environment'));
    section.appendChild(envTable(workflow.env));
    container.appendChild(section);
  }
}
