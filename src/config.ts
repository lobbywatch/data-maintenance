import z from "zod";
import { createLogger } from "./log.ts";

const log = createLogger("config");

const configSchema = z.strictObject({
  db_user: z.string(),
  db_password: z.string(),
  db_host: z.string(),
  oidc_server: z.url(),
  oidc_client_id: z.string(),
  oidc_client_secret: z.string(),
  oidc_auth_secret: z.string().min(32),
  base_url: z.url(),
  smtp_user: z.string(),
  smtp_password: z.string(),
  mailer: z.enum(["smtp", "console"]).optional().default("console"),
  feedback_recipient: z
    .enum(["person", "currentUser"])
    .optional()
    .default("currentUser"),
  persistence: z.enum(["db", "memory"]).optional().default("memory"),
});
type ConfigIn = z.input<typeof configSchema>;
export type Config = z.output<typeof configSchema>;

let _config: Config;

export function parseConfig() {
  const entries = Object.keys(configSchema.def.shape).map((key) => {
    const fullKey = `LW_${key.toUpperCase()}`;
    return [key, process.env[fullKey]];
  });
  _config = configSchema.parse(Object.fromEntries(entries));
  log.debug("config parsed", { config: obfuscatePasswords(_config) });
}

export function setConfig(newConfig: ConfigIn) {
  _config = configSchema.parse(newConfig);
}

export function config(): Readonly<Config> {
  if (!config) {
    throw new Error("config not parsed");
  }
  return _config;
}

function obfuscatePasswords(config: Config) {
  return Object.fromEntries(
    Object.entries(config).map(([key, value]) =>
      key.toLowerCase().includes("pass") ||
      key.toLowerCase().includes("key") ||
      key.toLowerCase().includes("secret")
        ? [key, "***"]
        : [key, value],
    ),
  );
}
