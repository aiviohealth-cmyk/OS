import Fastify, { type FastifyRequest, type FastifyReply } from "fastify";
import { db, sql } from "@orai/db";
import cors from "@fastify/cors";
import { httpRequestDurationMs, httpRequestsTotal, register } from "./metrics/registry.js";
import helmet from "@fastify/helmet";
import jwt from "@fastify/jwt";
import multipart from "@fastify/multipart";
import rateLimit from "@fastify/rate-limit";
import swagger from "@fastify/swagger";
import swaggerUi from "@fastify/swagger-ui";
import * as fs from "node:fs/promises";
import * as nodePath from "node:path";
import { registerAuthModule } from "./modules/auth/index.js";
import { registerStammdatenModule } from "./modules/stammdaten/index.js";
import { registerAdminModule } from "./modules/admin/index.js";
import { LOCAL_UPLOADS_DIR } from "./modules/documentation/services/storage.js";
import { registerEventsRoutes } from "./modules/events/index.js";
import { registerBillingModule } from "./modules/billing/index.js";
import { registerDashboardRoutes } from "./modules/dashboards/index.js";
import { registerDocumentationRoutes } from "./modules/documentation/index.js";
import { registerVoiceRoutes } from "./modules/voice/index.js";
import { registerToursModule } from "./modules/tours/index.js";
import { registerEmailModule } from "./modules/email/index.js";
import { registerKvModule } from "./modules/kv/index.js";
import { registerDienstplanungModule } from "./modules/dienstplanung/index.js";
import { registerStripeModule } from "./modules/stripe/index.js";
import { requireActiveBilling } from "./middleware/requireActiveBilling.js";
import { registerSessionsModule } from "./modules/sessions/index.js";
import { registerZusatzleistungenModule } from "./modules/zusatzleistungen/index.js";
import { registerTiModule } from "./modules/ti/index.js";
import { registerLeistungsplanungModule } from "./modules/leistungsplanung/index.js";
import { registerOnboardingModule } from "./modules/onboarding/index.js";
import { registerSelfServiceModule } from "./modules/self-service/index.js";
import { registerUsersModule } from "./modules/users/index.js";
import { registerSubTenantsModule } from "./modules/sub-tenants/index.js";
import { registerImportModule } from "./modules/import/index.js";
import { registerHoldingsModule } from "./modules/holdings/index.js";
import { registerMandantenModule } from "./modules/mandanten/index.js";
import { registerReportsModule } from "./modules/reports/index.js";
import { registerReportingModule } from "./modules/reporting/index.js";
import { registerCareTransitionsModule } from "./modules/care_transitions/index.js";
import { registerTasksModule } from "./modules/tasks/index.js";
import { registerGkvModule } from "./modules/gkv/index.js";
import { EmailDispatchService } from "./modules/email/services/email-dispatch.service.js";
import orgContextPlugin from "./plugins/org-context.plugin.js";

export interface BuildOptions {
  jwtSecret?: string;
  emailDispatchService?: InstanceType<typeof EmailDispatchService>;
}

