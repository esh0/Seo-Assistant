import sharp from "sharp";

const DEFAULT_MAX_LONG_EDGE = 1536;
const JPEG_QUALITY = 82;

export type CompressedImage = {
  buffer: Buffer;
  mime: "image/jpeg";
  base64: string;
};

export async function compressForAI(
  input: Buffer,
  maxLongEdge = DEFAULT_MAX_LONG_EDGE
): Promise<CompressedImage> {
  const img = sharp(input);
  const meta = await img.metadata();
  const w = meta.width ?? 0;
  const h = meta.height ?? 0;
  if (!w || !h) {
    throw new Error("Nie można odczytać wymiarów obrazu");
  }
  const longEdge = Math.max(w, h);
  let pipeline = img;
  if (longEdge > maxLongEdge) {
    const scale = maxLongEdge / longEdge;
    const nw = Math.round(w * scale);
    const nh = Math.round(h * scale);
    pipeline = img.resize(nw, nh, { fit: "inside" });
  }
  const buffer = await pipeline.jpeg({ quality: JPEG_QUALITY, mozjpeg: true }).toBuffer();
  return {
    buffer,
    mime: "image/jpeg",
    base64: buffer.toString("base64"),
  };
}
