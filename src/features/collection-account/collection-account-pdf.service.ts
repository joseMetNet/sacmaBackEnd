import fs from "fs";
import os from "os";
import path from "path";
import crypto from "crypto";
import PDFDocument from "pdfkit";
import PizZip from "pizzip";
import { CollectionAccountPdfInput } from "./collection-account.interface";
import {
  formatCopAmount,
  formatPercentageDisplay,
  formatSpanishDate,
  numberToColombianPesosWords,
} from "./number-to-words";

const DOCX_TEMPLATE_FILENAME =
  "Cta de Cobro No. 063. AMARILO S.A.S. PALMA ROJA SUM CO-132091. 19 de Noviembre de 2026.docx";

export function buildCollectionAccountDownloadFileName(input: {
  consecutive: string;
  client?: string | null;
  project?: string | null;
  contract?: string | null;
}): string {
  const parts = [
    `Cta de Cobro No. ${(input.consecutive || "").trim()}`,
    (input.client || "").trim(),
    (input.project || "").trim(),
    (input.contract || "").trim(),
  ].filter((p) => p.length > 0);

  const raw = parts.join(" - ") || "Cuenta de Cobro";
  const sanitized = raw
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9 ._-]/g, "")
    .replace(/\s+/g, " ")
    .trim();

  return `${sanitized || "Cuenta de Cobro"}.pdf`;
}

export class CollectionAccountPdfService {
  private readonly templateRoot: string;

  constructor(templateRoot?: string) {
    this.templateRoot = templateRoot ?? path.resolve(process.cwd(), "template");
  }

  private resolveImageBuffer(assetName: "sacma-logo.png" | "sacma-signature.jpeg"): Buffer | null {
    const assetPath = path.join(this.templateRoot, "collection-account-assets", assetName);
    if (fs.existsSync(assetPath)) {
      return fs.readFileSync(assetPath);
    }

    const docxPath = path.join(this.templateRoot, DOCX_TEMPLATE_FILENAME);
    if (fs.existsSync(docxPath)) {
      try {
        const zip = new PizZip(fs.readFileSync(docxPath));
        const mediaEntry =
          assetName === "sacma-logo.png" ? "word/media/image2.png" : "word/media/image1.jpeg";
        const entry = zip.file(mediaEntry);
        if (entry) {
          return entry.asNodeBuffer();
        }
      } catch (err) {
        console.warn("Could not extract embedded image from DOCX template:", err);
      }
    }

    return null;
  }

  private drawHeader(
    doc: PDFKit.PDFDocument,
    leftMargin: number,
    rightMargin: number,
    logoBuffer: Buffer | null
  ): void {
    const pageWidth = doc.page.width;
    const headerTop = 44;

    doc
      .font("Helvetica-Bold")
      .fontSize(7.5)
      .fillColor("#111111")
      .text("• IMPERMEABILIZACION", leftMargin, headerTop + 14, { lineBreak: false })
      .text("• PISOS INDUSTRIALES", leftMargin, headerTop + 24, { lineBreak: false })
      .text("• REFORZAMIENTO ESTRUCTURAL", leftMargin, headerTop + 34, { lineBreak: false })
      .text("• CUBIERTAS VERDES Y JARDINES VERTICALES", leftMargin, headerTop + 44, {
        lineBreak: false,
      });

    if (logoBuffer) {
      doc.image(logoBuffer, pageWidth - rightMargin - 185, headerTop - 28, {
        width: 185,
      });
    }
  }

