// The flow's own scripts, taken out of source/FaultTriage.flow.ts so that tests can call them.
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const source = readFileSync(new URL('../source/FaultTriage.flow.ts', import.meta.url), 'utf8');
// The scripts follow the flow definition, which ends with .build().
const flowEnd = source.indexOf('  .build();\n', source.indexOf('export default flow('));
const scripts = source.slice(source.indexOf('\n', flowEnd));
const names = [...scripts.matchAll(/^function (script_\w+)/gm)].map((m) => m[1]);

const dir = mkdtempSync(join(tmpdir(), 'fault-triage-'));
const file = join(dir, 'scripts.ts');
writeFileSync(file, `type FlowVars = any;\n${scripts}\nexport { ${names.join(', ')} };`);
export const F = await import(pathToFileURL(file));
rmSync(dir, { recursive: true });
