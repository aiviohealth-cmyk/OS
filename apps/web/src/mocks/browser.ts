import { setupWorker } from "msw/browser";
import { planningHandlers } from "./handlers/planning";
import { staffQualificationsHandlers } from "./handlers/staff-qualifications";

export const worker = setupWorker(...planningHandlers, ...staffQualificationsHandlers);
