#!/usr/bin/env node
/**
 * Build a before/after README demo GIF from the extension's real inject UI
 * on the local mock logbook fixture (fictional names only).
 */
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const repo = path.resolve(__dirname, '..');
const extensionVersion = JSON.parse(
  fs.readFileSync(path.join(repo, 'package.json'), 'utf8')
).version;
const outDir = path.join(repo, 'store-listing', 'assets');
const tmpDir = path.join(repo, 'store-listing', 'assets', '.demo-gif-tmp');
const gifPath = path.join(outDir, 'demo-before-after.gif');

/**
 * Turn a spawnSync('ffmpeg', ...) result into a clear Error.
 * Missing FFmpeg (ENOENT) gets an install/PATH hint; other failures keep stderr.
 * @param {import('node:child_process').SpawnSyncReturns<string>} result
 * @param {string} step - short label for the FFmpeg step that failed
 */
function checkFfmpegResult(result, step) {
  if (result.error) {
    if (result.error.code === 'ENOENT') {
      throw new Error(
        `${step} failed: FFmpeg was not found. Install FFmpeg and make sure the ffmpeg binary is available on PATH.`
      );
    }
    throw new Error(`${step} failed: ${result.error.message}`);
  }
  if (result.status !== 0) {
    throw new Error(`${step} failed:\n${result.stderr || '(no stderr)'}`);
  }
}

const fictional = {
  cache: 'The woodland lookout',
  friend1: 'TrailMates',
  friend2: 'Northbound',
  logs: [
    'A lovely stop on the woodland trail. We took the longer route back. Thanks for the cache!',
    'Found it on our morning walk. A peaceful spot to pause and enjoy the view.'
  ],
  siteLog: 'A good day out. Thank you for placing this cache.'
};

function read(rel) {
  return fs.readFileSync(path.join(repo, rel), 'utf8');
}

function labelsFor() {
  const m = JSON.parse(read('_locales/en/messages.json'));
  const map = {
    friendsLog: 'cacheFriendsLog',
    friendsLogs: 'cacheFriendsLogs',
    myLog: 'cacheMyLog',
    myLogs: 'cacheMyLogs',
    logbook: 'cacheLogbook',
    errorLead: 'cacheErrorLead',
    errorDetail: 'cacheErrorDetail',
    errorReport: 'cacheErrorReport',
    errorDismiss: 'cacheErrorDismiss'
  };
  return Object.fromEntries(
    Object.entries(map).map(([k, v]) => [k, m[v].message.replace(/\$COUNT\$/g, '{count}')])
  );
}

function logRow(name, text) {
  return `
          <tr class="log-row">
            <td>
              <div class="log-row-body">
                <div class="LogDisplayLeft"><a class="h5">${name}</a></div>
                <div class="LogDisplayRight">
                  <div class="LogText">${text}</div>
                </div>
              </div>
            </td>
          </tr>`;
}

function pageBody() {
  // Same logbook rows in both frames. inject.js adds a sibling friends table and
  // leaves the original rows in place; do not strip friends from the after frame.
  const rows = [
    logRow(fictional.friend1, fictional.logs[0]),
    logRow('Wanderer', fictional.siteLog),
    logRow(fictional.friend2, fictional.logs[1])
  ].join('');

  // Anchor on the logbook table id so we do not match the "<tbody>/" comment in the jQuery stub.
  return read('tests/e2e/fixtures/mock-logbook-layout.html')
    .replace('<h2>Test Cache</h2>', `<h2>${fictional.cache}</h2>`)
    .replace(
      /(<table id="cache_logs_table"[^>]*>)\s*<tbody>[\s\S]*?<\/tbody>/,
      `$1
        <tbody>${rows}
        </tbody>`
    );
}

function friendsPayload() {
  return {
    status: 'success',
    pageInfo: { rows: 2 },
    data: [
      {
        LogID: 1000,
        UserName: fictional.friend1,
        AccountID: 100,
        LogType: 'Found it',
        LogText: fictional.logs[0],
        Visited: '10/26/2026',
        Images: [],
        LogGuid: '00000000-0000-0000-0000-000000000000'
      },
      {
        LogID: 1001,
        UserName: fictional.friend2,
        AccountID: 101,
        LogType: 'Found it',
        LogText: fictional.logs[1],
        Visited: '10/18/2026',
        Images: [],
        LogGuid: '00000000-0000-0000-0000-000000000001'
      }
    ]
  };
}

