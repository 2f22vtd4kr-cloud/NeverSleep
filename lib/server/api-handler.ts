import { loadServerConfig, type ConfigResult, type LogLevel } from "./config.ts";
import type { EventRepositoryFactory } from "./event-repository.ts";
import { errorResponse, resolveRequestId } from "./http.ts";
import { createLogger, type Logger, type LogSink } from "./logger.ts";

/** Injection points for tests and future runtimes. Production uses the defaults. */
export interface ApiHandlerDeps {
  env?: Readonly<Record<string, string | undefined>>;
  now?: () => Date;
  createRepository?: EventRepositoryFactory;
  logSink?: LogSink;
}

export interface ApiContext {
  requestId: string;
  log: Logger;
  config: ConfigResult;
  now: () => Date;
}

/**
 * Shared request scaffolding: resolves the request ID, loads configuration per
 * request, builds a request-scoped logger, and converts any unexpected throw
 * into a generic 500 without leaking its message to the client.
 */
export async function runApiHandler(
  request: Request,
  route: string,
  deps: ApiHandlerDeps,
  handler: (context: ApiContext) => Promise<Response>,
): Promise<Response> {
  const requestId = resolveRequestId(request);
  const now = deps.now ?? (() => new Date());
  let log = createLogger({ requestId, sink: deps.logSink, now });
  try {
    const config = loadServerConfig(deps.env);
    const level: LogLevel = config.ok ? config.config.logLevel : "info";
    log = createLogger({ requestId, level, sink: deps.logSink, now });
    if (!config.ok) log.error("config.invalid", { route, issues: config.issues });
    return await handler({ requestId, log, config, now });
  } catch (error) {
    log.error("api.unhandled_error", { route, error });
    return errorResponse("internal_error", requestId, 500);
  }
}
