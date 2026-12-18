const { checkFfmpegResult } = require('../../scripts/generate-demo-gif');

describe('generate-demo-gif FFmpeg result handling', () => {
  test('ENOENT tells the user to install FFmpeg and put it on PATH', () => {
    const err = Object.assign(new Error('spawn ffmpeg ENOENT'), { code: 'ENOENT' });
    expect(() => checkFfmpegResult({ error: err, status: null, stderr: '' }, 'palettegen')).toThrow(
      /FFmpeg was not found.*Install FFmpeg.*PATH/i
    );
  });

  test('other spawn errors keep the error message', () => {
    const err = Object.assign(new Error('EACCES'), { code: 'EACCES' });
    expect(() => checkFfmpegResult({ error: err, status: null, stderr: '' }, 'paletteuse')).toThrow(
      /paletteuse failed: EACCES/
    );
  });

  test('non-zero exit keeps FFmpeg stderr', () => {
    expect(() =>
      checkFfmpegResult({ error: undefined, status: 1, stderr: 'Invalid data found' }, 'palettegen')
    ).toThrow(/palettegen failed:\nInvalid data found/);
  });

  test('success is a no-op', () => {
    expect(() =>
      checkFfmpegResult({ error: undefined, status: 0, stderr: '' }, 'palettegen')
    ).not.toThrow();
  });
});
