// Bundles the locally built React packages into a single ES module that
// public/react-instance.html can import. Each iframe that imports it gets its
// own copy of React, which the fixture needs because React deduplicates DEV
// warnings per prop name.
import {build} from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const fixtureDir = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..'
);
const releaseChannel = process.env.RELEASE_CHANNEL || 'experimental';
const buildDir = path.resolve(fixtureDir, '../../build/oss-' + releaseChannel);
const packages = ['react', 'react-dom', 'scheduler'];
const requiredFiles = [
  'react/cjs/react.development.js',
  'react-dom/cjs/react-dom.development.js',
  'react-dom/cjs/react-dom-client.development.js',
  'react-dom/cjs/react-dom-server.browser.development.js',
  'react-dom/cjs/react-dom-server-legacy.browser.development.js',
  'scheduler/cjs/scheduler.development.js',
];

for (const file of requiredFiles) {
  if (!fs.existsSync(path.join(buildDir, file))) {
    console.error(
      `Missing ${path.join(buildDir, file)}. Build React first, from the repository root:\n\n` +
        '  yarn build react/index,react-dom/index,react-dom/client,react-dom-server.browser,react-dom-server-legacy.browser,scheduler ' +
        `--type=NODE_DEV --release-channel=${releaseChannel}\n`
    );
    process.exit(1);
  }
}

await build({
  stdin: {
    contents: `
      import * as React from 'react';
      import * as ReactDOM from 'react-dom';
      import * as ReactDOMClient from 'react-dom/client';
      import * as ReactDOMServer from 'react-dom/server.browser';
      export {React, ReactDOM, ReactDOMClient, ReactDOMServer};
    `,
    resolveDir: fixtureDir,
    loader: 'js',
  },
  // The fixture's own node_modules has React 15 for the table UI, so point
  // every React import, including those inside the build, at the local build.
  alias: Object.fromEntries(
    packages.map(name => [name, path.join(buildDir, name)])
  ),
  bundle: true,
  format: 'esm',
  platform: 'browser',
  target: 'es2020',
  define: {'process.env.NODE_ENV': '"development"'},
  outfile: path.join(fixtureDir, 'public/react-next.js'),
  logLevel: 'info',
});
