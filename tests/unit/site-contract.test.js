const fs = require('fs');
const path = require('path');
const {
  checkContract,
  inspectLogbook,
  hasCoreJquery
} = require('../../scripts/check-site-contract');

// Trimmed, token-free logged-out cache page (see the comment at the top of the fixture).
const html = fs.readFileSync(
  path.join(__dirname, '..', 'fixtures', 'logbook-logged-out.html'),
  'utf8'
);
// The two strings inject.js depends on in the site's cachedetails-main bundle.
const bundle = 'n=$("#cache_logs_table");fetch("/seek/geocache.logbook?"+f)';
const logbook = {
  status: 'success',
  data: [],
  pageInfo: { idx: 1, size: 5, totalRows: 0, totalPages: 1, rows: 0 }
};

/**
 * Swap the fixture's core jQuery tags for the given script srcs.
 * Also drops the window.jQuery fallback so only those srcs are tested.
 */
function htmlWithJquerySrcs(srcs) {
  const without = html
    .replace(
      /\s*<script src="https:\/\/code\.jquery\.com\/jquery-3\.5\.1\.min\.js"><\/script>\r?\n/,
      '\n'
    )
    .replace(
      /\s*<script>window\.jQuery \|\| document\.write\('<script src="\/app\/dist\/jquery\.min\.js"><\\\/script>'\)<\/script>\r?\n/,
      '\n'
    )
    .replace(/window\.jQuery/g, 'window.noJquery');
  const tags = srcs.map(src => '    <script src="' + src + '"></script>').join('\n');
  return without.replace('</head>', tags + '\n</head>');
}

/**
 * Inject a raw HTML snippet in place of the fixture's jQuery tags.
 * Use this to test live multiline tags, comments, and document.write fallbacks
 * without rewriting the captured fixture.
 */
function htmlWithJquerySnippet(snippet) {
  return htmlWithJquerySrcs([]).replace('</head>', snippet + '\n</head>');
}

const LIVE_MULTILINE_CDN =
  '<script\n' +
  "    src='https://code.jquery.com/jquery-3.5.1.min.js'\n" +
  "    integrity='sha256-test'\n" +
  "    crossorigin='anonymous'></script>";

const LIVE_DOCUMENT_WRITE_FALLBACK =
  '<script>window.jQuery || document.write(\'<script src="/app/dist/jquery.min.js"><\\/script>\')</script>';

