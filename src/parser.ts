import yaml from 'js-yaml';
import type { Workflow, WorkflowFile } from './types';

export function parseWorkflow(file: WorkflowFile): Workflow | null {
  try {
    const raw = yaml.load(file.content) as Record<string, unknown>;
    if (!raw || typeof raw !== 'object' || !raw.jobs) return null;

    return {
      name: (raw.name as string) || file.name.replace(/\.(yml|yaml)$/, ''),
      fileName: file.name,
      on: normalizeOn(raw.on),
      env: (raw.env as Record<string, string>) || undefined,
      permissions: raw.permissions as Workflow['permissions'],
      concurrency: raw.concurrency,
      defaults: raw.defaults as Record<string, unknown>,
      jobs: raw.jobs as Record<string, Workflow['jobs'][string]>,
    };
  } catch {
    console.warn(`Failed to parse ${file.name}`);
    return null;
  }
}

function normalizeOn(on: unknown): Record<string, unknown> {
  if (typeof on === 'string') return { [on]: {} };
  if (Array.isArray(on)) {
    const result: Record<string, unknown> = {};
    for (const event of on) result[event as string] = {};
    return result;
  }
  if (typeof on === 'object' && on !== null) return on as Record<string, unknown>;
  return {};
}
