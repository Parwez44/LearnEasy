import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const frontendDir = dirname(fileURLToPath(import.meta.url));
const distDir = resolve(frontendDir, 'dist');

await rm(distDir, { recursive: true, force: true });
await mkdir(distDir, { recursive: true });
await cp(resolve(frontendDir, 'public'), distDir, { recursive: true });
await cp(resolve(frontendDir, 'src', 'styles'), resolve(distDir, 'styles'), { recursive: true });
await cp(resolve(frontendDir, 'src', 'App.js'), resolve(distDir, 'react-app.js'));
await writeFile(resolve(distDir, 'index.html'), await readFile(resolve(frontendDir, 'index.html')));
console.log('LearnEasy React frontend built in frontend/dist.');
