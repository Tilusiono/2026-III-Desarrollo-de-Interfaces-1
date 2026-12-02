const { execFileSync } = require('node:child_process');
const { readdirSync, statSync } = require('node:fs');
const { join } = require('node:path');
let count = 0;
function revisar(dir) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) revisar(path);
    else if (name.endsWith('.js')) { execFileSync(process.execPath, ['--check',path]); count++; }
  }
}
revisar(join(__dirname,'..','src'));
console.log(`Sintaxis válida en ${count} archivos JS`);
