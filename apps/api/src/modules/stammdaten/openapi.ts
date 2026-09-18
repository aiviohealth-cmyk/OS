export const stammdatenOpenAPISpec = {
  paths: {
    "/api/v1/patients": {
      get: {
        tags: ["Patients"],
        summary: "List patients",
        parameters: [
          { name: "page", in: "query", schema: { type: "integer", default: 1 } },
          { name: "limit", in: "query", schema: { type: "integer", default: 50, maximum: 100 } },
          {
            name: "search",
            in: "query",
            schema: { type: "string" },
            description: "Search by name",
          },
          {
            name: "status",
            in: "query",
            schema: { type: "string", enum: ["active", "inactive", "deceased"] },
          },
          { name: "pflegeGrad", in: "query", schema: { type: "string" } },
          {
            name: "kostentraegerId",
            in: "query",
            schema: { type: "string", format: "uuid" },
          },
        ],
        responses: {
          200: {
            description: "List of patients",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    data: {
                      type: "array",
                      items: { $ref: "#/components/schemas/Patient" },
                    },
                    meta: {
                      type: "object",
                      properties: {
                        page: { type: "integer" },
                        limit: { type: "integer" },
                        total: { type: "integer" },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
      post: {
        tags: ["Patients"],
        summary: "Create patient",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/PatientCreate" },
            },
          },
        },
        responses: {
          201: {
            description: "Patient created",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    data: { $ref: "#/components/schemas/Patient" },
                  },
                },
              },
            },
          },
          422: {
            description: "Validation error",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ErrorResponse" },
              },
            },
          },
        },
      },
    },
    "/api/v1/patients/{id}": {
      get: {
        tags: ["Patients"],
        summary: "Get patient",
        parameters: [
          { name: "id", in: "path", required: true, schema: { type: "string", format: "uuid" } },
        ],
        responses: {
          200: {
            description: "Patient details",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    data: { $ref: "#/components/schemas/Patient" },
                  },
                },
              },
            },
          },
          404: { description: "Patient not found" },
        },
      },
      patch: {
        tags: ["Patients"],
        summary: "Update patient",
        parameters: [
          { name: "id", in: "path", required: true, schema: { type: "string", format: "uuid" } },
        ],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/PatientCreate" },
            },
          },
        },
        responses: {
          200: {
            description: "Patient updated",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    data: { $ref: "#/components/schemas/Patient" },
                  },
                },
              },
            },
          },
          404: { description: "Patient not found" },
        },
      },
      delete: {
        tags: ["Patients"],
        summary: "Delete patient (soft delete)",
        parameters: [
          { name: "id", in: "path", required: true, schema: { type: "string", format: "uuid" } },
        ],
        responses: {
          204: { description: "Patient deleted" },
          404: { description: "Patient not found" },
        },
      },
    },
    "/api/v1/staff": {
      get: {
        tags: ["Staff"],
        summary: "List staff members",
        parameters: [
          {
            name: "page",
            in: "query",
            schema: { type: "integer", default: 1 },
          },
          {
            name: "limit",
            in: "query",
            schema: { type: "integer", default: 50 },
          },
          { name: "search", in: "query", schema: { type: "string" } },
          { name: "status", in: "query", schema: { type: "string" } },
          { name: "employmentType", in: "query", schema: { type: "string" } },
        ],
        responses: {
          200: {
            description: "List of staff members",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    data: {
                      type: "array",
                      items: { $ref: "#/components/schemas/Staff" },
                    },
                    meta: {
                      type: "object",
                      properties: {
                        page: { type: "integer" },
                        limit: { type: "integer" },
                        total: { type: "integer" },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
      post: {
        tags: ["Staff"],
        summary: "Create staff member",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/StaffCreate" },
            },
          },
        },
        responses: {
          201: { description: "Staff member created" },
          422: { description: "Validation error" },
        },
      },
    },
    "/api/v1/contracts": {
      get: {
        tags: ["Contracts"],
        summary: "List contracts",
        parameters: [
          {
            name: "page",
            in: "query",
            schema: { type: "integer", default: 1 },
          },
          {
            name: "limit",
            in: "query",
            schema: { type: "integer", default: 50 },
          },
          { name: "status", in: "query", schema: { type: "string" } },
        ],
        responses: {
          200: {
            description: "List of contracts",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    data: {
                      type: "array",
                      items: { $ref: "#/components/schemas/Contract" },
                    },
                    meta: {
                      type: "object",
                      properties: {
                        page: { type: "integer" },
                        limit: { type: "integer" },
                        total: { type: "integer" },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
      post: {
        tags: ["Contracts"],
        summary: "Create contract",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/ContractCreate" },
            },
          },
        },
        responses: {
          201: { description: "Contract created" },
          422: { description: "Validation error" },
        },
      },
    },
    "/api/v1/kostentraeger": {
      get: {
        tags: ["Kostenträger"],
        summary: "List Kostenträger (insurance carriers)",
        parameters: [
          {
            name: "page",
            in: "query",
            schema: { type: "integer", default: 1 },
          },
          {
            name: "limit",
            in: "query",
            schema: { type: "integer", default: 50 },
          },
          { name: "search", in: "query", schema: { type: "string" } },
          { name: "type", in: "query", schema: { type: "string" } },
          { name: "active", in: "query", schema: { type: "boolean" } },
        ],
        responses: {
          200: {
            description: "List of Kostenträger",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    data: {
                      type: "array",
                      items: { $ref: "#/components/schemas/Kostentraeger" },
                    },
                    meta: {
                      type: "object",
                      properties: {
                        page: { type: "integer" },
                        limit: { type: "integer" },
                        total: { type: "integer" },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
    "/api/v1/leistungskomplexe": {
      get: {
        tags: ["Leistungskomplexe"],
        summary: "List Leistungskomplexe (billing codes)",
        parameters: [
          {
            name: "bundesland",
            in: "query",
            schema: { type: "string", default: "NRW" },
          },
          {
            name: "page",
            in: "query",
            schema: { type: "integer", default: 1 },
          },
          {
            name: "limit",
            in: "query",
            schema: { type: "integer", default: 50 },
          },
          { name: "sgbType", in: "query", schema: { type: "string" } },
          { name: "search", in: "query", schema: { type: "string" } },
        ],
        responses: {
          200: {
            description: "List of Leistungskomplexe",
          },
        },
      },
    },
  },
  components: {
    schemas: {
      Patient: {
        type: "object",
        properties: {
          id: { type: "string", format: "uuid" },
          tenantId: { type: "string", format: "uuid" },
          firstName: { type: "string" },
          lastName: { type: "string" },
          dateOfBirth: { type: "string", format: "date" },
          gender: { type: "string", enum: ["male", "female", "other"] },
          salutation: { type: "string" },
          versichertenNummer: { type: "string" },
          pflegeGrad: {
            type: "string",
            enum: ["pg0", "pg1", "pg2", "pg3", "pg4", "pg5"],
          },
          kostentraegerId: { type: "string", format: "uuid" },
          status: { type: "string", enum: ["active", "inactive", "deceased"] },
          icdDiagnosen: { type: "array", items: { type: "string" } },
          verordnung: {
            type: "object",
            nullable: true,
            properties: {
              leistungen: { type: "array", items: { type: "string" } },
              von: { type: "string", format: "date" },
              bis: { type: "string", format: "date" },
              arzt: { type: "string" },
              praxis: { type: "string" },
            },
          },
          medikamente: {
            type: "array",
            items: {
              type: "object",
              properties: {
                name: { type: "string" },
                staerke: { type: "string" },
                darreichungsform: { type: "string" },
                dosierungMorgens: { type: "string" },
                dosierungMittags: { type: "string" },
                dosierungAbends: { type: "string" },
                dosierungNachts: { type: "string" },
                einnahmehinweis: { type: "string" },
              },
            },
          },
          createdAt: { type: "string", format: "date-time" },
          updatedAt: { type: "string", format: "date-time" },
          deletedAt: { type: "string", format: "date-time", nullable: true },
        },
      },
      PatientCreate: {
        type: "object",
        required: [
          "firstName",
          "lastName",
          "dateOfBirth",
          "pflegeGrad",
          "street",
          "houseNumber",
          "postalCode",
          "city",
        ],
        properties: {
          firstName: { type: "string" },
          lastName: { type: "string" },
          dateOfBirth: { type: "string", format: "date" },
          gender: { type: "string" },
          salutation: { type: "string" },
          pflegeGrad: { type: "string" },
          pflegeGradSince: { type: "string", format: "date" },
          kostentraegerId: { type: "string", format: "uuid" },
          krankenkasse: { type: "string" },
          versichertenNummer: { type: "string" },
          street: { type: "string" },
          houseNumber: { type: "string" },
          postalCode: { type: "string" },
          city: { type: "string" },
          phone: { type: "string" },
          email: { type: "string", format: "email" },
          notes: { type: "string" },
          lat: { type: "number" },
          lng: { type: "number" },
          consentGivenAt: { type: "string", format: "date-time" },
          icdDiagnosen: { type: "array", items: { type: "string" } },
          verordnung: {
            type: "object",
            properties: {
              leistungen: { type: "array", items: { type: "string" } },
              von: { type: "string", format: "date" },
              bis: { type: "string", format: "date" },
              arzt: { type: "string" },
              praxis: { type: "string" },
            },
          },
          medikamente: {
            type: "array",
            items: {
              type: "object",
              properties: {
                name: { type: "string" },
                staerke: { type: "string" },
                darreichungsform: { type: "string" },
                dosierungMorgens: { type: "string" },
                dosierungMittags: { type: "string" },
                dosierungAbends: { type: "string" },
                dosierungNachts: { type: "string" },
                einnahmehinweis: { type: "string" },
              },
            },
          },
        },
      },
      Staff: {
        type: "object",
        properties: {
          id: { type: "string", format: "uuid" },
          firstName: { type: "string" },
          lastName: { type: "string" },
          qualifications: { type: "array", items: { type: "string" } },
          employmentType: { type: "string" },
          weeklyHours: { type: "number" },
          hourlyRate: {
            type: "number",
            description: "Vollkostensatz (hourly billing rate)",
          },
          costCenter: {
            type: "string",
            description: "Kostenstelle (cost center)",
          },
          status: { type: "string" },
        },
      },
      StaffCreate: {
        type: "object",
        required: ["firstName", "lastName"],
        properties: {
          firstName: { type: "string" },
          lastName: { type: "string" },
          qualifications: { type: "array", items: { type: "string" } },
          employmentType: { type: "string" },
          weeklyHours: { type: "number" },
          hourlyRate: {
            type: "number",
            description: "Vollkostensatz (hourly billing rate)",
          },
          costCenter: {
            type: "string",
            description: "Kostenstelle (cost center)",
          },
        },
      },
      Contract: {
        type: "object",
        properties: {
          id: { type: "string", format: "uuid" },
          patientId: { type: "string", format: "uuid" },
          kostentraegerId: { type: "string", format: "uuid" },
          contractNumber: { type: "string" },
          sgbType: { type: "string", enum: ["XI", "V", "privat"] },
          status: { type: "string" },
          startDate: { type: "string", format: "date" },
          endDate: { type: "string", format: "date" },
        },
      },
      ContractCreate: {
        type: "object",
        required: [
          "patientId",
          "kostentraegerId",
          "contractNumber",
          "sgbType",
          "startDate",
        ],
        properties: {
          patientId: { type: "string", format: "uuid" },
          kostentraegerId: { type: "string", format: "uuid" },
          contractNumber: { type: "string" },
          sgbType: { type: "string" },
          bundesland: { type: "string", default: "NRW" },
          startDate: { type: "string", format: "date" },
          endDate: { type: "string", format: "date" },
        },
      },
      Kostentraeger: {
        type: "object",
        properties: {
          id: { type: "string", format: "uuid" },
          name: { type: "string" },
          ikNummer: { type: "string" },
          type: { type: "string" },
          active: { type: "boolean" },
        },
      },
      ErrorResponse: {
        type: "object",
        properties: {
          error: {
            type: "object",
            properties: {
              code: { type: "string" },
              message: { type: "string" },
              fields: { type: "object" },
            },
          },
        },
      },
    },
  },
};
