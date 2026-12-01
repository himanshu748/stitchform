import type { FormModel } from './form-model';
import { transferInvariant } from './mapping/transfer-invariant';

const run = document.querySelector<HTMLButtonElement>('#run-transfer-check')!;
const repair = document.querySelector<HTMLButtonElement>('#repair-transfer-check')!;
const results = document.querySelector('#transfer-check-result')!;
let fixtures: Promise<[FormModel, FormModel]> | undefined;

async function load(id: string): Promise<FormModel> {
  const response = await fetch(`./samples/${id}.template.json`);
  if (!response.ok) throw new Error('Sample could not be loaded.');
  return response.json();
}

async function check(seeded: boolean) {
  run.disabled = true;
  repair.disabled = true;
  if (seeded) results.replaceChildren();
  try {
    fixtures ??= Promise.all([load('sample-moonfield-scholarship'), load('sample-lantern-hill-admission')]);
    const [source, destination] = await fixtures;
    const result = transferInvariant(source, destination, seeded);
    const report = document.createElement('article');
    const title = document.createElement('h3');
    title.textContent = `${result.passes ? 'PASS' : 'FAIL'} · ${seeded ? 'Seeded form' : 'Repaired form'}`;
    const detail = document.createElement('p');
    detail.textContent = `Field ID: full-name · Destination label: ${result.label} · Transfer: ${result.state} · Copied value: ${result.copied || 'none'}`;
    report.append(title, detail);
    results.append(report);
    repair.disabled = !seeded;
  } catch {
    fixtures = undefined;
    results.textContent = 'The sample check could not run. Try the seeded regression again.';
  } finally {
    run.disabled = false;
  }
}

run.addEventListener('click', () => void check(true));
repair.addEventListener('click', () => void check(false));
