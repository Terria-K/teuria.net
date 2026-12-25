import { bindings, defineConfig } from "@cloudflare/config/public";

export default defineConfig({
  worker: {
    name: "teuria",
    compatibilityDate: "2024-09-23",
    compatibilityFlags: ["nodejs_compat_v2"],
    env: {
      commission: bindings.kv({
        id: "91534900d7104344859dc4cfd65c0998"
      }),
      TeuriaDB: bindings.d1({
        id: "471f02c5-25ac-4904-931e-d0865ccf84a8",
        name: "teuria-db"
      }),
      TURNSTILE_KEY: bindings.secret(),
      SPICA: bindings.secret(),
      COMMISSIONS_TOKEN: bindings.secret()
    }
  }
});