describe('geocaching.com site contract (#86)', () => {
  test('saved fixture satisfies the contract', () => {
    expect(checkContract(html, bundle)).toEqual([]);
  });

  test('fixture carries no real userToken', () => {
    const tokens = [...html.matchAll(/userToken\s*=\s*'([^']*)'/g)].map(m => m[1]);
    expect(tokens).toEqual(['REDACTED']);
  });

  test('fails when the logbook container is no longer targeted', () => {
    const drifted = bundle.replace('#cache_logs_table', '#logbook-root');
    expect(checkContract(html, drifted)).toEqual([expect.stringContaining('#cache_logs_table')]);
  });

  test('fails when the row template or its registration disappears', () => {
    const noTmpl = html.replace('id="tmpl_CacheLogRow"', 'id="tmpl_Other"');
    expect(checkContract(noTmpl, bundle)).toContainEqual(
      expect.stringContaining('template not found')
    );
    const noReg = html.replace('.template("tmplCacheLogRow")', '');
    expect(checkContract(noReg, bundle)).toContainEqual(expect.stringContaining('registration'));
  });

  test('fails when the row template stops rendering <tr class="log-row">', () => {
    const div = html.replace('<tr class="log-row', '<div class="log-row');
    expect(checkContract(div, bundle)).toContainEqual(
      expect.stringContaining('<tr class="log-row">')
    );
  });

  test('fails without userToken or logbook endpoint', () => {
    expect(checkContract(html.replace(/userToken = 'REDACTED'/, ''), bundle)).toContainEqual(
      expect.stringContaining('userToken')
    );
    expect(
      checkContract(html, bundle.replace('/seek/geocache.logbook', '/api/logs'))
    ).toContainEqual(expect.stringContaining('/seek/geocache.logbook'));
  });

  test('fails when page jQuery is missing', () => {
    const noJquery = html
      .replace(/jquery[^"'\s>]*/gi, 'other')
      .replace(/window\.jQuery/g, 'window.noJquery');
    expect(checkContract(noJquery, bundle)).toContainEqual(expect.stringContaining('jQuery'));
  });

  test('fails when the logbook response shape drifts', () => {
    expect(inspectLogbook(200, JSON.stringify({ status: 'success' }))).toEqual(
      expect.arrayContaining([
        expect.stringContaining('pageInfo.rows'),
        expect.stringContaining('data')
      ])
    );
    expect(inspectLogbook(200, JSON.stringify({ data: {}, pageInfo: { rows: '2' } }))).toEqual(
      expect.arrayContaining([
        expect.stringContaining('pageInfo.rows'),
        expect.stringContaining('data')
      ])
    );
  });

  test('fails clearly when the logbook endpoint requires auth or is down', () => {
    expect(inspectLogbook(401, '')).toEqual([expect.stringContaining('HTTP 401')]);
    expect(inspectLogbook(403, '')).toEqual([expect.stringContaining('HTTP 403')]);
    expect(inspectLogbook(500, 'oops')).toEqual([expect.stringContaining('HTTP 500')]);
    expect(inspectLogbook(200, '<html>not json</html>')).toEqual([expect.stringContaining('JSON')]);
  });

  test('accepts an empty but well-shaped logbook response', () => {
    expect(inspectLogbook(200, JSON.stringify(logbook))).toEqual([]);
  });

  test('fails when the logbook status is not success', () => {
    const shaped = {
      status: 'error',
      data: [],
      pageInfo: { idx: 1, size: 5, totalRows: 0, totalPages: 1, rows: 0 }
    };
    expect(inspectLogbook(200, JSON.stringify(shaped))).toContainEqual(
      expect.stringContaining('status')
    );
    const missing = {
      data: [],
      pageInfo: { idx: 1, size: 5, totalRows: 0, totalPages: 1, rows: 0 }
    };
    expect(inspectLogbook(200, JSON.stringify(missing))).toContainEqual(
      expect.stringContaining('status')
    );
  });

  test('fails when only slim, tmpl, or jquery-ui is present', () => {
    expect(
      checkContract(
        htmlWithJquerySrcs(['https://code.jquery.com/jquery-3.5.1.slim.min.js']),
        bundle
      )
    ).toContainEqual(expect.stringContaining('jQuery'));
    expect(
      checkContract(htmlWithJquerySrcs(['https://code.jquery.com/jquery.tmpl.min.js']), bundle)
    ).toContainEqual(expect.stringContaining('jQuery'));
    expect(
      checkContract(
        htmlWithJquerySrcs(['https://code.jquery.com/ui/1.12.1/jquery-ui.min.js']),
        bundle
      )
    ).toContainEqual(expect.stringContaining('jQuery'));
  });

  test('does not treat bare window.jQuery as enough', () => {
    const onlyWindow = htmlWithJquerySrcs([]).replace(
      '</head>',
      '    <script>window.jQuery = function () {};</script>\n</head>'
    );
    expect(checkContract(onlyWindow, bundle)).toContainEqual(expect.stringContaining('jQuery'));
  });

  test('accepts the live core jQuery script tags', () => {
    expect(
      checkContract(
        htmlWithJquerySrcs([
          'https://code.jquery.com/jquery-3.5.1.min.js',
          'https://code.jquery.com/ui/1.12.1/jquery-ui.min.js',
          '/app/dist/jquery.min.js'
        ]),
        bundle
      )
    ).toEqual([]);
  });

  test('fails when the CDN tag is slim even if document.write has jquery.min.js', () => {
    const slimCdn =
      '<script\n' +
      "    src='https://code.jquery.com/jquery-3.5.1.slim.min.js'\n" +
      "    integrity='sha256-test'\n" +
      "    crossorigin='anonymous'></script>";
    expect(
      checkContract(htmlWithJquerySnippet(slimCdn + '\n' + LIVE_DOCUMENT_WRITE_FALLBACK), bundle)
    ).toContainEqual(expect.stringContaining('jQuery'));
  });

  test('fails when the core jQuery tag is commented out and there is no fallback', () => {
    const commented = '<!--\n' + LIVE_MULTILINE_CDN + '\n-->';
    expect(checkContract(htmlWithJquerySnippet(commented), bundle)).toContainEqual(
      expect.stringContaining('jQuery')
    );
  });

  test('accepts the live multiline CDN script tag alone', () => {
    expect(checkContract(htmlWithJquerySnippet(LIVE_MULTILINE_CDN), bundle)).toEqual([]);
  });

  test('accepts /app/dist/jquery.min.js as a real script tag', () => {
    expect(
      checkContract(
        htmlWithJquerySnippet('<script src="/app/dist/jquery.min.js"></script>'),
        bundle
      )
    ).toEqual([]);
  });

  test('does not treat data-src of core jQuery as a real src', () => {
    const tag = '<script data-src="/app/dist/jquery.min.js"></script>';
    expect(hasCoreJquery(tag)).toBe(false);
    expect(checkContract(htmlWithJquerySnippet(tag), bundle)).toContainEqual(
      expect.stringContaining('jQuery')
    );
  });

  test('does not treat ng-src of core jQuery as a real src', () => {
    const tag = '<script ng-src="/app/dist/jquery.min.js"></script>';
    expect(hasCoreJquery(tag)).toBe(false);
    expect(checkContract(htmlWithJquerySnippet(tag), bundle)).toContainEqual(
      expect.stringContaining('jQuery')
    );
  });

  test('does not count a tag whose real src is slim even if data-src is core', () => {
    const tag =
      '<script data-src="/app/dist/jquery.min.js" src="jquery-3.5.1.slim.min.js"></script>';
    expect(hasCoreJquery(tag)).toBe(false);
    expect(checkContract(htmlWithJquerySnippet(tag), bundle)).toContainEqual(
      expect.stringContaining('jQuery')
    );
  });
});
