import fs from 'node:fs';
import path from 'node:path';

const plansPath = path.join(process.cwd(), 'config', 'plans.json');
const planFile = fs.readFileSync(plansPath, 'utf8');
const PLAN_MAP = JSON.parse(planFile);

export function getPlanById(planId) {
  if (!planId) {
    return null;
  }
  return PLAN_MAP[planId] || null;
}

export function listPlans() {
  return Object.values(PLAN_MAP);
}

export function getPlanByPriceId(priceId) {
  if (!priceId) {
    return null;
  }
  return listPlans().find((plan) => plan.stripe_price_id === priceId) || null;
}
