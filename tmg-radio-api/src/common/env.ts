const REQUIRED_ALWAYS = ['DATABASE_URL', 'JWT_SECRET', 'JWT_REFRESH_SECRET'];
const REQUIRED_PROD = ['AZURACAST_URL', 'AZURACAST_API_KEY', 'STREAM_PASSWORD_ENCRYPTION_KEY', 'CORS_ORIGIN'];
const WEAK = ['changeme', 'secret', 'password', '123456', 'dev-secret', 'sua-senha', 'troque'];

export function validateEnv(config: Record<string, unknown>): Record<string, unknown> {
  const missing = REQUIRED_ALWAYS.filter((k) => !config[k]);
  if (config.NODE_ENV === 'production') {
    missing.push(...REQUIRED_PROD.filter((k) => !config[k]));
  }
  if (missing.length) {
    throw new Error(`Variáveis de ambiente obrigatórias ausentes: ${missing.join(', ')}`);
  }
  for (const key of ['JWT_SECRET', 'JWT_REFRESH_SECRET']) {
    const value = String(config[key] || '');
    if (value.length < 32 || WEAK.some((w) => value.toLowerCase().includes(w))) {
      throw new Error(`${key} deve ter pelo menos 32 caracteres e não pode ser um valor de exemplo. Gere com: openssl rand -hex 32`);
    }
  }
  if (config.JWT_SECRET === config.JWT_REFRESH_SECRET) {
    throw new Error('JWT_SECRET e JWT_REFRESH_SECRET devem ser diferentes.');
  }
  return config;
}
