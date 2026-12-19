const fs = require('fs');
const path = require('path');

const workflow = fs.readFileSync(
  path.join(__dirname, '..', '..', '.github', 'workflows', 'site-contract.yml'),
  'utf8'
);

describe('site contract canary workflow (#86)', () => {
  test('runs weekly and on demand', () => {
    expect(workflow).toMatch(
      /^on:\n {2}schedule:\n {4}- cron: '7 3 \* \* 1'\n {2}workflow_dispatch:\n/m
    );
  });

  test('runs the canary script without npm or secrets', () => {
    expect(workflow).toMatch(/node scripts\/check-site-contract\.js/);
    expect(workflow).not.toMatch(/secrets\./);
    expect(workflow).not.toMatch(/npm ci/);
  });

  test('does not log in or send a userToken', () => {
    expect(workflow).not.toMatch(/secrets\./);
    expect(workflow).not.toMatch(/tkn=/);
    expect(workflow.toLowerCase()).not.toMatch(/usertoken\s*[:=]/);
    expect(workflow).toMatch(/persist-credentials: false/);
  });
});
