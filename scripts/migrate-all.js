// Sequential Prisma Migration Runner for AegisAI Unified Deployment
// Runs `prisma migrate deploy` one service at a time to avoid 512MB RAM spikes.

const { execFileSync } = require('child_process');
const path = require('path');

const SERVICES = [
  'Identity',
  'AIGateway',
  'PrivacyScanner',
  'PolicyApproval',
  'ModelProvider'
];

const npxCmd = process.platform === 'win32' ? 'npx.cmd' : 'npx';

for (const svc of SERVICES) {
  const cwd = path.resolve(__dirname, '..', svc);
  console.log(`[migrate-all] Running sequential prisma migrate deploy for ${svc}...`);
  execFileSync(npxCmd, ['prisma', 'migrate', 'deploy'], {
    cwd,
    stdio: 'inherit',
    env: process.env,
    shell: process.platform === 'win32'
  });
  console.log(`[migrate-all] Completed migrations for ${svc}.`);
}

console.log('[migrate-all] All 5 PostgreSQL service migrations completed sequentially.');
