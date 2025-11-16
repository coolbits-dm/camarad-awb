const TARIFF_TABLE = {
  'payment_intent.succeeded': 0,
  'charge.succeeded': 0,
  council_synthesis: 2.14,
  WALL_POST: -1,
  NHA_INVOCATION: -2,
  BOARD_MEETING: -3,
  BITS_DRY_RUN: -1,
  default: 0
};

export function getTariff(eventType) {
  if (!eventType) {
    return TARIFF_TABLE.default;
  }
  return TARIFF_TABLE[eventType] ?? TARIFF_TABLE.default;
}

export function listTariffs() {
  return { ...TARIFF_TABLE };
}

export default {
  getTariff,
  listTariffs
};
