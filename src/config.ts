import z from "zod";

const configSchema = z.strictObject({
  db_user: z.string(),
  db_password: z.string(),
  db_host: z.string(),
  oidc_server: z.url(),
  oidc_client_id: z.string(),
  oidc_client_secret: z.string(),
  oidc_auth_secret: z.string(),
  base_url: z.url(),
  smtp_user: z.string(),
  smtp_pass: z.string(),
});

type Config = z.infer<typeof configSchema>;

let _config: Config;

export function get(key: keyof Config): string {
  const fullKey = `LW_${key.toUpperCase()}`;
  if (process.env[fullKey]) {
    return process.env[fullKey];
  } else if (_config?.[key]) {
    return _config[key];
  }
  throw new Error(`${key}/${fullKey} not configured`);
}

export function setConfig(newConfig: Config) {
  _config = configSchema.parse(newConfig);
}
