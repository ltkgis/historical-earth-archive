export type SheetSize = "letter" | "tabloid";
export type SheetOrientation = "portrait" | "landscape";

const INCHES: Record<SheetSize, [number, number]> = {
  letter: [8.5, 11],
  tabloid: [11, 17],
};

export function sheetPixels(size: SheetSize, orientation: SheetOrientation, dpi = 120) {
  const [shortSide, longSide] = INCHES[size];
  const widthIn = orientation === "portrait" ? shortSide : longSide;
  const heightIn = orientation === "portrait" ? longSide : shortSide;
  return { width: Math.round(widthIn * dpi), height: Math.round(heightIn * dpi), dpi };
}

function pdfEscape(text: string) {
  return text.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
}

export function jpegPdf(jpeg: Uint8Array, widthPx: number, heightPx: number, dpi: number, title: string): Blob {
  const widthPt = (widthPx / dpi) * 72;
  const heightPt = (heightPx / dpi) * 72;
  const encoder = new TextEncoder();
  const chunks: Uint8Array[] = [];
  const offsets: number[] = [];
  let length = 0;
  const push = (part: string | Uint8Array) => {
    const bytes = typeof part === "string" ? encoder.encode(part) : part;
    chunks.push(bytes);
    length += bytes.length;
  };
  const mark = () => offsets.push(length);
  push("%PDF-1.4\n");
  mark();
  push("1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj\n");
  mark();
  push("2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj\n");
  mark();
  push(`3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 ${widthPt.toFixed(2)} ${heightPt.toFixed(2)}] /Contents 4 0 R /Resources << /XObject << /Im0 5 0 R >> >> >> endobj\n`);
  const content = `q ${widthPt.toFixed(2)} 0 0 ${heightPt.toFixed(2)} 0 0 cm /Im0 Do Q\n`;
  mark();
  push(`4 0 obj << /Length ${content.length} >> stream\n${content}endstream endobj\n`);
  mark();
  push(`5 0 obj << /Type /XObject /Subtype /Image /Width ${widthPx} /Height ${heightPx} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >> stream\n`);
  push(jpeg);
  push("\nendstream endobj\n");
  const xref = length;
  push(`xref\n0 6\n0000000000 65535 f \n${offsets.map((offset) => `${String(offset).padStart(10, "0")} 00000 n \n`).join("")}`);
  push(`trailer << /Size 6 /Root 1 0 R /Info << /Title (${pdfEscape(title)}) >> >>\nstartxref\n${xref}\n%%EOF`);
  return new Blob(chunks as BlobPart[], { type: "application/pdf" });
}
