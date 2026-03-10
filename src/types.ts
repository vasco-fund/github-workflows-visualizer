export interface WorkflowFile {
  name: string;
  content: string;
}

export interface Workflow {
  name: string;
  fileName: string;
  on: Record<string, unknown>;
  env?: Record<string, string>;
  permissions?: Record<string, string> | string;
  concurrency?: unknown;
  defaults?: Record<string, unknown>;
  jobs: Record<string, Job>;
}

export interface Job {
  name?: string;
  'runs-on'?: string | string[];
  needs?: string | string[];
  if?: string;
  env?: Record<string, string>;
  environment?: string | { name: string; url?: string };
  concurrency?: unknown;
  permissions?: Record<string, string> | string;
  strategy?: {
    matrix?: Record<string, unknown>;
    'fail-fast'?: boolean;
    'max-parallel'?: number;
  };
  'continue-on-error'?: boolean | string;
  'timeout-minutes'?: number;
  container?: unknown;
  services?: Record<string, unknown>;
  outputs?: Record<string, string>;
  defaults?: Record<string, unknown>;
  steps: Step[];
  uses?: string;
  with?: Record<string, unknown>;
  secrets?: Record<string, unknown> | string;
}

export interface Step {
  id?: string;
  name?: string;
  uses?: string;
  run?: string;
  shell?: string;
  with?: Record<string, unknown>;
  env?: Record<string, string>;
  if?: string;
  'continue-on-error'?: boolean | string;
  'timeout-minutes'?: number;
  'working-directory'?: string;
}

export interface GraphNode {
  id: string;
  label: string;
  meta: string;
  job: Job;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface GraphEdge {
  from: string;
  to: string;
}
