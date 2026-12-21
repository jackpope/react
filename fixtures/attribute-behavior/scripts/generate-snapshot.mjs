// Regenerates AttributeTableSnapshot.md in a headless browser.
//
//   yarn snapshot [--url http://localhost:3000/] [--stable none|latest|<version>]
//
// Without --url, starts the dev server on port 3000 (or $PORT) and stops it
// afterwards. Attributes that resolve URLs record the page's origin, so the
// committed snapshot is generated at http://localhost:3000/. The snapshot only
// records the local build, so stable React is skipped unless --stable is passed.
import {spawn} from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';

const fixtureDir = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..'
);
const snapshotPath = path.join(fixtureDir, 'AttributeTableSnapshot.md');

function getArg(name, defaultValue) {
  const index = process.argv.indexOf('--' + name);
  return index === -1 ? defaultValue : process.argv[index + 1];
}

function isPortFree(port) {
  return new Promise(resolve => {
    const server = net.createServer();
    server.once('error', () => resolve(false));
    server.listen(port, () => server.close(() => resolve(true)));
  });
}

async function waitForServer(url, timeoutMs) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(url);
      if (response.ok) {
        return;
      }
    } catch {}
    await new Promise(resolve => setTimeout(resolve, 1000));
  }
  throw new Error(`Timed out waiting for ${url}`);
}

async function startDevServer() {
  const port = Number(process.env.PORT || 3000);
  if (!(await isPortFree(port))) {
    throw new Error(
      `Port ${port} is in use. Stop the server on it, or pass --url to use a running dev server.`
    );
  }
  const server = spawn(
    path.join(fixtureDir, 'node_modules/.bin/react-scripts'),
    ['start'],
    {
      cwd: fixtureDir,
      env: {...process.env, BROWSER: 'none', PORT: String(port)},
      stdio: ['ignore', 'ignore', 'inherit'],
      detached: true,
    }
  );
  const url = `http://localhost:${port}/`;
  await waitForServer(url, 5 * 60 * 1000);
  return {url, stop: () => process.kill(-server.pid)};
}

const stable = getArg('stable', 'none');
const devServer = getArg('url') ? null : await startDevServer();
const url = getArg('url') || devServer.url;
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  await page.addInitScript(value => {
    window.attributeBehaviorStable = value;
  }, stable);
  await page.goto(url);

  let lastTitle = '';
  const progress = setInterval(async () => {
    const title = await page.title().catch(() => lastTitle);
    if (title !== lastTitle) {
      lastTitle = title;
      console.log(title);
    }
  }, 5000);
  try {
    await page.waitForFunction(
      () => document.title === 'Ready' || document.title === 'Error',
      null,
      {timeout: 60 * 60 * 1000, polling: 1000}
    );
  } finally {
    clearInterval(progress);
  }
  if ((await page.title()) === 'Error') {
    throw new Error(await page.textContent('body'));
  }

  const snapshot = await page.evaluate(() =>
    window.getAttributeTableSnapshot()
  );
  // The Save button's download starts with a byte order mark; match it.
  fs.writeFileSync(snapshotPath, '\uFEFF' + snapshot);
  console.log(`Wrote ${path.relative(process.cwd(), snapshotPath)}`);
} finally {
  await browser.close();
  if (devServer) {
    devServer.stop();
  }
}
