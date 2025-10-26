type LogLevel = "debug" | "info" | "warn" | "error";

interface LoggerOptions {
  namespace?: string;
  level?: LogLevel;
}

const LEVEL_PRIORITY: Record<LogLevel, number> = {
  debug: 10,
  info: 20,
  warn: 30,
  error: 40,
};

const DEFAULT_LEVEL: LogLevel = import.meta?.env?.MODE === "production" ? "info" : "debug";

export function createLogger({ namespace = "app", level = DEFAULT_LEVEL }: LoggerOptions = {}) {
  const currentPriority = LEVEL_PRIORITY[level];

  function shouldLog(messageLevel: LogLevel) {
    return LEVEL_PRIORITY[messageLevel] >= currentPriority;
  }

  function formatPrefix(messageLevel: LogLevel) {
    const timestamp = new Date().toISOString();
    return `[${timestamp}] [${namespace}] [${messageLevel.toUpperCase()}]`;
  }

  return {
    debug: (...args: unknown[]) => {
      if (shouldLog("debug")) {
        console.debug(formatPrefix("debug"), ...args);
      }
    },
    info: (...args: unknown[]) => {
      if (shouldLog("info")) {
        console.info(formatPrefix("info"), ...args);
      }
    },
    warn: (...args: unknown[]) => {
      if (shouldLog("warn")) {
        console.warn(formatPrefix("warn"), ...args);
      }
    },
    error: (...args: unknown[]) => {
      if (shouldLog("error")) {
        console.error(formatPrefix("error"), ...args);
      }
    },
  };
}