  private drawFooter(doc: PDFKit.PDFDocument, leftMargin: number): void {
    const footerY = 706;
    const dividerColor = "#E48959";
    const previousBottomMargin = doc.page.margins.bottom;
    doc.page.margins.bottom = 0;

    doc
      .save()
      .strokeColor(dividerColor)
      .lineWidth(1.6)
      .moveTo(214, footerY - 6)
      .lineTo(214, footerY + 26)
      .stroke()
      .moveTo(408, footerY - 6)
      .lineTo(408, footerY + 26)
      .stroke()
      .restore();

    doc
      .font("Helvetica")
      .fontSize(9)
      .fillColor("#333333")
      .text("Calle 70ª Bis No. 19-14", leftMargin, footerY, {
        width: 132,
        align: "center",
        lineBreak: false,
      })
      .text("Bogotá D.C - Colombia", leftMargin, footerY + 12, {
        width: 132,
        align: "center",
        lineBreak: false,
      });

    doc
      .font("Helvetica")
      .fontSize(9)
      .fillColor("#333333")
      .text("Cel.: 310 3287888", 224, footerY, {
        width: 174,
        align: "center",
        lineBreak: false,
      })
      .text("P.B.X. (+57 1) 7570650", 224, footerY + 12, {
        width: 174,
        align: "center",
        lineBreak: false,
      });

    doc
      .font("Helvetica")
      .fontSize(9)
      .fillColor("#1F5AA6")
      .text("info@sacma.com.co", 418, footerY, {
        width: 122,
        align: "center",
        underline: true,
        link: "mailto:info@sacma.com.co",
        lineBreak: false,
      })
      .text("www.sacma.com.co", 418, footerY + 12, {
        width: 122,
        align: "center",
        underline: true,
        link: "https://www.sacma.com.co",
        lineBreak: false,
      });

    doc.page.margins.bottom = previousBottomMargin;
  }

  async generatePdfToTempFile(input: CollectionAccountPdfInput): Promise<string> {
    const tempFilePath = path.join(os.tmpdir(), `collection-account-${crypto.randomUUID()}.pdf`);
    const buffer = await this.generatePdfBuffer(input);
    await fs.promises.writeFile(tempFilePath, buffer);
    return tempFilePath;
  }

