import dagre from '@dagrejs/dagre';
import type { Workflow, GraphNode, GraphEdge, Job } from './types';

const NODE_WIDTH = 340;
const HEADER_HEIGHT = 50;
const STEP_ROW_HEIGHT = 24;
const NODE_PADDING_BOTTOM = 12;

export interface LayoutResult {
  nodes: GraphNode[];
  edges: GraphEdge[];
  width: number;
  height: number;
}

function getJobNeeds(job: Job): string[] {
  if (!job.needs) return [];
  return Array.isArray(job.needs) ? job.needs : [job.needs];
}

function getRunnerLabel(job: Job): string {
  if (job.uses) return 'reusable workflow';
  const runsOn = job['runs-on'];
  if (!runsOn) return '';
  if (typeof runsOn === 'string') return runsOn;
  if (Array.isArray(runsOn)) return runsOn.join(', ');
  return JSON.stringify(runsOn);
}

function computeNodeHeight(job: Job): number {
  const stepCount = job.steps ? job.steps.length : 0;
  if (stepCount === 0) return HEADER_HEIGHT + NODE_PADDING_BOTTOM;
  return HEADER_HEIGHT + stepCount * STEP_ROW_HEIGHT + NODE_PADDING_BOTTOM;
}

export function layoutWorkflow(workflow: Workflow): LayoutResult {
  const g = new dagre.graphlib.Graph();
  g.setGraph({ rankdir: 'TB', ranksep: 60, nodesep: 40, marginx: 40, marginy: 40 });
  g.setDefaultEdgeLabel(() => ({}));

  const edges: GraphEdge[] = [];

  for (const [jobId, job] of Object.entries(workflow.jobs)) {
    const height = computeNodeHeight(job);
    g.setNode(jobId, { width: NODE_WIDTH, height });

    for (const dep of getJobNeeds(job)) {
      if (workflow.jobs[dep]) {
        g.setEdge(dep, jobId);
        edges.push({ from: dep, to: jobId });
      }
    }
  }

  dagre.layout(g);

  const nodes: GraphNode[] = [];
  for (const [jobId, job] of Object.entries(workflow.jobs)) {
    const nodeData = g.node(jobId);
    const runner = getRunnerLabel(job);
    const stepCount = job.steps ? job.steps.length : 0;
    const meta = [
      runner,
      stepCount > 0 ? `${stepCount} step${stepCount > 1 ? 's' : ''}` : '',
      job.if ? 'conditional' : '',
    ].filter(Boolean).join(' | ');

    nodes.push({
      id: jobId,
      label: job.name || jobId,
      meta,
      job,
      x: nodeData.x,
      y: nodeData.y,
      width: NODE_WIDTH,
      height: computeNodeHeight(job),
    });
  }

  const graphMeta = g.graph();
  return {
    nodes,
    edges,
    width: (graphMeta.width || 800) + 80,
    height: (graphMeta.height || 600) + 80,
  };
}

export { HEADER_HEIGHT, STEP_ROW_HEIGHT };
