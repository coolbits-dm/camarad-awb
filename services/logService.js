function buildEntry(level, msg, context = {}) {
  const entry = {
    level,
    msg,
    eventType: context.eventType ?? null,
    requestId: context.requestId ?? null,
    metadata: context.metadata ?? null,
    timestamp: new Date().toISOString()
  };
  return entry;
}

function emit(level, entry) {
  if (level === 'error') {
    console.error(entry);
  } else if (level === 'warn') {
    console.warn(entry);
  } else {
    console.log(entry);
  }
  return entry;
}

export function info(msg, context) {
  const entry = buildEntry('info', msg, context);
  return emit('info', entry);
}

export function warn(msg, context) {
  const entry = buildEntry('warn', msg, context);
  return emit('warn', entry);
}

export function error(msg, context) {
  const entry = buildEntry('error', msg, context);
  return emit('error', entry);
}

export default {
  info,
  warn,
  error
};
