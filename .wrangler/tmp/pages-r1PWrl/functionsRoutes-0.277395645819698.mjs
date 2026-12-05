import { onRequestGet as __api_market_ts_onRequestGet } from "/home/hatch/workspace/celo-agent-stablecoin-corridor/functions/api/market.ts"

export const routes = [
    {
      routePath: "/api/market",
      mountPath: "/api",
      method: "GET",
      middlewares: [],
      modules: [__api_market_ts_onRequestGet],
    },
  ]