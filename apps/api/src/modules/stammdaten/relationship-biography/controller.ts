import type { FastifyRequest, FastifyReply } from "fastify";
import { createRelationshipBiographySchema, updateRelationshipBiographySchema } from "./schema.js";
import {
  createRelationshipBiography,
  getRelationshipBiography,
  updateRelationshipBiography,
} from "./service.js";

export const createRelationshipBiographyHandler = async (
  request: FastifyRequest<{
    Params: { id: string };
    Body: { biografieText: string | null; bezugspersonId: string | null };
  }>,
  reply: FastifyReply
) => {
  const { biografieText, bezugspersonId } = createRelationshipBiographySchema.parse(request.body);
  const tenantId = request.user.tenantId;
  const clientId = request.params.id;

  const result = await createRelationshipBiography(tenantId, clientId, {
    biografieText,
    bezugspersonId,
  });

  return reply.status(201).send(result);
};

export const getRelationshipBiographyHandler = async (
  request: FastifyRequest<{ Params: { id: string } }>,
  reply: FastifyReply
) => {
  const tenantId = request.user.tenantId;
  const clientId = request.params.id;

  const result = await getRelationshipBiography(tenantId, clientId);

  if (!result) {
    return reply.status(404).send({ message: "Biography not found" });
  }

  return reply.send(result);
};

export const updateRelationshipBiographyHandler = async (
  request: FastifyRequest<{
    Params: { id: string };
    Body: { biografieText?: string | null; bezugspersonId?: string | null };
  }>,
  reply: FastifyReply
) => {
  const data = updateRelationshipBiographySchema.parse(request.body);
  const tenantId = request.user.tenantId;
  const clientId = request.params.id;

  const result = await updateRelationshipBiography(tenantId, clientId, data);

  if (!result) {
    return reply.status(404).send({ message: "Biography not found" });
  }

  return reply.send(result);
};
