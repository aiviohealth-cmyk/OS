import {
  and,
  asc,
  db,
  eq,
  leistungsplanungBlocks,
  leistungsplanungEinsaetze,
  leistungsplanungen,
  leistungskomplexPreise,
} from "@orai/db";
import type { FastifyInstance } from "fastify";
import {
  createKvSchema,
  createLpVersionSchema,
  updateLpVersionSchema,
} from "../schemas/leistungsplanung-version.schema.js";
import { confirmSignatureSchema } from "../schemas/sign-flow.schema.js";
import type { CreateVersionInput, UpsertBlockInput } from "../services/LpVersionService.js";
import { LpVersionService } from "../services/LpVersionService.js";

export async function lpVersionenRoutes(fastify: FastifyInstance) {
  // ── Versionen CRUD ─────────────────────────────────────────────────────────

  fastify.get(
    "/api/v1/patients/:patientId/leistungsplanung",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });
      const { patientId } = request.params as { patientId: string };
      const svc = new LpVersionService(tenantId);
      return reply.send(await svc.listByPatient(patientId));
    }
  );

  fastify.post(
    "/api/v1/patients/:patientId/leistungsplanung",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });
      try {
        const { patientId } = request.params as { patientId: string };
        const body = createLpVersionSchema.parse(request.body);
        const svc = new LpVersionService(tenantId);
        const result = await svc.createVersion(
          patientId,
          body as CreateVersionInput,
          request.user?.id
        );
        return reply.status(201).send(result);
      } catch (err) {
        return reply.status(400).send({ error: String(err) });
      }
    }
  );

  fastify.patch(
    "/api/v1/patients/:patientId/leistungsplanung/:id",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });
      try {
        const { id } = request.params as { patientId: string; id: string };
        const body = updateLpVersionSchema.parse(request.body);
        const svc = new LpVersionService(tenantId);

        const updated = await svc.updateVersion(id, {
          validTo: body.validTo,
          notes: body.notes,
          status: body.status,
        });

        if (body.blocks) {
          await svc.upsertBlocks(id, body.blocks as UpsertBlockInput[]);
        }

        return reply.send(updated);
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        if (msg === "LP_NOT_FOUND") return reply.status(404).send({ error: "Not found" });
        return reply.status(400).send({ error: msg });
      }
    }
  );

  // ── GET blocks for a specific LP version ──────────────────────────────────

  fastify.get(
    "/api/v1/patients/:patientId/leistungsplanung/:id/blocks",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });
      const { id } = request.params as { patientId: string; id: string };
      const svc = new LpVersionService(tenantId);
      const lp = await svc.findById(id);
      if (!lp) return reply.status(404).send({ error: "Not found" });
      return reply.send(lp.blocks ?? []);
    }
  );

  // ── KV / Signatur-Flow ─────────────────────────────────────────────────────

  fastify.post(
    "/api/v1/patients/:patientId/leistungsplanung/:id/kv",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      const { patientId, id } = request.params as { patientId: string; id: string };
      const body = createKvSchema.safeParse(request.body);

      // Generate sign token (7 days)
      const payload = {
        patientId,
        leistungsplanungId: id,
        tenantId,
        purpose: "kv_sign",
      };
      const token = fastify.jwt.sign(payload as any, { expiresIn: "7d" });
      const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

      await db
        .update(leistungsplanungen)
        .set({
          kvStatus: "kv_erstellt",
          kvGeneratedAt: new Date(),
          signaturToken: token,
          signaturExpiresAt: expiresAt,
          signatureDocumentType: "kv",
          ...(body.success && body.data.recipientName
            ? {
                signatureRecipient: {
                  name: body.data.recipientName,
                  email: body.data.recipientEmail,
                  type: body.data.recipientType ?? "other",
                },
              }
            : {}),
          updatedAt: new Date(),
        } as any)
        .where(and(eq(leistungsplanungen.id, id), eq(leistungsplanungen.tenantId, tenantId)));

      const signUrl = `/sign/${token}`;
      return reply.send({ token, signUrl, expiresAt: expiresAt.toISOString() });
    }
  );

  fastify.post(
    "/api/v1/patients/:patientId/leistungsplanung/:id/pflegevertrag",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      const { id } = request.params as { patientId: string; id: string };
      const lp = await db.query.leistungsplanungen.findFirst({
        where: and(eq(leistungsplanungen.id, id), eq(leistungsplanungen.tenantId, tenantId)),
      });

      if (!lp) return reply.status(404).send({ error: "Not found" });
      if (!(lp as any).signatureStatus || (lp as any).signatureStatus === "none") {
        return reply
          .status(422)
          .send({ error: "Signature required before creating Pflegevertrag" });
      }

      await db
        .update(leistungsplanungen)
        .set({
          kvStatus: "pflegevertrag_erstellt",
          pflegevertragGeneratedAt: new Date(),
          updatedAt: new Date(),
        } as any)
        .where(and(eq(leistungsplanungen.id, id), eq(leistungsplanungen.tenantId, tenantId)));

      // MVP stub PDF
      const pdfContent = `%PDF-1.4\nPflegevertrag stub for LP ${id}\n%%EOF`;
      return reply
        .header("Content-Type", "application/pdf")
        .header("Content-Disposition", `attachment; filename="pflegevertrag-${id}.pdf"`)
        .send(pdfContent);
    }
  );

  fastify.post(
    "/api/v1/patients/:patientId/leistungsplanung/:id/signature-upload",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });
      const { id } = request.params as { patientId: string; id: string };

      await db
        .update(leistungsplanungen)
        .set({ signatureStatus: "uploaded", signaturToken: null, updatedAt: new Date() } as any)
        .where(and(eq(leistungsplanungen.id, id), eq(leistungsplanungen.tenantId, tenantId)));

      return reply.send({ ok: true, message: "Signature recorded" });
    }
  );

  // ── Public sign routes (no auth guard) ────────────────────────────────────

  fastify.get("/api/v1/sign/:token", async (request, reply) => {
    const { token } = request.params as { token: string };
    try {
      const payload = fastify.jwt.verify<{
        patientId: string;
        leistungsplanungId: string;
        tenantId: string;
      }>(token);

      const lp = await db.query.leistungsplanungen.findFirst({
        where: and(
          eq(leistungsplanungen.id, payload.leistungsplanungId),
          eq(leistungsplanungen.tenantId, payload.tenantId)
        ),
      });

      if (!lp) return reply.status(404).send({ error: "Not found" });

      // Check token is still valid in DB
      const lpAny = lp as any;
      if (!lpAny.signaturToken || lpAny.signaturToken !== token) {
        return reply.status(410).send({ error: "Token already used or revoked" });
      }
      if (lpAny.signaturExpiresAt && new Date(lpAny.signaturExpiresAt) < new Date()) {
        return reply.status(410).send({ error: "Token expired" });
      }

      const blocks = await db
        .select()
        .from(leistungsplanungBlocks)
        .where(eq(leistungsplanungBlocks.leistungsplanungId, payload.leistungsplanungId))
        .orderBy(asc(leistungsplanungBlocks.reihenfolge));

      return reply.send({ leistungsplanung: lp, blocks });
    } catch {
      return reply.status(401).send({ error: "Invalid or expired token" });
    }
  });

  fastify.post("/api/v1/sign/:token/confirm", async (request, reply) => {
    const { token } = request.params as { token: string };
    try {
      const payload = fastify.jwt.verify<{
        patientId: string;
        leistungsplanungId: string;
        tenantId: string;
      }>(token);

      const body = confirmSignatureSchema.safeParse(request.body);

      const lp = await db.query.leistungsplanungen.findFirst({
        where: and(
          eq(leistungsplanungen.id, payload.leistungsplanungId),
          eq(leistungsplanungen.tenantId, payload.tenantId)
        ),
      });

      if (!lp) return reply.status(404).send({ error: "Not found" });

      const lpAny = lp as any;
      if (!lpAny.signaturToken || lpAny.signaturToken !== token) {
        return reply.status(410).send({ error: "Token already used or revoked" });
      }
      if (lpAny.signaturExpiresAt && new Date(lpAny.signaturExpiresAt) < new Date()) {
        return reply.status(410).send({ error: "Token expired" });
      }

      await db
        .update(leistungsplanungen)
        .set({
          signatureStatus: "signed",
          signaturToken: null,
          updatedAt: new Date(),
        } as any)
        .where(
          and(
            eq(leistungsplanungen.id, payload.leistungsplanungId),
            eq(leistungsplanungen.tenantId, payload.tenantId)
          )
        );

      return reply.send({ ok: true, message: "Signature confirmed" });
    } catch {
      return reply.status(401).send({ error: "Invalid or expired token" });
    }
  });

  // ── Budget-Summary ─────────────────────────────────────────────────────────

  fastify.get(
    "/api/v1/patients/:patientId/leistungsplanung/:id/budget-summary",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      const { id } = request.params as { patientId: string; id: string };

      const blocks = await db
        .select()
        .from(leistungsplanungBlocks)
        .where(eq(leistungsplanungBlocks.leistungsplanungId, id));

      if (blocks.length === 0) {
        return reply.send({ categories: [], totalPlannedCents: 0 });
      }

      const blockIds = blocks.map((b) => b.id);
      const einsaetzeRows = await db
        .select()
        .from(leistungsplanungEinsaetze)
        .where(eq(leistungsplanungEinsaetze.tenantId, tenantId));

      // Group by SGB paragraf and aggregate
      const categoryMap = new Map<
        string,
        { plannedCents: number; budgetLimitCents: number | null }
      >();

      for (const e of einsaetzeRows.filter((e) => blockIds.includes(e.blockId))) {
        const days = countBits(e.wochentagBitmask);
        const weeksPerMonth = 4.33;
        const visitsPerMonth = days * weeksPerMonth;

        // Look up price if leistungskomplex is set
        let priceCents = 0;
        if (e.leistungskomplexId) {
          const [lk] = await db
            .select({ priceCents: leistungskomplexPreise.preiseCents })
            .from(leistungskomplexPreise)
            .where(eq(leistungskomplexPreise.lkId, e.leistungskomplexId))
            .limit(1);
          if (lk) priceCents = lk.priceCents ?? 0;
        }

        const sgb = e.sgbParagraf ?? "§36 SGB XI";
        const existing = categoryMap.get(sgb) ?? { plannedCents: 0, budgetLimitCents: null };
        existing.plannedCents += Math.round(priceCents * visitsPerMonth);
        categoryMap.set(sgb, existing);
      }

      const categories = Array.from(categoryMap.entries()).map(([sgbParagraf, v]) => ({
        sgbParagraf,
        plannedCents: v.plannedCents,
        budgetLimitCents: v.budgetLimitCents,
        utilizationPct:
          v.budgetLimitCents && v.budgetLimitCents > 0
            ? Math.round((v.plannedCents / v.budgetLimitCents) * 100)
            : null,
      }));

      const totalPlannedCents = categories.reduce((s, c) => s + c.plannedCents, 0);
      return reply.send({ categories, totalPlannedCents });
    }
  );

  // ── AI-Optimize ────────────────────────────────────────────────────────────

  fastify.post(
    "/api/v1/patients/:patientId/leistungsplanung/:id/ai-optimize",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      const { patientId, id } = request.params as { patientId: string; id: string };

      const lp = await db.query.leistungsplanungen.findFirst({
        where: and(eq(leistungsplanungen.id, id), eq(leistungsplanungen.tenantId, tenantId)),
      });
      if (!lp) return reply.status(404).send({ error: "Not found" });

      const blocks = await db
        .select()
        .from(leistungsplanungBlocks)
        .where(eq(leistungsplanungBlocks.leistungsplanungId, id));

      const einsaetzeForBlocks = await db
        .select()
        .from(leistungsplanungEinsaetze)
        .where(eq(leistungsplanungEinsaetze.tenantId, tenantId));

      const relevantEinsaetze = einsaetzeForBlocks.filter((e) =>
        blocks.map((b) => b.id).includes(e.blockId)
      );

      const prompt = buildAiOptimizePrompt(patientId, id, blocks, relevantEinsaetze);

      try {
        const nebiusApiKey = process.env["NEBIUS_API_KEY"];
        if (!nebiusApiKey) {
          return reply.send({ findings: [] });
        }

        const response = await fetch("https://api.studio.nebius.ai/v1/chat/completions", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${nebiusApiKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            model: "Qwen/Qwen3-235B-A22B-Instruct-2507",
            messages: [{ role: "user", content: prompt }],
            response_format: { type: "json_object" },
            max_tokens: 2000,
          }),
          signal: AbortSignal.timeout(30_000),
        });

        if (!response.ok) return reply.send({ findings: [] });

        const data = (await response.json()) as any;
        const content = data?.choices?.[0]?.message?.content;
        if (!content) return reply.send({ findings: [] });

        const parsed = JSON.parse(content);
        const findings = Array.isArray(parsed?.findings) ? parsed.findings : [];
        return reply.send({ findings });
      } catch {
        return reply.send({ findings: [] });
      }
    }
  );
}

