import * as winston from "winston";

const logger = winston.createLogger({
  transports: [new winston.transports.Console()],
  level: "debug",
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stacktrace: true }),
    winston.format.simple(),
  ),
});

export function createLogger(module: string): winston.Logger {
  return logger.child({ module });
}
