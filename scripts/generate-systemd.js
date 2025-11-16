#!/usr/bin/env node
import fs from 'fs';
import path from 'path';

const args = process.argv.slice(2);

function getArg(flag, fallback) {
  const idx = args.indexOf(flag);
  if (idx !== -1 && idx + 1 < args.length) {
    return args[idx + 1];
  }
  return fallback;
}

const outputPath = getArg('--output', null);
const workingDir = getArg('--working-dir', process.cwd());
const envPath = getArg('--env-path', path.join(workingDir, '.env'));
const user = getArg('--user', 'node');
const execPath = getArg('--exec', process.execPath);
const description = getArg('--description', 'Stripe Billing – Node webhook');

const lines = [
  '[Unit]',
  `Description=${description}`,
  'After=network.target',
  '',
  '[Service]',
  'Type=simple',
  `WorkingDirectory=${workingDir}`,
  `Environment=ENV_PATH=${envPath}`,
  `ExecStart=${execPath} ${path.join(workingDir, 'server.js')}`,
  'Restart=always',
  'RestartSec=5',
  `User=${user}`,
  '',
  '[Install]',
  'WantedBy=multi-user.target',
  ''
];

const serviceUnit = lines.join('\n');

if (outputPath) {
  fs.writeFileSync(outputPath, serviceUnit);
  console.log(`Systemd unit written to ${outputPath}`);
} else {
  console.log(serviceUnit);
}