function countBits(bitmask: number): number {
  let count = 0;
  let n = bitmask;
  while (n) {
    count += n & 1;
    n >>= 1;
  }
  return count;
}

function buildAiOptimizePrompt(
  patientId: string,
  lpId: string,
  blocks: any[],
  einsaetze: any[]
): string {
  const einsaetzeSummary = einsaetze.map((e) => ({
    sgbParagraf: e.sgbParagraf,
    leistungskomplexId: e.leistungskomplexId,
    wochentagBitmask: e.wochentagBitmask,
    wunschzeitTyp: e.wunschzeitTyp,
  }));

  return `Du bist ein Pflegeplanungs-Optimierer. Analysiere den Leistungsplan für Patient ${patientId} (LP-ID: ${lpId}).

Geplante Einsätze (${einsaetze.length} Einträge):
${JSON.stringify(einsaetzeSummary, null, 2)}

Prüfe:
1. SGB XI §36 Leistungskomplexe korrekt geplant?
2. §45b Entlastungsbudget ausgeschöpft?
3. Einsatzfrequenz sinnvoll verteilt (wochentagBitmask)?

Antworte ausschließlich als JSON-Objekt mit folgendem Schema:
{
  "findings": [
    {
      "type": "string",
      "severity": "info|warning|error",
      "title": "string",
      "description": "string",
      "recommendation": "string"
    }
  ]
}

Gib immer findings zurück (kann leer sein). Kein zusätzlicher Text.`;
}