export async function build(opts: BuildOptions = {}) {
  const isDev = process.env["NODE_ENV"] === "development";
  const emailDispatchService = opts.emailDispatchService ?? new EmailDispatchService();
  const jwtSecret = opts.jwtSecret ?? process.env["JWT_SECRET"] ?? "test-secret";

  const app = Fastify({
    logger: isDev
      ? {
          level: process.env["LOG_LEVEL"] ?? "debug",
          transport: { target: "pino-pretty" },
        }
      : {
          level: process.env["LOG_LEVEL"] ?? "info",
        },
  });

  await app.register(helmet);
  await app.register(cors, {
    origin: (process.env["CORS_ORIGINS"] ?? process.env["APP_URL"] ?? "http://localhost:3000")
      .split(",")
      .map((s) => s.trim()),
    credentials: true,
  });
  const e2eSecret = process.env["E2E_RATE_LIMIT_SECRET"];
  await app.register(rateLimit, {
    max: 100,
    timeWindow: "1 minute",
    allowList: e2eSecret ? (request) => request.headers["x-e2e-secret"] === e2eSecret : undefined,
  });
  await app.register(jwt, { secret: jwtSecret });
  await app.register(multipart, {
    limits: { fileSize: 10 * 1024 * 1024 },
  });
  await app.register(orgContextPlugin);

  await app.register(swagger, {
    openapi: {
      info: {
        title: "Orai Health API",
        description: "RESTful API for Orai Health – ambulante Pflege SaaS",
        version: process.env["npm_package_version"] ?? "0.0.1",
      },
      externalDocs: {
        url: "https://orai.care/docs",
        description: "Orai Health documentation",
      },
      components: {
        securitySchemes: {
          bearerAuth: {
            type: "http",
            scheme: "bearer",
            bearerFormat: "JWT",
          },
        },
      },
    },
  });

  if (process.env["OPENAPI_UI"] !== "false") {
    await app.register(swaggerUi, {
      routePrefix: "/docs",
      uiConfig: {
        docExpansion: "list",
        deepLinking: true,
      },
    });
  }

  app.decorate("db", db);

  app.decorate("authenticate", async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      await request.jwtVerify();
    } catch (err) {
      reply.send(err);
    }
  });

  app.addHook("preHandler", requireActiveBilling);

  app.get("/health", { config: { rateLimit: false } }, async () => ({
    status: "ok",
    version: process.env["npm_package_version"] ?? "0.0.1",
  }));

  app.get("/healthz", { config: { rateLimit: false } }, async (_, reply) => {
    try {
      await db.execute(sql`SELECT 1`);
      return reply.send({ status: "ok", db: "ok" });
    } catch {
      return reply.status(503).send({ status: "error", db: "unreachable" });
    }
  });

  app.get("/readyz", { config: { rateLimit: false } }, async () => ({ status: "ready" }));

  app.get("/metrics", async (_, reply) => {
    reply.header("Content-Type", register.contentType);
    return reply.send(await register.metrics());
  });

  app.addHook("onResponse", (request, reply, done) => {
    const route = request.routeOptions?.url ?? request.url.split("?")[0] ?? "unknown";
    const method = request.method;
    const statusCode = String(reply.statusCode);
    httpRequestsTotal.inc({ method, route, status_code: statusCode });
    httpRequestDurationMs.observe({ method, route }, reply.elapsedTime);
    done();
  });

  app.get("/api/v1/uploads/*", async (request: FastifyRequest, reply: FastifyReply) => {
    const key = (request.params as Record<string, string>)["*"] ?? "";
    const safePath = nodePath.normalize(key).replace(/^(\.\.(\/|\\|$))+/, "");
    const filePath = nodePath.join(LOCAL_UPLOADS_DIR, safePath);
    try {
      const [content, contentType] = await Promise.all([
        fs.readFile(filePath),
        fs.readFile(`${filePath}.type`, "utf-8").catch(() => "application/octet-stream"),
      ]);
      reply.header("Cache-Control", "public, max-age=31536000, immutable");
      return reply.type(contentType).send(content);
    } catch {
      return reply.code(404).send({ error: "Not found" });
    }
  });

  await registerAuthModule(app);
  await registerStammdatenModule(app);
  await registerAdminModule(app);
  await registerBillingModule(app);
  await registerEventsRoutes(app);
  await registerDashboardRoutes(app);
  await registerDocumentationRoutes(app);
  await registerVoiceRoutes(app);
  await registerToursModule(app);
  await registerEmailModule(app, emailDispatchService);
  await registerKvModule(app);
  await registerDienstplanungModule(app);
  await registerStripeModule(app);
  await registerSessionsModule(app);
  await registerZusatzleistungenModule(app);
  await registerTiModule(app);
  await registerLeistungsplanungModule(app);
  await registerOnboardingModule(app);
  await registerSelfServiceModule(app);
  await registerUsersModule(app);
  await registerSubTenantsModule(app);
  await registerImportModule(app);
  await registerHoldingsModule(app);
  await registerMandantenModule(app);
  await registerReportsModule(app);
  await registerReportingModule(app);
  await registerTasksModule(app);
  await registerCareTransitionsModule(app);
  await registerGkvModule(app);

  return app;
}
