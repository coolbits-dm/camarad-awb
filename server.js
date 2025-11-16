#!/usr/bin/env node
// Camarad Billing v1.0 – minimal, bulletproof, systemd-native
import './config/loadEnv.js';
import { createApp } from './router/index.js';

const app = createApp();
const PORT = process.env.PORT || 3001;

app.listen(PORT, () => {
  console.log(`Camarad Billing service started on :${PORT}`);
  if (typeof app.locals.notifyServiceOnline === 'function') {
    app.locals.notifyServiceOnline();
  }
});
