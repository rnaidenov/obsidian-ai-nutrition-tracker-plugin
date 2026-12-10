const path = require('path');

const harnessDir = __dirname;

function harnessBuildOptions(overrides = {}) {
  return {
    entryPoints: {
      main: path.join(harnessDir, 'main.ts'),
      harness: path.join(harnessDir, 'harness.css'),
    },
    outdir: path.join(harnessDir, 'dist'),
    bundle: true,
    platform: 'browser',
    format: 'iife',
    target: 'es2018',
    alias: { obsidian: path.join(harnessDir, 'obsidian-shim.ts') },
    loader: { '.json': 'json' },
    sourcemap: 'inline',
    logLevel: 'info',
    ...overrides,
  };
}

module.exports = { harnessBuildOptions };