async function captureFrame(browser, { withFriends, outPath }) {
  const page = await browser.newPage({
    // Fits the after frame (friends pinned above the original logbook) without a tall empty band.
    viewport: { width: 980, height: 660 },
    deviceScaleFactor: 1
  });

  await page.route('**/geocache/GC*', route =>
    route.fulfill({
      contentType: 'text/html; charset=utf-8',
      body: pageBody()
    })
  );
  await page.route('**/seek/geocache.logbook*', route =>
    route.fulfill({
      contentType: 'application/json',
      body: JSON.stringify(friendsPayload())
    })
  );

  await page.goto('https://www.geocaching.com/geocache/GC12345');
  await page.addStyleTag({ path: path.join(repo, 'style.css') });
  await page.addStyleTag({
    content: `
      body { padding: 16px 0 24px; color: #333; background: #f4f6f5; }
      #ctl00_ContentBody_CacheName { width: 950px; margin: 0 auto 12px; }
      h2 { font-family: Arial, sans-serif; font-size: 22px; margin: 0 0 4px; }
      #ctl00_ContentBody_CacheName:after {
        content: 'Demonstration cache page · fictional logs';
        display: block; font-size: 13px; color: #666; margin-top: 4px;
      }
      #cache_logs_container { margin: 0 auto; }
      a { color: #2466a0; }
      .LogText { line-height: 1.5; }
      .LogDisplayRight { max-width: calc(100% - 156px); }
      .demo-banner {
        width: 950px; margin: 0 auto 14px; padding: 10px 14px;
        border-radius: 8px; font: 600 15px 'Segoe UI', Arial, sans-serif;
        letter-spacing: 0.01em;
      }
      .demo-banner.before { background: #e8eceb; color: #526F6C; }
      .demo-banner.after { background: #087F75; color: #fff; }
    `
  });

  await page.evaluate(
    label => {
      const banner = document.createElement('div');
      banner.className = `demo-banner ${label === 'before' ? 'before' : 'after'}`;
      banner.textContent =
        label === 'before'
          ? 'Without the extension — friends’ finds mixed into the logbook'
          : 'With Friends Logs — friends’ finds pinned above the logbook';
      document.body.insertBefore(banner, document.body.firstChild);
    },
    withFriends ? 'after' : 'before'
  );

  if (withFriends) {
    await page.evaluate(
      ({ labels, extensionVersion }) => {
        const s = document.createElement('script');
        s.id = 'inject';
        s.setAttribute('showFriendsLogs', 'true');
        s.setAttribute('showMyLogs', 'false');
        s.setAttribute('limit', '5');
        s.setAttribute('data-labels', JSON.stringify(labels));
        s.setAttribute('data-version', extensionVersion);
        document.body.append(s);
      },
      { labels: labelsFor(), extensionVersion }
    );
    await page.addScriptTag({ path: path.join(repo, 'inject.js') });
    await page.locator('.gcfl-friends-header').waitFor({ timeout: 10000 });
    await page.locator('.gcfl-logbook-header').waitFor({ timeout: 5000 });
  }

  await page.screenshot({ path: outPath });
  await page.close();
}

function buildGif(beforePng, afterPng, destGif) {
  const palette = path.join(tmpDir, 'palette.png');
  const list = path.join(tmpDir, 'frames.txt');
  // Hold each frame ~2s so the before/after change is readable in the README.
  fs.writeFileSync(
    list,
    `file '${beforePng}'\nduration 2.2\nfile '${afterPng}'\nduration 2.2\nfile '${afterPng}'\n`
  );

  let result = spawnSync(
    'ffmpeg',
    [
      '-y',
      '-f',
      'concat',
      '-safe',
      '0',
      '-i',
      list,
      '-vf',
      'fps=10,scale=980:-1:flags=lanczos,palettegen=stats_mode=diff',
      palette
    ],
    { encoding: 'utf8' }
  );
  checkFfmpegResult(result, 'palettegen');

  result = spawnSync(
    'ffmpeg',
    [
      '-y',
      '-f',
      'concat',
      '-safe',
      '0',
      '-i',
      list,
      '-i',
      palette,
      '-lavfi',
      'fps=10,scale=980:-1:flags=lanczos[x];[x][1:v]paletteuse=dither=bayer:bayer_scale=5',
      '-loop',
      '0',
      destGif
    ],
    { encoding: 'utf8' }
  );
  checkFfmpegResult(result, 'paletteuse');
}

async function main() {
  const { chromium } = require('playwright');
  fs.mkdirSync(tmpDir, { recursive: true });
  const beforePng = path.join(tmpDir, 'before.png');
  const afterPng = path.join(tmpDir, 'after.png');

  const browser = await chromium.launch({ headless: true });
  try {
    await captureFrame(browser, { withFriends: false, outPath: beforePng });
    await captureFrame(browser, { withFriends: true, outPath: afterPng });
  } finally {
    await browser.close();
  }

  // Keep stills for PR previews, then remove the concat workspace.
  const stillBefore = path.join(outDir, 'demo-before.png');
  const stillAfter = path.join(outDir, 'demo-after.png');
  fs.copyFileSync(beforePng, stillBefore);
  fs.copyFileSync(afterPng, stillAfter);
  buildGif(beforePng, afterPng, gifPath);
  fs.rmSync(tmpDir, { recursive: true, force: true });

  const size = fs.statSync(gifPath).size;
  console.log(`Wrote ${path.relative(repo, gifPath)} (${Math.round(size / 1024)} KiB)`);
  console.log(
    `Also wrote stills ${path.relative(repo, stillBefore)} and ${path.relative(repo, stillAfter)}`
  );
}

if (require.main === module) {
  main().catch(err => {
    console.error(err);
    process.exitCode = 1;
  });
}

module.exports = { checkFfmpegResult, buildGif };
