export type ExifFix = {
  lat?: number;
  lon?: number;
  heading?: number;
  date?: string;
};

function readAscii(view: DataView, offset: number, length: number) {
  let text = "";
  for (let i = 0; i < length; i += 1) {
    const code = view.getUint8(offset + i);
    if (!code) break;
    text += String.fromCharCode(code);
  }
  return text.trim();
}

function rational(view: DataView, offset: number, little: boolean) {
  const num = view.getUint32(offset, little);
  const den = view.getUint32(offset + 4, little);
  return den ? num / den : 0;
}

function dms(view: DataView, offset: number, little: boolean) {
  return rational(view, offset, little) + rational(view, offset + 8, little) / 60 + rational(view, offset + 16, little) / 3600;
}

export function readJpegExif(buffer: ArrayBuffer): ExifFix {
  const view = new DataView(buffer);
  if (view.byteLength < 4 || view.getUint16(0) !== 0xffd8) return {};
  let offset = 2;
  while (offset + 4 < view.byteLength) {
    if (view.getUint8(offset) !== 0xff) break;
    const marker = view.getUint8(offset + 1);
    const size = view.getUint16(offset + 2);
    if (marker === 0xe1) {
      const start = offset + 4;
      if (readAscii(view, start, 4) !== "Exif") return {};
      return parseTiff(view, start + 6);
    }
    if (marker === 0xda) break;
    offset += 2 + size;
  }
  return {};
}

function parseTiff(view: DataView, tiff: number): ExifFix {
  const little = view.getUint16(tiff) === 0x4949;
  const ifd = tiff + view.getUint32(tiff + 4, little);
  const fix: ExifFix = {};
  let gpsIfd = 0;
  let exifIfd = 0;
  const count = view.getUint16(ifd, little);
  for (let i = 0; i < count; i += 1) {
    const entry = ifd + 2 + i * 12;
    const tag = view.getUint16(entry, little);
    const value = view.getUint32(entry + 8, little);
    if (tag === 0x8769) exifIfd = tiff + value;
    if (tag === 0x8825) gpsIfd = tiff + value;
  }
  if (exifIfd) {
    const exifCount = view.getUint16(exifIfd, little);
    for (let i = 0; i < exifCount; i += 1) {
      const entry = exifIfd + 2 + i * 12;
      const tag = view.getUint16(entry, little);
      if (tag === 0x9003 || tag === 0x9004) {
        const length = view.getUint32(entry + 4, little);
        const valueOffset = length > 4 ? tiff + view.getUint32(entry + 8, little) : entry + 8;
        const raw = readAscii(view, valueOffset, length);
        const match = raw.match(/^(\d{4}):(\d{2}):(\d{2})/);
        if (match) fix.date = `${match[1]}-${match[2]}-${match[3]}`;
      }
    }
  }
  if (!gpsIfd) return fix;
  const gpsCount = view.getUint16(gpsIfd, little);
  let latRef = "N";
  let lonRef = "E";
  let lat: number | undefined;
  let lon: number | undefined;
  for (let i = 0; i < gpsCount; i += 1) {
    const entry = gpsIfd + 2 + i * 12;
    const tag = view.getUint16(entry, little);
    const valueOffset = tiff + view.getUint32(entry + 8, little);
    if (tag === 1) latRef = readAscii(view, entry + 8, 2) || "N";
    if (tag === 3) lonRef = readAscii(view, entry + 8, 2) || "E";
    if (tag === 2) lat = dms(view, valueOffset, little);
    if (tag === 4) lon = dms(view, valueOffset, little);
    if (tag === 17) fix.heading = Math.round(rational(view, valueOffset, little));
  }
  if (lat !== undefined && lon !== undefined) {
    fix.lat = latRef.startsWith("S") ? -lat : lat;
    fix.lon = lonRef.startsWith("W") ? -lon : lon;
  }
  return fix;
}