  async generatePdfBuffer(input: CollectionAccountPdfInput): Promise<Buffer> {
    return new Promise<Buffer>((resolve, reject) => {
      const leftMargin = 72;
      const rightMargin = 72;
      const contentBottomLimit = 684; // Safe ceiling above footer (706)
      const logoBuffer = this.resolveImageBuffer("sacma-logo.png");
      const signatureBuffer = this.resolveImageBuffer("sacma-signature.jpeg");

      const doc = new PDFDocument({
        size: "LETTER",
        bufferPages: true,
        margins: { top: 126, bottom: 108, left: leftMargin, right: rightMargin },
        info: {
          Title: buildCollectionAccountDownloadFileName(input).replace(/\.pdf$/i, ""),
          Author: "SACMA Soluciones Arquitectónicas y Civiles de Mantenimiento S.A.S.",
        },
      });

      const chunks: Buffer[] = [];
      doc.on("data", (chunk: Buffer) => chunks.push(chunk));
      doc.on("end", () => resolve(Buffer.concat(chunks)));
      doc.on("error", reject);

      const pageWidth = doc.page.width; // 612
      const contentWidth = pageWidth - leftMargin - rightMargin; // 468

      // Automatically draw corporate header on any additional page created by long content
      doc.on("pageAdded", () => {
        this.drawHeader(doc, leftMargin, rightMargin, logoBuffer);
        doc.x = leftMargin;
        doc.y = 126;
      });

      // 1. HEADER (Page 1)
      this.drawHeader(doc, leftMargin, rightMargin, logoBuffer);

      // Prepare text fields
      const trimmedContract = (input.contract || "").trim();
      const projectClean = (input.project || "").trim();
      const clientDisplay = (input.client || "").trim();
      const nitDisplay = (input.nit || "").trim();
      const amountFormatted = formatCopAmount(input.advance);
      const amountWords = numberToColombianPesosWords(input.advance);
      const pctFormatted = formatPercentageDisplay(input.percentage);
      const conceptLabel = (input.conceptType || "").trim() || "anticipo";
      const itemNamesClean = (input.itemNames || "").trim();

      const bodyParts: string[] = [
        `La suma de ${amountFormatted} (${amountWords}) por concepto de ${conceptLabel}`,
      ];

      if (pctFormatted) {
        bodyParts.push(`del ${pctFormatted}%`);
      }

      if (trimmedContract) {
        bodyParts.push(`correspondiente al contrato No. ${trimmedContract}`);
      }

      if (itemNamesClean) {
        bodyParts.push(`con objeto ${itemNamesClean}`);
      }

      if (projectClean) {
        bodyParts.push(`en el proyecto ${projectClean}`);
      }

      const bodyParagraph = `${bodyParts.join(" ")}.`;

      // Measure body paragraph height to pick regular vs compact layout so typical 10-15 item contracts fit cleanly on 1 page
      doc.font("Helvetica").fontSize(10.5);
      const regularBodyHeight = doc.heightOfString(bodyParagraph, {
        width: contentWidth,
        align: "justify",
        lineGap: 2,
      });

      // Estimated Y after bank paragraph + closing block (~145pt) in regular layout starts body around y=378
      const regularProjectedEnd = 378 + regularBodyHeight + 16 + 34 + 22 + 146;
      const useCompact = regularProjectedEnd > contentBottomLimit;

      const bodyFontSize = useCompact ? 9.2 : 10.5;
      const bodyLineGap = useCompact ? 1.2 : 2;
      const dateTop = useCompact ? 116 : 134;

      // 2. DATE LINE
      let y = dateTop;
      const formattedDate = formatSpanishDate(input.date);
      doc
        .font("Helvetica")
        .fontSize(useCompact ? 10 : 10.5)
        .fillColor("#111111")
        .text(`Bogotá, D.C., ${formattedDate}`, leftMargin, y);

      // 3. RECIPIENT BLOCK (LEFT) + CONSECUTIVE (RIGHT)
      y += useCompact ? 20 : 32;
      const recipientFont = useCompact ? 10 : 10.5;
      const recipientStep = useCompact ? 13 : 14;

      doc.font("Helvetica").fontSize(recipientFont).text("Señores", leftMargin, y);
      doc
        .font("Helvetica")
        .fontSize(recipientFont)
        .text(`No. ${input.consecutive}`, leftMargin, y, {
          width: contentWidth,
          align: "right",
        });

      y += recipientStep;
      const clientUpper = clientDisplay.toUpperCase();
      doc.font("Helvetica-Bold").fontSize(recipientFont).text(clientUpper || "CLIENTE", leftMargin, y);

      if (trimmedContract) {
        y += recipientStep;
        doc.font("Helvetica").fontSize(recipientFont).text(`Contrato No. ${trimmedContract}`, leftMargin, y);
      }

      y += recipientStep;
      doc.font("Helvetica").fontSize(recipientFont).text(`Proyecto: ${projectClean}`, leftMargin, y);

      y += recipientStep;
      const cityLabel = (input.city || "").trim() || "Bogotá";
      doc.font("Helvetica").fontSize(recipientFont).text(cityLabel, leftMargin, y);

      // 4. CENTERED TITLE: CUENTA DE COBRO
      y += useCompact ? 22 : 34;
      doc
        .font("Helvetica-Bold")
        .fontSize(11)
        .text("CUENTA DE COBRO", leftMargin, y, {
          width: contentWidth,
          align: "center",
        });

      // 5. DEBTOR / CREDITOR CENTERED BLOCK
      y += useCompact ? 20 : 30;
      const clientWithDot =
        clientDisplay && !clientDisplay.endsWith(".") ? `${clientDisplay}.` : clientDisplay;
      const debtorLine = nitDisplay
        ? `${clientWithDot} Identificado con Nit ${nitDisplay}`
        : clientDisplay;

      doc.font("Helvetica").fontSize(recipientFont).text(debtorLine, leftMargin, y, {
        width: contentWidth,
        align: "center",
      });

      y += useCompact ? 18 : 24;
      doc.font("Helvetica").fontSize(recipientFont).text("DEBE A", leftMargin, y, {
        width: contentWidth,
        align: "center",
      });

      y += useCompact ? 18 : 24;
      doc
        .font("Helvetica")
        .fontSize(recipientFont)
        .text(
          "SACMA Soluciones Arquitectónicas y Civiles de Mantenimiento S.A.S. Identificado con Nit. 830.501.983-6",
          leftMargin,
          y,
          {
            width: contentWidth,
            align: "center",
            lineGap: useCompact ? 1.2 : 2,
          }
        );

      // 6. MAIN BODY PARAGRAPH (flows naturally across pages if extremely long)
      y = doc.y + (useCompact ? 12 : 18);
      doc
        .font("Helvetica")
        .fontSize(bodyFontSize)
        .fillColor("#111111")
        .text(bodyParagraph, leftMargin, y, {
          width: contentWidth,
          align: "justify",
          lineGap: bodyLineGap,
        });

      // 7. BANK INSTRUCTIONS PARAGRAPH
      const bankSpacing = useCompact ? 10 : 16;
      if (doc.y + bankSpacing + 32 > contentBottomLimit) {
        doc.addPage();
      } else {
        doc.y = doc.y + bankSpacing;
      }

      doc
        .font("Helvetica")
        .fontSize(bodyFontSize)
        .fillColor("#111111")
        .text(
          "Favor consignar en el banco Davivienda a la Cuenta Corriente No. 0058 6999 7220 a nombre de SACMA S.A.S. y enviar soporte al correo ",
          leftMargin,
          doc.y,
          {
            width: contentWidth,
            align: "justify",
            lineGap: bodyLineGap,
            continued: true,
          }
        )
        .fillColor("#1F5AA6")
        .text("info@sacma.com.co", {
          underline: true,
          link: "mailto:info@sacma.com.co",
          continued: true,
        })
        .fillColor("#111111")
        .text(".", { underline: false, link: null });

      // 8. CLOSING & SIGNATURE BLOCK (kept together as an indivisible unit so it NEVER splits line-by-line!)
      const sigHeight = useCompact ? 44 : 52;
      const lineStep = useCompact ? 11 : 12;
      const closingGap = useCompact ? 14 : 24;
      const totalClosingHeight = 16 + sigHeight + 8 + lineStep * 6;

      let closingY = doc.y + closingGap;
      if (!useCompact && closingY < 505 && 505 + totalClosingHeight <= contentBottomLimit) {
        closingY = 505;
      }

      // If the entire signature + contractor block does not fit above the footer, move the whole block cleanly to a new page
      if (closingY + totalClosingHeight > contentBottomLimit) {
        doc.addPage();
        closingY = 136;
      }

      doc
        .font("Helvetica")
        .fontSize(recipientFont)
        .fillColor("#111111")
        .text("Cordialmente,", leftMargin, closingY, { lineBreak: false });

      const sigY = closingY + 16;
      if (signatureBuffer) {
        doc.image(signatureBuffer, leftMargin - 4, sigY, {
          fit: [115, sigHeight],
        });
      }

      const signerY = sigY + sigHeight + 4;
      const signerFontSize = useCompact ? 9 : 9.5;
      doc
        .font("Helvetica-Bold")
        .fontSize(signerFontSize)
        .fillColor("#111111")
        .text("EL CONTRATISTA", leftMargin, signerY, { lineBreak: false })
        .text("SACMA SOLUCIONES ARQUITECTONICAS Y CIVILES", leftMargin, signerY + lineStep, {
          lineBreak: false,
        })
        .text("DE MANTENIMIENTO S.A.S", leftMargin, signerY + lineStep * 2, {
          lineBreak: false,
        })
        .text("RICARDO ANDRES AKLE ALVAREZ", leftMargin, signerY + lineStep * 3, {
          lineBreak: false,
        })
        .font("Helvetica")
        .text("C.C. No. 79.721.570 de Bogotá", leftMargin, signerY + lineStep * 4, {
          lineBreak: false,
        })
        .text("NIT. 830.501.983-6", leftMargin, signerY + lineStep * 5, {
          lineBreak: false,
        });

      // 9. STAMP FOOTER ON EVERY GENERATED PAGE
      const range = doc.bufferedPageRange();
      for (let i = range.start; i < range.start + range.count; i++) {
        doc.switchToPage(i);
        this.drawFooter(doc, leftMargin);
      }

      doc.end();
    });
  }
}
