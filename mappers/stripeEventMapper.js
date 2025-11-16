export function mapStripeEvent(event) {
  if (!event) {
    return null;
  }

  return {
    id: event.id,
    type: event.type,
    ts: event.created,
    object: event.data?.object
  };
}

export default mapStripeEvent;
