import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

process.env.STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY || 'sk_test_local';
process.env.STRIPE_WEBHOOK_SECRET = process.env.STRIPE_WEBHOOK_SECRET || 'whsec_local';

const rootDir = process.cwd();
const testsDir = path.join(rootDir, 'tests');

function collectTests(dir) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...collectTests(fullPath));
    } else if (entry.isFile() && entry.name.endsWith('.test.js')) {
      files.push(fullPath);
    }
  }
  return files;
}

async function run() {
  if (!fs.existsSync(testsDir)) {
    console.error('Tests directory not found:', testsDir);
    process.exit(1);
  }

  const files = collectTests(testsDir);
  if (files.length === 0) {
    console.warn('No test files found under', testsDir);
    return;
  }

  for (const file of files) {
    const relative = path.relative(rootDir, file);
    console.log('Running', relative);
    await import(pathToFileURL(file));
  }
}

run().catch((err) => {
  console.error('Test run failed:', err);
  process.exit(1);
});
