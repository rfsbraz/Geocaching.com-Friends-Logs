#!/usr/bin/env node
/**
 * Live-site canary for the geocaching.com contract that inject.js relies on (#86).
 *
 * Usage:
 *   node scripts/check-site-contract.js [cache-page-url]
 *
 * Fetches a public cache page logged out plus its cachedetails-main bundle, then
 * probes /seek/geocache.logbook without a token, and asserts each contract point.
 * Exits 1 with a list of failures on drift.
 *
 * Logged-out pages do not render the logbook table, so #cache_logs_table is
 * checked through the bundle that populates it. The logbook endpoint is called
 * without tkn: a public page still assigns a long userToken, which looks like a
 * secret and must not be logged or committed. The unauthenticated response is
 * empty but already has the pageInfo.rows / data shape inject.js reads.
 */
'use strict';

const DEFAULT_URL = 'https://www.geocaching.com/geocache/GC9P5DP_in-memorium-virtual-reward-3-0';
const UA =
  'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0 Safari/537.36';

/**
 * True when a real <script> opening tag loads core, non-slim jQuery
 * (jquery.min.js or jquery-<version>.min.js). HTML comments are skipped
 * before a tag is read. src is read only from a complete src attribute on
 * that opening tag (start of the attribute string or after whitespace,
 * including a multiline single-quoted CDN tag). data-src and ng-src do not
 * count. src inside a script body, such as a document.write string, does not
 * count. jquery-ui, jquery.tmpl,
 * and .slim. builds are not enough. A bare window.jQuery assignment is not
 * enough: inject.js needs $.getJSON.
 * @param {string} html
 * @returns {boolean}
 */
function hasCoreJquery(html) {
  let pos = 0;
  const openRe = /<script\b/gi;
  while (pos < html.length) {
    const commentAt = html.indexOf('<!--', pos);
    openRe.lastIndex = pos;
    const open = openRe.exec(html);
    if (commentAt !== -1 && (!open || commentAt < open.index)) {
      const end = html.indexOf('-->', commentAt + 4);
      pos = end === -1 ? html.length : end + 3;
      continue;
    }
    if (!open) {
      break;
    }
    const attrStart = open.index + open[0].length;
    const tagEnd = html.indexOf('>', attrStart);
    if (tagEnd === -1) {
      break;
    }
    const attrs = html.slice(attrStart, tagEnd);
    const bodyStart = tagEnd + 1;
    const close = html.slice(bodyStart).match(/<\/script>/i);
    pos = close ? bodyStart + close.index + close[0].length : html.length;

    const srcMatch = /(?:^|\s)src\s*=\s*(?:"([^"]+)"|'([^']+)')/i.exec(attrs);
    if (!srcMatch) {
      continue;
    }
    const file = (srcMatch[1] || srcMatch[2]).split('?')[0].split('/').pop().toLowerCase();
    if (
      file.includes('.slim.') ||
      file.includes('jquery-ui') ||
      file.includes('jquery.tmpl') ||
      file.includes('jquery-tmpl')
    ) {
      continue;
    }
    if (/^jquery(?:-\d+(?:\.\d+)*)?\.min\.js$/.test(file)) {
      return true;
    }
  }
  return false;
}

/**
 * Check the page HTML and the cachedetails-main bundle against the contract.
 * @param {string} html - Cache page HTML
 * @param {string} bundle - cachedetails-main bundle source ('' if unavailable)
 * @returns {string[]} Failures; empty means the contract holds
 */
