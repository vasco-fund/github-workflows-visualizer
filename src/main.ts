import { parseWorkflow } from './parser';
import { layoutWorkflow } from './graph';
import { renderGraph, selectNode } from './renderer';
import { renderDetail } from './detail';
import type { Workflow, WorkflowFile } from './types';

const openBtn = document.getElementById('open-folder') as HTMLButtonElement;
const tabsNav = document.getElementById('workflow-tabs') as HTMLElement;
const graphSvg = document.getElementById('graph') as unknown as SVGSVGElement;
const graphPlaceholder = document.getElementById('graph-placeholder') as HTMLElement;
const detailContent = document.getElementById('detail-content') as HTMLElement;
const detailPlaceholder = document.getElementById('detail-placeholder') as HTMLElement;

let workflows: Workflow[] = [];
let activeWorkflow: Workflow | null = null;

openBtn.addEventListener('click', async () => {
  try {
    const dirHandle = await (window as unknown as { showDirectoryPicker(): Promise<FileSystemDirectoryHandle> }).showDirectoryPicker();
    const files = await readYamlFiles(dirHandle);
    if (files.length === 0) {
      alert('No .yml or .yaml files found in the selected directory.');
      return;
    }
    workflows = files.map(parseWorkflow).filter((w): w is Workflow => w !== null);
    if (workflows.length === 0) {
      alert('No valid GitHub Actions workflow files found.');
      return;
    }
    renderTabs();
    activateWorkflow(workflows[0]);
  } catch (e) {
    if ((e as Error).name !== 'AbortError') {
      console.error(e);
    }
  }
});

async function readYamlFiles(dirHandle: FileSystemDirectoryHandle): Promise<WorkflowFile[]> {
  const files: WorkflowFile[] = [];
  for await (const entry of (dirHandle as unknown as AsyncIterable<FileSystemFileHandle>)) {
    const fileHandle = entry as unknown as FileSystemFileHandle;
    if (fileHandle.kind === 'file' && /\.(ya?ml)$/i.test(fileHandle.name)) {
      const file = await fileHandle.getFile();
      const content = await file.text();
      files.push({ name: fileHandle.name, content });
    }
  }

  // If no files found at top level, try iterating with entries()
  if (files.length === 0) {
    for await (const [name, handle] of dirHandle.entries()) {
      if (handle.kind === 'file' && /\.(ya?ml)$/i.test(name)) {
        const file = await (handle as FileSystemFileHandle).getFile();
        const content = await file.text();
        files.push({ name, content });
      }
    }
  }

  return files.sort((a, b) => a.name.localeCompare(b.name));
}

function renderTabs() {
  tabsNav.innerHTML = '';
  for (const wf of workflows) {
    const btn = document.createElement('button');
    btn.textContent = wf.name;
    btn.title = wf.fileName;
    btn.addEventListener('click', () => activateWorkflow(wf));
    tabsNav.appendChild(btn);
  }
}

function activateWorkflow(wf: Workflow) {
  activeWorkflow = wf;

  // Update tabs
  const buttons = tabsNav.querySelectorAll('button');
  buttons.forEach((btn, i) => btn.classList.toggle('active', workflows[i] === wf));

  // Reset detail
  detailContent.classList.remove('visible');
  detailContent.innerHTML = '';
  detailPlaceholder.style.display = 'flex';

  // Layout and render
  const layout = layoutWorkflow(wf);
  graphPlaceholder.style.display = 'none';
  graphSvg.classList.add('visible');

  renderGraph(layout, graphSvg, (node, stepIndex) => {
    selectNode(graphSvg, node.id);
    detailPlaceholder.style.display = 'none';
    detailContent.classList.add('visible');
    renderDetail(node, wf, detailContent, stepIndex);
  });
}
