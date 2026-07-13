import type { FastifyReply, FastifyRequest } from "fastify";
import {
  DoctorCreateSchema,
  DoctorUpdateSchema,
  PatientDoctorAssignSchema,
  PatientDoctorUpdateSchema,
} from "../../../schemas/stammdaten.js";
import { DoctorsService } from "../services/doctors.js";

export async function registerDoctorsRoutes(fastify: any) {
  // GET /api/v1/doctors - List doctors
  fastify.get(
    "/api/v1/doctors",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "List doctors",
        tags: ["Ärzte"],
        querystring: {
          type: "object",
          properties: {
            page: { type: "number", default: 1 },
            limit: { type: "number", default: 50 },
            search: { type: "string" },
          },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const { page = 1, limit = 50, search } = request.query as any;

        const service = new DoctorsService(tenantId);
        const result = await service.list(page, limit, { search });

        return reply.code(200).send({
          data: result.data,
          meta: {
            page,
            limit,
            total: result.total,
          },
        });
      } catch (error) {
        return reply.code(400).send({
          error: {
            code: "LIST_ERROR",
            message: error instanceof Error ? error.message : "Failed to list doctors",
          },
        });
      }
    }
  );

  // POST /api/v1/doctors - Create doctor
  fastify.post(
    "/api/v1/doctors",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Create a new doctor",
        tags: ["Ärzte"],
        body: { type: "object" },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const data = DoctorCreateSchema.parse(request.body);

        const service = new DoctorsService(tenantId);
        const doctor = await service.create(data);

        return reply.code(201).send({
          data: doctor,
        });
      } catch (error) {
        if (error instanceof Error && error.message.includes("validation")) {
          return reply.code(422).send({
            error: {
              code: "VALIDATION_ERROR",
              message: error.message,
            },
          });
        }
        const rootCause =
          error instanceof Error && "cause" in error
            ? (error.cause as { detail?: string; message?: string })?.detail ||
              (error.cause as { detail?: string; message?: string })?.message
            : null;
        return reply.code(400).send({
          error: {
            code: "CREATE_ERROR",
            message: error instanceof Error ? error.message : "Failed to create doctor",
            detail: rootCause ?? "No additional detail available",
          },
        });
      }
    }
  );

  // GET /api/v1/doctors/:id - Get doctor by ID
  fastify.get(
    "/api/v1/doctors/:id",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Get doctor details",
        tags: ["Ärzte"],
        params: {
          type: "object",
          properties: { id: { type: "string" } },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const { id } = request.params as { id: string };

        const service = new DoctorsService(tenantId);
        const doctor = await service.findById(id);

        if (!doctor) {
          return reply.code(404).send({
            error: {
              code: "NOT_FOUND",
              message: "Doctor not found",
            },
          });
        }

        return reply.code(200).send({
          data: doctor,
        });
      } catch (error) {
        return reply.code(400).send({
          error: {
            code: "GET_ERROR",
            message: error instanceof Error ? error.message : "Failed to get doctor",
          },
        });
      }
    }
  );

  // PATCH /api/v1/doctors/:id - Update doctor
  fastify.patch(
    "/api/v1/doctors/:id",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Update doctor",
        tags: ["Ärzte"],
        params: {
          type: "object",
          properties: { id: { type: "string" } },
        },
        body: { type: "object" },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const { id } = request.params as { id: string };
        const data = DoctorUpdateSchema.parse(request.body);

        const service = new DoctorsService(tenantId);
        const doctor = await service.update(id, data);

        if (!doctor) {
          return reply.code(404).send({
            error: {
              code: "NOT_FOUND",
              message: "Doctor not found",
            },
          });
        }

        return reply.code(200).send({
          data: doctor,
        });
      } catch (error) {
        if (error instanceof Error && error.message.includes("validation")) {
          return reply.code(422).send({
            error: {
              code: "VALIDATION_ERROR",
              message: error.message,
            },
          });
        }
        const rootCause =
          error instanceof Error && "cause" in error
            ? (error.cause as { detail?: string; message?: string })?.detail ||
              (error.cause as { detail?: string; message?: string })?.message
            : null;
        return reply.code(400).send({
          error: {
            code: "UPDATE_ERROR",
            message: error instanceof Error ? error.message : "Failed to update doctor",
            detail: rootCause ?? "No additional detail available",
          },
        });
      }
    }
  );

  // DELETE /api/v1/doctors/:id - Delete doctor
  fastify.delete(
    "/api/v1/doctors/:id",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Delete doctor (only if not in use)",
        tags: ["Ärzte"],
        params: {
          type: "object",
          properties: { id: { type: "string" } },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const { id } = request.params as { id: string };

        const service = new DoctorsService(tenantId);
        await service.delete(id);

        return reply.code(204).send();
      } catch (error) {
        return reply.code(400).send({
          error: {
            code: "DELETE_ERROR",
            message:
              error instanceof Error ? error.message : "Failed to delete doctor (may be in use)",
          },
        });
      }
    }
  );

  // GET /api/v1/patients/:patientId/doctors - Get patient's doctors
  fastify.get(
    "/api/v1/patients/:patientId/doctors",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Get all doctors assigned to a patient",
        tags: ["Ärzte"],
        params: {
          type: "object",
          properties: { patientId: { type: "string" } },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const { patientId } = request.params as { patientId: string };

        const service = new DoctorsService(tenantId);
        const patientDoctors = await service.findPatientDoctors(patientId);

        return reply.code(200).send({
          data: patientDoctors || [],
        });
      } catch (error) {
        return reply.code(400).send({
          error: {
            code: "GET_ERROR",
            message: error instanceof Error ? error.message : "Failed to get patient's doctors",
          },
        });
      }
    }
  );

  // POST /api/v1/patients/:patientId/doctors - Assign doctor to patient
  fastify.post(
    "/api/v1/patients/:patientId/doctors",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Assign a doctor to a patient",
        tags: ["Ärzte"],
        params: {
          type: "object",
          properties: { patientId: { type: "string" } },
        },
        body: { type: "object" },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const { patientId } = request.params as { patientId: string };
        const data = PatientDoctorAssignSchema.parse(request.body);

        const service = new DoctorsService(tenantId);
        const assignment = await service.assignDoctorToPatient(patientId, data);

        return reply.code(201).send({
          data: assignment,
        });
      } catch (error) {
        if (error instanceof Error && error.message.includes("validation")) {
          return reply.code(422).send({
            error: {
              code: "VALIDATION_ERROR",
              message: error.message,
            },
          });
        }
        return reply.code(400).send({
          error: {
            code: "ASSIGN_ERROR",
            message: error instanceof Error ? error.message : "Failed to assign doctor to patient",
          },
        });
      }
    }
  );

  // PATCH /api/v1/patients/:patientId/doctors/:doctorId - Update patient-doctor assignment
  fastify.patch(
    "/api/v1/patients/:patientId/doctors/:doctorId",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Update patient-doctor assignment (e.g., set as primary doctor)",
        tags: ["Ärzte"],
        params: {
          type: "object",
          properties: {
            patientId: { type: "string" },
            doctorId: { type: "string" },
          },
        },
        body: { type: "object" },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const { patientId, doctorId } = request.params as {
          patientId: string;
          doctorId: string;
        };
        const data = PatientDoctorUpdateSchema.parse(request.body);

        const service = new DoctorsService(tenantId);
        const assignment = await service.updatePatientDoctorAssignment(patientId, doctorId, data);

        if (!assignment) {
          return reply.code(404).send({
            error: {
              code: "NOT_FOUND",
              message: "Assignment not found",
            },
          });
        }

        return reply.code(200).send({
          data: assignment,
        });
      } catch (error) {
        if (error instanceof Error && error.message.includes("validation")) {
          return reply.code(422).send({
            error: {
              code: "VALIDATION_ERROR",
              message: error.message,
            },
          });
        }
        return reply.code(400).send({
          error: {
            code: "UPDATE_ERROR",
            message: error instanceof Error ? error.message : "Failed to update assignment",
          },
        });
      }
    }
  );

  // DELETE /api/v1/patients/:patientId/doctors/:doctorId - Remove doctor from patient
  fastify.delete(
    "/api/v1/patients/:patientId/doctors/:doctorId",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Remove doctor from patient",
        tags: ["Ärzte"],
        params: {
          type: "object",
          properties: {
            patientId: { type: "string" },
            doctorId: { type: "string" },
          },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const { patientId, doctorId } = request.params as {
          patientId: string;
          doctorId: string;
        };

        const service = new DoctorsService(tenantId);
        await service.removeDoctorFromPatient(patientId, doctorId);

        return reply.code(204).send();
      } catch (error) {
        return reply.code(400).send({
          error: {
            code: "DELETE_ERROR",
            message:
              error instanceof Error ? error.message : "Failed to remove doctor from patient",
          },
        });
      }
    }
  );

  // GET /api/v1/doctors/sync-summary - Get sync summary for dashboard
  fastify.get(
    "/api/v1/doctors/sync-summary",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Get monthly sync summary for dashboard notification badge",
        tags: ["Ärzte"],
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const service = new DoctorsService(tenantId);

        const summary = await service.getSyncSummary();

        return reply.code(200).send({
          data: summary,
        });
      } catch (error) {
        return reply.code(400).send({
          error: {
            code: "SYNC_SUMMARY_ERROR",
            message: error instanceof Error ? error.message : "Failed to get sync summary",
          },
        });
      }
    }
  );

  // GET /api/v1/doctors/:id/sync-diff - Get detailed sync diff
  fastify.get(
    "/api/v1/doctors/:id/sync-diff",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Get detailed sync diff for a doctor",
        tags: ["Ärzte"],
        params: {
          type: "object",
          properties: { id: { type: "string" } },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const { id } = request.params as { id: string };
        const service = new DoctorsService(tenantId);

        const diff = await service.computeSyncDiff(id);

        return reply.code(200).send({
          data: diff,
        });
      } catch (error) {
        return reply.code(400).send({
          error: {
            code: "SYNC_DIFF_ERROR",
            message: error instanceof Error ? error.message : "Failed to get sync diff",
          },
        });
      }
    }
  );

  // POST /api/v1/doctors/sync/adopt-all - Adopt all out-of-sync copied doctors
  fastify.post(
    "/api/v1/doctors/sync/adopt-all",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Bulk sync all out-of-sync copied doctors from central directory",
        tags: ["Ärzte"],
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const service = new DoctorsService(tenantId);

        const result = await service.adoptAll();

        return reply.code(200).send({
          data: result,
        });
      } catch (error) {
        return reply.code(400).send({
          error: {
            code: "ADOPT_ALL_ERROR",
            message: error instanceof Error ? error.message : "Failed to adopt all doctors",
          },
        });
      }
    }
  );

  // POST /api/v1/doctors/sync/dismiss - Dismiss monthly notification
  fastify.post(
    "/api/v1/doctors/sync/dismiss",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Dismiss the monthly doctor sync notification for this tenant",
        tags: ["Ärzte"],
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const service = new DoctorsService(tenantId);

        const result = await service.dismissNotification();

        return reply.code(200).send({
          data: result,
        });
      } catch (error) {
        return reply.code(400).send({
          error: {
            code: "DISMISS_ERROR",
            message: error instanceof Error ? error.message : "Failed to dismiss notification",
          },
        });
      }
    }
  );

  // POST /api/v1/doctors/:id/sync - Sync doctor from directory
  fastify.post(
    "/api/v1/doctors/:id/sync",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Sync doctor data from central directory",
        tags: ["Ärzte"],
        params: {
          type: "object",
          properties: { id: { type: "string" } },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const { id } = request.params as { id: string };
        const service = new DoctorsService(tenantId);

        const updated = await service.syncFromDirectory(id);

        return reply.code(200).send({
          data: updated,
        });
      } catch (error) {
        if (error instanceof Error && error.message.includes("LANR")) {
          return reply.code(422).send({
            error: {
              code: "NO_LANR",
              message: error.message,
            },
          });
        }
        if (error instanceof Error && error.message.includes("not found")) {
          return reply.code(404).send({
            error: {
              code: "NOT_FOUND",
              message: error.message,
            },
          });
        }
        return reply.code(400).send({
          error: {
            code: "SYNC_ERROR",
            message: error instanceof Error ? error.message : "Failed to sync doctor",
          },
        });
      }
    }
  );
}
