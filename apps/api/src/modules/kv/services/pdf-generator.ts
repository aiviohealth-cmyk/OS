// @ts-nocheck
import PdfPrinter from "pdfmake";
import type { Content, TDocumentDefinitions } from "pdfmake/interfaces.js";
import { getLogoDataUrl } from "../../../assets/logo.js";

// pdfmake requires font descriptors; using built-in Roboto via the standard path
const fonts = {
  Roboto: {
    normal: "node_modules/pdfmake/build/vfs_fonts.js",
    bold: "node_modules/pdfmake/build/vfs_fonts.js",
    italics: "node_modules/pdfmake/build/vfs_fonts.js",
    bolditalics: "node_modules/pdfmake/build/vfs_fonts.js",
  },
};

const printer = new PdfPrinter(fonts);

function euros(cents: number): string {
  return `${(cents / 100).toFixed(2)} €`;
}

export class PdfGeneratorService {
  constructor(private tenantId: string) {}

  private logoBlock(): any[] {
    const url = getLogoDataUrl();
    return url ? [{ image: url, width: 160, margin: [0, 0, 0, 12] }] : [];
  }

  async generateEstimatePdf(estimate: any): Promise<Buffer> {
    const docDef: TDocumentDefinitions = {
      content: [
        ...this.logoBlock(),
        { text: "Kostenvoranschlag", style: "header" },
        { text: `KV-Nummer: ${estimate.estimateNumber}` },
        { text: `Gültig: ${estimate.validFrom} – ${estimate.validTo}` },
        { text: `Status: ${estimate.status}` },
        { text: " " },
        ...(estimate.items?.length
          ? [
              { text: "Leistungspositionen", style: "sectionHeader" },
              {
                table: {
                  headerRows: 1,
                  widths: ["*", "auto", "auto", "auto"],
                  body: [
                    ["Leistung", "Häufigkeit", "Menge", "Preis"],
                    ...estimate.items.map((item: any) => [
                      item.description,
                      item.frequency,
                      String(item.unitsPerPeriod),
                      euros(item.priceCents),
                    ]),
                  ],
                },
              },
              { text: " " },
              {
                text: `Gesamtbetrag: ${euros(estimate.totalCents)}`,
                alignment: "right",
                bold: true,
              },
            ]
          : []),
        { text: " " },
        { text: " " },
        { text: "Unterschrift Patient / Gesetzlicher Betreuer:" },
        {
          canvas: [
            { type: "line", x1: 0, y1: 0, x2: 200, y2: 0, lineWidth: 1 },
          ],
        },
        { text: " " },
        { text: `Datum: ${estimate.validFrom}` },
      ],
      styles: {
        header: {
          fontSize: 20,
          bold: true,
          margin: [0, 0, 0, 10],
          alignment: "center",
        },
        sectionHeader: { fontSize: 14, bold: true, margin: [0, 10, 0, 4] },
      },
      defaultStyle: { font: "Roboto", fontSize: 11 },
    };

    return this.pdfToBuffer(docDef);
  }

