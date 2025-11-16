const counters = {
  webhook_received: 0,
  webhook_success: 0,
  webhook_failure: 0,
  notifications_sent: 0,
  notification_failures: 0,
  cbLM_success: 0,
  cbLM_failure: 0
};

export function incrementCounter(name, value = 1) {
  if (!Object.prototype.hasOwnProperty.call(counters, name)) {
    counters[name] = 0;
  }
  counters[name] += value;
}

export function getCounters() {
  return { ...counters };
}

export function resetCounters() {
  Object.keys(counters).forEach((key) => {
    counters[key] = 0;
  });
}

export default {
  incrementCounter,
  getCounters,
  resetCounters
};