function checkContract(html, bundle) {
  const failures = [];
  if (!/\buserToken\s*=\s*'[^']+'/.test(html)) {
    failures.push('userToken assignment not found in page HTML');
  }
  if (!hasCoreJquery(html)) {
    failures.push('core jQuery script (jquery.min.js) not found');
  }
  const tmpl = html.match(/<script id="tmpl_CacheLogRow"[^>]*>([\s\S]*?)<\/script>/);
  if (!tmpl) {
    failures.push('#tmpl_CacheLogRow template not found');
  } else if (!/^\s*<tr class="log-row\b/.test(tmpl[1])) {
    failures.push('tmpl_CacheLogRow no longer renders a <tr class="log-row"> root');
  }
  if (!/\.template\(\s*["']tmplCacheLogRow["']\s*\)/.test(html)) {
    failures.push('tmplCacheLogRow template registration not found');
  }
  if (!bundle) {
    failures.push('cachedetails-main bundle not found');
  } else {
    if (!bundle.includes('#cache_logs_table')) {
      failures.push('site bundle no longer targets #cache_logs_table (logbook container moved)');
    }
    if (!bundle.includes('/seek/geocache.logbook')) {
      failures.push('site bundle no longer calls /seek/geocache.logbook');
    }
  }
  return failures;
}

/**
 * Check a /seek/geocache.logbook HTTP response against the shape inject.js reads.
 * @param {number} status - HTTP status
 * @param {string} bodyText - Raw response body
 * @returns {string[]} Failures; empty means the contract holds
 */
function inspectLogbook(status, bodyText) {
  if (status === 401 || status === 403) {
    return ['/seek/geocache.logbook returned HTTP ' + status + ' (auth required)'];
  }
  if (!(status >= 200 && status < 300)) {
    return ['/seek/geocache.logbook returned HTTP ' + status];
  }
  let payload;
  try {
    payload = JSON.parse(bodyText);
  } catch {
    return ['/seek/geocache.logbook did not return JSON'];
  }
  const failures = [];
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return ['/seek/geocache.logbook response is not a JSON object'];
  }
  if (payload.status !== 'success') {
    failures.push('logbook response status is not success');
  }
  if (!payload.pageInfo || typeof payload.pageInfo.rows !== 'number') {
    failures.push('logbook response missing pageInfo.rows number');
  }
  if (!Array.isArray(payload.data)) {
    failures.push('logbook response missing data array');
  }
  return failures;
}

async function main() {
  const url = process.argv[2] || DEFAULT_URL;
  const get = async (u, headers) => {
    const res = await fetch(u, {
      headers: Object.assign({ 'User-Agent': UA }, headers)
    });
    return { status: res.status, url: res.url, text: await res.text() };
  };
  const page = await get(url);
  if (!(page.status >= 200 && page.status < 300)) {
    throw new Error(url + ' -> HTTP ' + page.status);
  }
  const html = page.text;
  const m = html.match(/src="(\/bundle\/cachedetails-main\?[^"]+)"/);
  let bundle = '';
  if (m) {
    const bundleRes = await get(new URL(m[1], url).href);
    if (!(bundleRes.status >= 200 && bundleRes.status < 300)) {
      throw new Error('cachedetails-main bundle -> HTTP ' + bundleRes.status);
    }
    bundle = bundleRes.text;
  }
  const failures = checkContract(html, bundle);

  const logbookUrl = new URL(
    '/seek/geocache.logbook?idx=1&num=5&sp=false&sf=false&decrypt=false',
    url
  ).href;
  const logbook = await get(logbookUrl, {
    Accept: 'application/json, text/javascript, */*; q=0.01',
    Referer: url,
    'X-Requested-With': 'XMLHttpRequest'
  });
  failures.push.apply(failures, inspectLogbook(logbook.status, logbook.text));

  if (failures.length) {
    console.error('Site contract drift:\n- ' + failures.join('\n- '));
    process.exit(1);
  }
  console.log('Site contract OK for ' + url);
  console.log(
    'Logbook /seek/geocache.logbook HTTP ' +
      logbook.status +
      ' has pageInfo.rows and data (no token sent)'
  );
}

if (require.main === module) {
  main().catch(err => {
    console.error(err.message);
    process.exit(1);
  });
}

module.exports = { checkContract, inspectLogbook, hasCoreJquery };