  async generatePflegevertragPdf(
    contract: any,
    annexesContent?: Content[],
  ): Promise<Buffer> {
    const contractContent: Content[] = [
      ...this.logoBlock(),
      { text: "Pflegevertrag", style: "header" },
      {
        text: "gemäß § 120 SGB XI",
        alignment: "center",
        margin: [0, 0, 0, 10],
      },
      { text: `Vertragsnummer: ${contract.contractNumber}` },
      { text: `Gültig ab: ${contract.validFrom}` },
      ...(contract.validTo
        ? [{ text: `Gültig bis: ${contract.validTo}` }]
        : []),
      { text: " " },
      ...(contract.careGoals
        ? [
            { text: "Pflegeziele", style: "sectionHeader" },
            { text: contract.careGoals, margin: [10, 0, 0, 0] },
          ]
        : []),
      ...(contract.leistungen?.length
        ? [
            { text: "Vereinbarte Leistungen", style: "sectionHeader" },
            {
              table: {
                headerRows: 1,
                widths: ["*", "auto", "auto", "auto"],
                body: [
                  ["Leistung", "Häufigkeit", "Menge", "Preis"],
                  ...contract.leistungen.map((l: any) => [
                    l.description,
                    l.frequency,
                    String(l.unitsPerPeriod),
                    euros(l.priceCents),
                  ]),
                ],
              },
            },
          ]
        : []),
      ...(contract.paymentTerms
        ? [
            { text: "Zahlungsbedingungen", style: "sectionHeader" },
            { text: contract.paymentTerms, margin: [10, 0, 0, 0] },
          ]
        : []),
      { text: " " },
      { text: " " },
      { text: "Unterschrift Patient / Gesetzlicher Betreuer:" },
      {
        canvas: [{ type: "line", x1: 0, y1: 0, x2: 200, y2: 0, lineWidth: 1 }],
      },
      { text: " " },
      { text: "Unterschrift Pflegekraft / Pflegedienstleitung:" },
      {
        canvas: [{ type: "line", x1: 0, y1: 0, x2: 200, y2: 0, lineWidth: 1 }],
      },
    ];

    // Append annexes as separate pages when provided
    if (annexesContent?.length) {
      contractContent.push({ text: "", pageBreak: "before" } as Content);
      contractContent.push(...annexesContent);
    }

    const docDef: TDocumentDefinitions = {
      content: contractContent,
      styles: {
        header: {
          fontSize: 20,
          bold: true,
          margin: [0, 0, 0, 4],
          alignment: "center",
        },
        sectionHeader: { fontSize: 13, bold: true, margin: [0, 10, 0, 4] },
        // Annex styles (used when annexes are appended)
        annexTitle: {
          fontSize: 16,
          bold: true,
          margin: [0, 0, 0, 2],
          alignment: "center",
        },
        annexSubtitle: {
          fontSize: 12,
          italics: true,
          margin: [0, 0, 0, 6],
          alignment: "center",
        },
        providerName: { fontSize: 11, bold: true, margin: [0, 6, 0, 2] },
        providerAddress: { fontSize: 10, margin: [0, 0, 0, 4] },
        legalReview: { fontSize: 9, color: "#cc4400", italics: true },
      },
      defaultStyle: { font: "Roboto", fontSize: 11 },
    };

    return this.pdfToBuffer(docDef);
  }

  async generateLeistungsnachweisPdf(ln: any): Promise<Buffer> {
    const docDef: TDocumentDefinitions = {
      content: [
        ...this.logoBlock(),
        { text: "Leistungsnachweis", style: "header" },
        { text: `Datum: ${ln.serviceDate}` },
        { text: `Status: ${ln.status}` },
        { text: " " },
        ...(ln.items?.length
          ? [
              { text: "Erbrachte Leistungen", style: "sectionHeader" },
              {
                table: {
                  headerRows: 1,
                  widths: ["*", "auto", "auto"],
                  body: [
                    ["Leistung", "Menge", "Uhrzeit"],
                    ...ln.items.map((item: any) => [
                      item.description,
                      String(item.quantity),
                      new Date(item.performedAt).toLocaleTimeString("de-DE", {
                        hour: "2-digit",
                        minute: "2-digit",
                      }),
                    ]),
                  ],
                },
              },
            ]
          : []),
        { text: " " },
        { text: " " },
        { text: "Unterschrift Pflegekraft:" },
        {
          canvas: [
            { type: "line", x1: 0, y1: 0, x2: 200, y2: 0, lineWidth: 1 },
          ],
        },
      ],
      styles: {
        header: {
          fontSize: 20,
          bold: true,
          margin: [0, 0, 0, 10],
          alignment: "center",
        },
        sectionHeader: { fontSize: 13, bold: true, margin: [0, 10, 0, 4] },
      },
      defaultStyle: { font: "Roboto", fontSize: 11 },
    };

    return this.pdfToBuffer(docDef);
  }

  private pdfToBuffer(docDef: TDocumentDefinitions): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      const pdfDoc = printer.createPdfKitDocument(docDef);
      const chunks: Buffer[] = [];
      pdfDoc.on("data", (chunk: Buffer) => chunks.push(chunk));
      pdfDoc.on("end", () => resolve(Buffer.concat(chunks)));
      pdfDoc.on("error", reject);
      pdfDoc.end();
    });
  }
}
