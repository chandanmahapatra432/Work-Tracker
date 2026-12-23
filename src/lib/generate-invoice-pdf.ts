import PDFDocument from "pdfkit";
import QRCode from "qrcode";
import { getPaymentInfo, upiPaymentLink } from "./payment-info";
import type { Client, Invoice, InvoiceItem, Video } from "@/db/schema";
import { BUSINESS_INFO } from "./business-info";
import { billToLines } from "./bill-to";

type InvoiceData = Invoice & { client: Client; videos: Video[]; items: InvoiceItem[] };

const COLUMNS = [
  { key: "name", label: "Video", x: 50, width: 290 },
  { key: "date", label: "Date", x: 370, width: 90 },
  { key: "price", label: "Price", x: 460, width: 90 },
] as const;

// The built-in PDF fonts have no rupee glyph, so amounts print as "5,000/-".
function formatAmount(amount: number): string {
  const text = new Intl.NumberFormat("en-IN", {
    minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(amount);
  return `${text}/-`;
}

export async function generateInvoicePdf(invoice: InvoiceData): Promise<Buffer> {
  const payment = getPaymentInfo();
  const qr = payment?.upiId
    ? await QRCode.toBuffer(upiPaymentLink(payment.upiId, BUSINESS_INFO.name, invoice.invoiceNumber), {
        errorCorrectionLevel: "M",
        margin: 1,
        width: 300,
      })
    : null;

  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: "A4", margin: 50 });
    const chunks: Buffer[] = [];
    doc.on("data", (chunk) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    doc
      .fontSize(20)
      .font("Helvetica-Bold")
      .text("INVOICE", 400, 50, { width: 160, align: "right" });
    doc
      .fontSize(10)
      .font("Helvetica")
      .text(invoice.invoiceNumber, 400, 75, { width: 160, align: "right" })
      .text(`Issued ${invoice.issueDate}`, 400, 90, { width: 160, align: "right" });

    doc.moveDown(3);
    const infoTop = 130;

    doc.fontSize(10).font("Helvetica-Bold").text("From", 50, infoTop);
    doc
      .font("Helvetica")
      .text(BUSINESS_INFO.name, 50, infoTop + 15)
      .text(BUSINESS_INFO.email, 50, infoTop + 30);

    doc.font("Helvetica-Bold").text("Bill to", 300, infoTop);
    doc.font("Helvetica");
    let billToY = infoTop + 15;
    for (const line of billToLines(invoice, invoice.client)) {
      doc.text(line, 300, billToY, { width: 250 });
      billToY = doc.y + 2;
    }

    // Push the rest of the page down if a long "Bill to" runs past the default spot.
    const periodY = Math.max(210, billToY + 12);
    doc
      .fontSize(10)
      .font("Helvetica")
      .text(`Billing period: ${invoice.periodStart} to ${invoice.periodEnd}`, 50, periodY);

    let y = periodY + 35;
    doc.font("Helvetica-Bold");
    for (const col of COLUMNS) {
      doc.text(col.label, col.x, y, { width: col.width, align: col.key === "price" ? "right" : "left" });
    }
    y += 18;
    doc.moveTo(50, y).lineTo(550, y).strokeColor("#cccccc").stroke();
    y += 8;

    doc.font("Helvetica");
    for (const video of invoice.videos) {
      if (y > 720) {
        doc.addPage();
        y = 50;
      }
      doc.text(video.name, COLUMNS[0].x, y, { width: COLUMNS[0].width });
      doc.text(video.date, COLUMNS[1].x, y, { width: COLUMNS[1].width });
      doc.text(formatAmount(video.price), COLUMNS[2].x, y, { width: COLUMNS[2].width, align: "right" });
      y += 20;
    }

    for (const item of invoice.items) {
      const descriptionWidth = COLUMNS[2].x - COLUMNS[0].x - 10;
      const rowHeight = Math.max(20, doc.heightOfString(item.description, { width: descriptionWidth }) + 6);
      if (y + rowHeight > 760) {
        doc.addPage();
        y = 50;
      }
      doc.text(item.description, COLUMNS[0].x, y, { width: descriptionWidth });
      doc.text(formatAmount(item.amount), COLUMNS[2].x, y, { width: COLUMNS[2].width, align: "right" });
      y += rowHeight;
    }

    y += 10;
    doc.moveTo(350, y).lineTo(550, y).strokeColor("#cccccc").stroke();
    y += 10;
    doc
      .font("Helvetica-Bold")
      .fontSize(12)
      .text("Total", 370, y, { width: 90 })
      .text(formatAmount(invoice.subtotal), 460, y, { width: 90, align: "right" });

    let belowY = y + 40;

    if (payment) {
      const rows: [string, string | null][] = [
        ["Account name", payment.bankName || payment.accountNumber || payment.ifsc ? BUSINESS_INFO.name : null],
        ["Bank", payment.bankName],
        ["A/C no.", payment.accountNumber],
        ["IFSC", payment.ifsc],
        ["UPI ID", payment.upiId],
      ];
      const lines = rows.filter((r): r is [string, string] => !!r[1]);
      const blockHeight = Math.max(16 + lines.length * 15, qr ? 108 : 0);

      if (belowY + blockHeight > 780) {
        doc.addPage();
        belowY = 50;
      }

      doc.fontSize(10).font("Helvetica-Bold").fillColor("#000000").text("Payment details", 50, belowY);
      doc.font("Helvetica");
      let lineY = belowY + 16;
      for (const [label, value] of lines) {
        doc.text(`${label}: ${value}`, 50, lineY, { width: 340 });
        lineY += 15;
      }

      if (qr) {
        doc.image(qr, 460, belowY, { width: 90 });
        doc
          .fontSize(8)
          .font("Helvetica")
          .fillColor("#666666")
          .text("Scan to pay (UPI)", 440, belowY + 94, { width: 130, align: "center" });
      }

      belowY += blockHeight + 20;
    }

    if (invoice.notes) {
      doc
        .fontSize(9)
        .font("Helvetica")
        .fillColor("#666666")
        .text(invoice.notes, 50, belowY, { width: 500 });
    }

    doc.end();
  });
}
