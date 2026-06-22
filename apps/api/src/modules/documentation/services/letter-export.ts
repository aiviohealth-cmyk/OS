import { createTenantDb, type TenantId } from "@orai/db";
import pdfMake from "pdfmake/build/pdfmake.js";
import pdfFonts from "pdfmake/build/vfs_fonts.js";
import type { TDocumentDefinitions } from "pdfmake/interfaces.js";
import { getLogoDataUrl } from "../../../assets/logo.js";
import { buildSalutationLine, getSalutationConfig } from "./letter-salutation.js";

(pdfMake as any).vfs = (pdfFonts as any).vfs;

export interface LetterContent {
  salutation: string;
  firstName: string;
  lastName: string;
  subject?: string;
  content: string;
  closing?: string;
  date?: string;
}

export async function generateLetterPdf(
  content: LetterContent,
  tenantId: TenantId
): Promise<Buffer> {
  const db = await createTenantDb(tenantId);

  const salutationConfig = getSalutationConfig(content.salutation as any);
  const salutationLine = buildSalutationLine(
    content.salutation as any,
    content.firstName,
    content.lastName
  );

  const logoDataUrl = getLogoDataUrl();
  const docContent: any[] = [
    ...(logoDataUrl ? [{ image: logoDataUrl, width: 160, margin: [0, 0, 0, 12] }] : []),
    {
      text: content.date
        ? new Date(content.date).toLocaleDateString("de-DE")
        : new Date().toLocaleDateString("de-DE"),
      margin: [0, 0, 0, 20],
      alignment: "right",
    },
    {
      text: content.subject ? content.subject : "",
      style: "subject",
      margin: [0, 0, 0, 10],
    },
    {
      text: salutationLine,
      bold: true,
      margin: [0, 0, 0, 10],
    },
    {
      text: content.content,
      margin: [0, 0, 0, 20],
      lineHeight: 1.5,
    },
    {
      text: content.closing || "Mit freundlichen Grüßen",
      margin: [0, 20, 0, 5],
    },
  ];

  const docDefinition: TDocumentDefinitions = {
    pageSize: "A4",
    content: docContent,
    styles: {
      subject: { fontSize: 14, bold: true },
    },
  };

  return new Promise<Buffer>((resolve) => {
    const doc = (pdfMake as any).createPdf(docDefinition);
    doc.getBuffer((buf: Buffer) => resolve(buf));
  });
}

export function renderSalutationLine(
  salutation: string | null | undefined,
  firstName: string,
  lastName: string
): string {
  return buildSalutationLine(salutation as any, firstName, lastName);
}
