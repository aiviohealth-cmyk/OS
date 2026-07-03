import { holdingsRoutes } from "./routes/holdings.js";

export async function holdingsModule(instance) {
  await holdingsRoutes(instance);
}

export { holdingsModule as registerHoldingsModule };

export { holdingsService } from "./services/holdings.js";
