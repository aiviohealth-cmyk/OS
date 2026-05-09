import { describe, it, expect, beforeAll, afterAll } from "vitest";
import {
  db,
  asTenantId,
  tenants,
  staff,
  users,
  employeeDocuments,
  eq,
} from "@aivio/db";
import type { TenantId } from "@aivio/db";
import { EmployeeDocumentsService } from "../services/employee-documents.js";

let TENANT_ID: TenantId;
let STAFF_ID: string;
let USER_ID: string;

describe("EmployeeDocumentsService", () => {
  let service: EmployeeDocumentsService;

  beforeAll(async () => {
    const [tenant] = await db
      .insert(tenants)
      .values({
        name: "Test Pflege EmpDoc",
        slug: "test-empdoc-ci",
        bundesland: "NRW",
      })
      .returning();
    TENANT_ID = asTenantId(tenant!.id);

    const [user] = await db
      .insert(users)
      .values({
        tenantId: TENANT_ID,
        email: "empdoc-test@example.com",
        passwordHash: "dummy:hash",
        firstName: "Test",
        lastName: "User",
        role: "admin",
      })
      .returning();
    USER_ID = user!.id;

    const [staffMember] = await db
      .insert(staff)
      .values({
        tenantId: TENANT_ID,
        firstName: "Max",
        lastName: "Muster",
        employmentType: "vollzeit",
      })
      .returning();
    STAFF_ID = staffMember!.id;

    service = new EmployeeDocumentsService(TENANT_ID);
  });

  afterAll(async () => {
    if (TENANT_ID) {
      await db.delete(tenants).where(eq(tenants.id, TENANT_ID));
    }
  });

  describe("upload", () => {
    it("should upload a new document and set version 1", async () => {
      const doc = await service.upload({
        staffId: STAFF_ID,
        documentType: "arbeitsvertrag",
        fileName: "vertrag.pdf",
        storageKey: `test/${TENANT_ID}/${STAFF_ID}/vertrag.pdf`,
        mimeType: "application/pdf",
        sizeBytes: 1024,
        uploadedByUserId: USER_ID,
      });

      expect(doc).toBeDefined();
      expect(doc.versionNumber).toBe(1);
      expect(doc.supersededAt).toBeNull();
      expect(doc.documentType).toBe("arbeitsvertrag");
    });

    it("should supersede previous version and set version 2", async () => {
      const doc2 = await service.upload({
        staffId: STAFF_ID,
        documentType: "arbeitsvertrag",
        fileName: "vertrag_v2.pdf",
        storageKey: `test/${TENANT_ID}/${STAFF_ID}/vertrag_v2.pdf`,
        mimeType: "application/pdf",
        sizeBytes: 2048,
        uploadedByUserId: USER_ID,
      });

      expect(doc2.versionNumber).toBe(2);
      expect(doc2.supersededAt).toBeNull();
    });
  });

  describe("listCurrent", () => {
    it("should return only non-superseded documents", async () => {
      const docs = await service.listCurrent(STAFF_ID);
      const arbeitsvertragDocs = docs.filter(
        (d) => d.documentType === "arbeitsvertrag",
      );
      expect(arbeitsvertragDocs).toHaveLength(1);
      expect(arbeitsvertragDocs[0]!.versionNumber).toBe(2);
    });
  });

  describe("listVersions", () => {
    it("should return all versions for the document type", async () => {
      const current = await service.listCurrent(STAFF_ID);
      const docId = current.find(
        (d) => d.documentType === "arbeitsvertrag",
      )!.id;
      const versions = await service.listVersions(docId, STAFF_ID);
      expect(versions).toHaveLength(2);
      expect(versions![0]!.versionNumber).toBe(2);
    });
  });

  describe("delete", () => {
    it("should delete a document and return it", async () => {
      const [doc] = await db
        .insert(employeeDocuments)
        .values({
          tenantId: TENANT_ID,
          staffId: STAFF_ID,
          documentType: "zeugnis",
          fileName: "zeugnis.pdf",
          storageKey: `test/${TENANT_ID}/${STAFF_ID}/zeugnis.pdf`,
          mimeType: "application/pdf",
          sizeBytes: 512,
          versionNumber: 1,
        })
        .returning();

      const deleted = await service.delete(doc!.id, STAFF_ID);
      expect(deleted).not.toBeNull();
      expect(deleted!.id).toBe(doc!.id);
    });
  });
});
