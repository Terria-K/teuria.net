export type TeuriaEnv = {
  commission?: KVNamespace;
  TeuriaDB?: D1Database;
  TURNSTILE_KEY?: string;
  SPICA?: string;
  COMMISSIONS_TOKEN?: string;
};

export async function getCfEnv(): Promise<TeuriaEnv | undefined> {
  try {
    const mod = (await import("cloudflare:workers")) as { env?: TeuriaEnv };
    return mod.env;
  } catch {
    return undefined;
  }
}
