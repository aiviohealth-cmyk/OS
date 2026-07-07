import { http, HttpResponse } from "msw";

export const staffQualificationsHandlers = [
  // POST /api/v1/staff/:staffId/qualifications/upload-certificate
  http.post("/api/v1/staff/:staffId/qualifications/upload-certificate", async ({ params }) => {
    const { staffId } = params;

    // Simulate file upload delay
    await new Promise((resolve) => setTimeout(resolve, 500));

    // Return a mock storage key
    return HttpResponse.json({
      certificateStorageKey: `qualifications/tenant-${staffId}/${staffId}/${Date.now()}_certificate.pdf`,
    });
  }),

  // POST /api/v1/staff/:staffId/qualifications
  http.post("/api/v1/staff/:staffId/qualifications", async ({ request, params }) => {
    const { staffId } = params;
    const body = (await request.json()) as Record<string, string>;

    return HttpResponse.json({
      data: {
        id: `qual-${Date.now()}`,
        staffId,
        name: body.name,
        category: body.category || "berufsabschluss",
        expiryDate: body.expiryDate,
        certificateStorageKey: body.certificateStorageKey,
        notes: body.notes,
        createdAt: new Date().toISOString(),
      },
    });
  }),

  // GET /api/v1/staff/:staffId/qualifications
  http.get("/api/v1/staff/:staffId/qualifications", () => {
    return HttpResponse.json({
      data: [],
    });
  }),

  // DELETE /api/v1/staff/:staffId/qualifications/:qualId
  http.delete("/api/v1/staff/:staffId/qualifications/:qualId", () => {
    return HttpResponse.json({ success: true });
  }),
];
