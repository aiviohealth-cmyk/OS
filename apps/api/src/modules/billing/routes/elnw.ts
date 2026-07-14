import type { FastifyInstance } from "fastify";
import { db } from "@orai/db";
import {
  billingClaims,
  billingPositions,
  elnwBundles,
  kostentraeger,
  leistungskomplexe,
  patients,
  serviceRecords,
  tenants,
} from "@orai/db";
import { and, eq } from "@orai/db";
import { elnwSubmissionsService } from "../services/elnw-submissions.js";
import { elnwGenerator } from "../services/elnw-generator.js";
import { elnwBundleBuilder } from "../services/elnw-bundle-builder.js";
import type { EdifactExportInput } from "../services/edifact-encoder.js";

export async function elnwRoutes(fastify: FastifyInstance) {
  // POST /v1/billing/periods/:id/submit-elnw
  fastify.post<{ Params: { id: string } }>(
    "/v1/billing/periods/:id/submit-elnw",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Submit eLNW for all validated claims in a billing period via nCara",
        tags: ["Billing", "eLNW"],
        params: {
          type: "object",
          properties: { id: { type: "string", format: "uuid" } },
          required: ["id"],
        },
        response: {
          200: {
            type: "object",
            properties: {
              submitted: { type: "number" },
              skipped: { type: "number" },
              errors: { type: "array", items: { type: "string" } },
            },
          },
        },
      },
    },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      try {
        const result = await elnwSubmissionsService.submitPeriod(tenantId, request.params.id);
        return reply.send(result);
      } catch (err) {
        if ((err as Error).message.includes("not found")) {
          return reply.status(404).send({ error: (err as Error).message });
        }
        return reply.status(400).send({ error: (err as Error).message });
      }
    }
  );

  // GET /v1/billing/elnw-submissions
  fastify.get<{
    Querystring: {
      billingPeriodId?: string;
      status?: string;
      limit?: string;
      offset?: string;
    };
  }>(
    "/v1/billing/elnw-submissions",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "List eLNW submissions",
        tags: ["Billing", "eLNW"],
        querystring: {
          type: "object",
          properties: {
            billingPeriodId: { type: "string", format: "uuid" },
            status: {
              type: "string",
              enum: ["pending", "accepted", "rejected", "timeout"],
            },
            limit: { type: "string", default: "100" },
            offset: { type: "string", default: "0" },
          },
        },
      },
    },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      const submissions = await elnwSubmissionsService.listSubmissions(tenantId, {
        billingPeriodId: request.query.billingPeriodId,
        status: request.query.status,
        limit: request.query.limit ? Number.parseInt(request.query.limit, 10) : 100,
        offset: request.query.offset ? Number.parseInt(request.query.offset, 10) : 0,
      });

      return reply.send(submissions);
    }
  );

  // GET /v1/billing/elnw-submissions/:id
  fastify.get<{ Params: { id: string } }>(
    "/v1/billing/elnw-submissions/:id",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Get eLNW submission details including XML payload and status",
        tags: ["Billing", "eLNW"],
        params: {
          type: "object",
          properties: { id: { type: "string", format: "uuid" } },
          required: ["id"],
        },
      },
    },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      const submission = await elnwSubmissionsService.getSubmission(tenantId, request.params.id);

      if (!submission) return reply.status(404).send({ error: "Submission not found" });

      return reply.send(submission);
    }
  );

  // POST /v1/billing/bundles/generate — Generate Container-XML bundle with EDIFACT + eLNW
  fastify.post<{
    Body: { claimIds: string[] };
  }>(
    "/v1/billing/bundles/generate",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Generate TA1_6.4.0 Container-XML bundle with EDIFACT + Base64 eLNW documents",
        tags: ["Billing", "eLNW", "Bundle"],
        body: {
          type: "object",
          properties: {
            claimIds: {
              type: "array",
              items: { type: "string", format: "uuid" },
              minItems: 1,
            },
          },
          required: ["claimIds"],
        },
        response: {
          200: {
            type: "object",
            properties: {
              id: { type: "string" },
              fileName: { type: "string" },
              elnwDocumentCount: { type: "number" },
              checksumSha256: { type: "string" },
              fileSizeBytes: { type: "number" },
              containerXml: { type: "string" },
            },
          },
        },
      },
    },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      try {
        const { claimIds } = request.body;

        const tenant = await db
          .select({ ikNummer: tenants.ikNummer, name: tenants.name })
          .from(tenants)
          .where(eq(tenants.id, tenantId))
          .then((r) => r[0]);
        if (!tenant?.ikNummer)
          return reply.status(400).send({ error: "Tenant IK-Nummer not configured" });

        const elnwDocuments = [];
        const edifactClaims: EdifactExportInput["claims"] = [];

        for (const claimId of claimIds) {
          const claim = await db
            .select({
              id: billingClaims.id,
              kostentraegerIk: billingClaims.kostentraegerIk,
              kostentraegerName: billingClaims.kostentraegerName,
            })
            .from(billingClaims)
            .where(and(eq(billingClaims.id, claimId), eq(billingClaims.tenantId, tenantId)))
            .then((r) => r[0]);
          if (!claim) return reply.status(404).send({ error: `Claim ${claimId} not found` });

          const positions = await db
            .select({
              lkNumber: leistungskomplexe.lkNumber,
              quantity: billingPositions.quantity,
              unitCents: billingPositions.unitCents,
              performedAt: serviceRecords.performedAt,
            })
            .from(billingPositions)
            .leftJoin(leistungskomplexe, eq(billingPositions.lkId, leistungskomplexe.id))
            .leftJoin(serviceRecords, eq(billingPositions.serviceRecordId, serviceRecords.id))
            .where(eq(billingPositions.claimId, claimId));

          const patient = await db
            .select({
              lastName: patients.lastName,
              firstName: patients.firstName,
              dateOfBirth: patients.dateOfBirth,
              versichertenNummer: patients.versichertenNummer,
              street: patients.street,
              houseNumber: patients.houseNumber,
              postalCode: patients.postalCode,
              city: patients.city,
            })
            .from(patients)
            .where(and(eq(patients.id, claim.id as any), eq(patients.tenantId, tenantId)))
            .then((r) => r[0]);

          const kt = await db
            .select({ name: kostentraeger.name })
            .from(kostentraeger)
            .where(eq(kostentraeger.ikNummer, claim.kostentraegerIk))
            .then((r) => r[0]);

          elnwDocuments.push(await elnwGenerator.generateXml(tenantId, claimId));

          edifactClaims.push({
            claimId: claim.id,
            config: {
              senderIK: tenant.ikNummer,
              receiverIK: claim.kostentraegerIk,
              senderName: tenant.name,
              receiverName: kt?.name || claim.kostentraegerName,
              billingPeriod: new Date().toISOString().slice(0, 7).replace("-", ""),
              creationDate: new Date().toISOString().slice(0, 10).replace(/-/g, ""),
              patient: {
                lastName: patient?.lastName || "",
                firstName: patient?.firstName || "",
                dateOfBirth: patient?.dateOfBirth || "",
                versichertenNummer: patient?.versichertenNummer || undefined,
                street: patient?.street || "",
                houseNumber: patient?.houseNumber || "",
                postalCode: patient?.postalCode || "",
                city: patient?.city || "",
              },
            },
            positions: positions.map((p) => ({
              lkNumber: p.lkNumber || "UNKNOWN",
              quantity: p.quantity,
              unitCents: p.unitCents,
              performedAt: p.performedAt || new Date(),
            })),
          });
        }

        const firstClaim = await db
          .select({ kostentraegerIk: billingClaims.kostentraegerIk })
          .from(billingClaims)
          .where(and(eq(billingClaims.id, claimIds[0]), eq(billingClaims.tenantId, tenantId)))
          .then((r) => r[0]);

        const bundle = await elnwBundleBuilder.buildBundle(
          tenantId,
          claimIds,
          { claims: edifactClaims },
          elnwDocuments,
          tenant.ikNummer,
          firstClaim?.kostentraegerIk || claimIds[0]
        );

        return reply.send({
          id: bundle.id,
          fileName: bundle.fileName,
          elnwDocumentCount: bundle.elnwDocumentCount,
          checksumSha256: bundle.checksumSha256,
          fileSizeBytes: bundle.fileSizeBytes,
          containerXml: bundle.containerXml,
        });
      } catch (err) {
        if ((err as Error).message.includes("not found")) {
          return reply.status(404).send({ error: (err as Error).message });
        }
        return reply.status(400).send({ error: (err as Error).message });
      }
    }
  );

  // GET /v1/billing/bundles — List Container-XML bundles
  fastify.get<{
    Querystring: { billingPeriodId?: string; limit?: string; offset?: string };
  }>(
    "/v1/billing/bundles",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "List Container-XML bundles",
        tags: ["Billing", "eLNW", "Bundle"],
        querystring: {
          type: "object",
          properties: {
            billingPeriodId: { type: "string", format: "uuid" },
            limit: { type: "string", default: "100" },
            offset: { type: "string", default: "0" },
          },
        },
      },
    },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      const conditions = [eq(elnwBundles.tenantId, tenantId)];
      if (request.query.billingPeriodId) {
        conditions.push(eq(elnwBundles.billingPeriodId, request.query.billingPeriodId));
      }

      const bundles = await db
        .select()
        .from(elnwBundles)
        .where(and(...conditions))
        .limit(request.query.limit ? Number.parseInt(request.query.limit, 10) : 100)
        .offset(request.query.offset ? Number.parseInt(request.query.offset, 10) : 0);

      return reply.send(bundles);
    }
  );

  // GET /v1/billing/bundles/:id — Get bundle details with container XML
  fastify.get<{ Params: { id: string } }>(
    "/v1/billing/bundles/:id",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Get Container-XML bundle details",
        tags: ["Billing", "eLNW", "Bundle"],
        params: {
          type: "object",
          properties: { id: { type: "string", format: "uuid" } },
          required: ["id"],
        },
      },
    },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      const bundle = await db
        .select()
        .from(elnwBundles)
        .where(and(eq(elnwBundles.id, request.params.id), eq(elnwBundles.tenantId, tenantId)))
        .then((r) => r[0]);

      if (!bundle) return reply.status(404).send({ error: "Bundle not found" });

      return reply.send(bundle);
    }
  );
}
