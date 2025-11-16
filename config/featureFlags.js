function parseBoolean(value) {
  if (typeof value === 'string') {
    return ['1', 'true', 'yes', 'on'].includes(value.toLowerCase());
  }
  return Boolean(value);
}

export const DEV_MODE = parseBoolean(process.env.DEV_MODE || 'false');
export const CBLM_ENABLED = Boolean(process.env.CBLM_BASE_URL);

export default {
  DEV_MODE,
  CBLM_ENABLED
};
