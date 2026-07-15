// Postman-style pre/post request script runner.
// Scripts run in a sandboxed new Function() scope with a `pm` and `console` API.

export interface ScriptResult {
  logs: Array<{ level: "log" | "error" | "warn"; message: string }>;
  tests: Array<{ name: string; passed: boolean; error?: string }>;
  /** env vars to set after the script runs */
  envChanges: Record<string, string>;
  /** headers to add/overwrite on the request */
  headerChanges: Record<string, string>;
  /** header keys to remove from the request */
  headerRemovals: string[];
  /** script-level error (syntax or uncaught throw) */
  error?: string;
}

export function runScript(
  script: string,
  ctx: {
    url: string;
    method: string;
    headers: Record<string, string>;
    body: string | null;
    envVars: Record<string, string>;
    response?: {
      status: number;
      statusText: string;
      body: string;
      headers: Record<string, string>;
    };
  }
): ScriptResult {
  const result: ScriptResult = {
    logs: [],
    tests: [],
    envChanges: {},
    headerChanges: {},
    headerRemovals: [],
  };

  // Mutable copy of headers so scripts can mutate via pm.request
  const headersCopy = { ...ctx.headers };

  const pm = {
    request: {
      url: ctx.url,
      method: ctx.method,
      headers: headersCopy,
      body: ctx.body,
      setHeader(key: string, value: string) {
        result.headerChanges[key] = value;
        headersCopy[key] = value;
      },
      removeHeader(key: string) {
        result.headerRemovals.push(key);
        delete headersCopy[key];
      },
    },
    response: ctx.response
      ? {
          status: ctx.response.status,
          statusText: ctx.response.statusText,
          body: ctx.response.body,
          headers: ctx.response.headers,
          json(): unknown {
            try {
              return JSON.parse(ctx.response!.body);
            } catch {
              return null;
            }
          },
          text(): string {
            return ctx.response!.body;
          },
          code: ctx.response.status,
        }
      : undefined,
    environment: {
      get: (key: string): string | undefined => ctx.envVars[key],
      set: (key: string, value: string) => {
        result.envChanges[key] = value;
      },
    },
    test: (name: string, fn: () => void) => {
      try {
        fn();
        result.tests.push({ name, passed: true });
      } catch (e: unknown) {
        const msg = e instanceof Error ? e.message : String(e);
        result.tests.push({ name, passed: false, error: msg });
      }
    },
    expect: (actual: unknown) => {
      const chain = {
        to: {
          equal: (expected: unknown) => {
            if (actual !== expected)
              throw new Error(
                `Expected ${JSON.stringify(actual)} to equal ${JSON.stringify(expected)}`
              );
            return chain;
          },
          eql: (expected: unknown) => {
            if (JSON.stringify(actual) !== JSON.stringify(expected))
              throw new Error(
                `Expected ${JSON.stringify(actual)} to deep-equal ${JSON.stringify(expected)}`
              );
            return chain;
          },
          include: (sub: string) => {
            if (!String(actual).includes(sub))
              throw new Error(`Expected "${actual}" to include "${sub}"`);
            return chain;
          },
          be: {
            ok: () => {
              if (!actual) throw new Error(`Expected ${JSON.stringify(actual)} to be truthy`);
              return chain;
            },
            below: (n: number) => {
              if ((actual as number) >= n)
                throw new Error(`Expected ${actual} to be below ${n}`);
              return chain;
            },
            above: (n: number) => {
              if ((actual as number) <= n)
                throw new Error(`Expected ${actual} to be above ${n}`);
              return chain;
            },
            a: (type: string) => {
              // eslint-disable-next-line valid-typeof
              if (typeof actual !== type)
                throw new Error(`Expected ${JSON.stringify(actual)} to be a ${type}`);
              return chain;
            },
          },
          have: {
            status: (code: number) => {
              const res = (pm.response as { status: number } | undefined);
              if (!res || res.status !== code)
                throw new Error(
                  `Expected status ${code} but got ${res?.status ?? "no response"}`
                );
              return chain;
            },
          },
        },
        not: {
          to: {
            equal: (expected: unknown) => {
              if (actual === expected)
                throw new Error(
                  `Expected ${JSON.stringify(actual)} NOT to equal ${JSON.stringify(expected)}`
                );
              return chain;
            },
            be: {
              ok: () => {
                if (actual) throw new Error(`Expected ${JSON.stringify(actual)} to be falsy`);
                return chain;
              },
            },
          },
        },
      };
      return chain;
    },
  };

  const console_ = {
    log: (...args: unknown[]) => {
      result.logs.push({
        level: "log",
        message: args
          .map((a) => (a !== null && typeof a === "object" ? JSON.stringify(a, null, 2) : String(a)))
          .join(" "),
      });
    },
    error: (...args: unknown[]) => {
      result.logs.push({
        level: "error",
        message: args
          .map((a) => (a !== null && typeof a === "object" ? JSON.stringify(a) : String(a)))
          .join(" "),
      });
    },
    warn: (...args: unknown[]) => {
      result.logs.push({
        level: "warn",
        message: args
          .map((a) => (a !== null && typeof a === "object" ? JSON.stringify(a) : String(a)))
          .join(" "),
      });
    },
  };

  try {
    // eslint-disable-next-line no-new-func
    const fn = new Function("pm", "console", script);
    fn(pm, console_);
  } catch (e: unknown) {
    result.error = e instanceof Error ? e.message : String(e);
  }

  return result;
}
