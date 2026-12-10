import { resolveConfig } from 'vite';
import { resolve } from 'node:path';

const config = await resolveConfig({ configFile: resolve('vite.config.js'), mode: 'production' }, 'build');
console.log('oxc.exclude:', JSON.stringify(config.oxc?.exclude));
console.log('oxc.include:', String(config.oxc?.include));
console.log('oxc.jsx:', JSON.stringify(config.oxc?.jsx));
console.log('plugins:', config.plugins.map((p) => p.name).join(', '));
