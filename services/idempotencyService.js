const processedEventIds = new Set();

export function has(eventId) {
  if (!eventId) {
    return false;
  }
  return processedEventIds.has(eventId);
}

export function mark(eventId) {
  if (!eventId) {
    return;
  }
  processedEventIds.add(eventId);
}

export function clear() {
  processedEventIds.clear();
}

export default {
  has,
  mark,
  clear
};
