import { createRequire } from 'module';
import path from 'path';
import { fileURLToPath } from 'url';
import esbuild from 'esbuild';

const require = createRequire(import.meta.url);
const { harnessBuildOptions } = require('./esbuild-options.js');

const harnessDir = path.dirname(fileURLToPath(import.meta.url));
const serve = process.argv.includes('--serve');

if (!serve) {
  await esbuild.build(harnessBuildOptions());
} else {
  const ctx = await esbuild.context(harnessBuildOptions());
  try {
    const { port } = await ctx.serve({
      servedir: harnessDir,
      port: Number(process.env.HARNESS_PORT) || 5174,
      host: '127.0.0.1',
    });
    console.log(`Harness ready: http://127.0.0.1:${port}/?surface=food-log&state=full-day&theme=light`);
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    console.error(`Harness could not start: ${reason}`);
    console.error('Set HARNESS_PORT to use another port.');
    await ctx.dispose();
    process.exit(1);
  }
}
