import { setupWorker } from "msw/browser";
import { planningHandlers } from "./handlers/planning";

export const worker = setupWorker(...planningHandlers);
