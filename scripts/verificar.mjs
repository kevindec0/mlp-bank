// Ejecuta scripts/verificar_cifras.py con el Python del entorno .venv
// (Windows: .venv\Scripts\python.exe · Linux/Mac: .venv/bin/python).
// Uso: npm run verificar
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join } from 'node:path';

const candidatos = [join('.venv', 'Scripts', 'python.exe'), join('.venv', 'bin', 'python')];
const python = candidatos.find(existsSync);
if (!python) {
  console.error('No se encontró el entorno .venv. Créalo como indica el README (sección del notebook).');
  process.exit(1);
}
const r = spawnSync(python, [join('scripts', 'verificar_cifras.py')], {
  stdio: 'inherit',
  env: { ...process.env, PYTHONIOENCODING: 'utf-8' },
});
process.exit(r.status ?? 1);
