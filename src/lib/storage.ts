import { v2 as cloudinary } from "cloudinary";

// Configuración de Cloudinary si las credenciales existen en variables de entorno
const isCloudinaryConfigured = Boolean(
  process.env.CLOUDINARY_CLOUD_NAME &&
  process.env.CLOUDINARY_API_KEY &&
  process.env.CLOUDINARY_API_SECRET
);

if (isCloudinaryConfigured) {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true,
  });
}

export interface UploadResult {
  url: string;
  publicId?: string;
  provider: "cloudinary" | "base64" | "local";
}

const MIME_TO_EXTENSION: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/avif": ".avif",
};

/**
 * Detecta el tipo MIME real inspeccionando los magic bytes del buffer (no confía en headers del cliente).
 */
export function detectImageMime(buffer: Buffer): string | null {
  if (buffer.length < 12) return null;

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return "image/jpeg";
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return "image/png";
  }

  // WebP: RIFF....WEBP
  if (
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return "image/webp";
  }

  // AVIF: ....ftypavif o ....ftypavis
  if (buffer.subarray(4, 8).toString("ascii") === "ftyp") {
    const brand = buffer.subarray(8, 12).toString("ascii");
    if (brand === "avif" || brand === "avis") {
      return "image/avif";
    }
  }

  return null;
}

/**
 * Sube una imagen procesando según el entorno:
 * 1. Cloudinary: Si están configuradas las credenciales (Cloudinary SDK con WebP y max 800px).
 * 2. Fallback Serverless Seguro (Producción sin Cloudinary): Codifica a Base64 Data URI para NUNCA escribir
 *    en el sistema de archivos de solo lectura y prevenir el error EROFS.
 * 3. Fallback Local (Desarrollo): Guarda en /public/uploads utilizando dynamic import de fs/promises.
 */
export async function uploadImage(
  buffer: Buffer,
  _originalFilename: string,
  mimeType: string = "image/webp"
): Promise<UploadResult> {
  const detectedMime = detectImageMime(buffer);
  if (!detectedMime) {
    throw new Error("El archivo no corresponde a una imagen válida (JPG, PNG, WebP o AVIF)");
  }

  const safeMime = MIME_TO_EXTENSION[detectedMime] ? detectedMime : mimeType;
  const safeExt = MIME_TO_EXTENSION[safeMime] || ".webp";

  // 1. Camino Cloudinary (Recomendado en Producción)
  if (isCloudinaryConfigured) {
    return new Promise((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          folder: "pio-pio-menu",
          format: "webp",
          transformation: [
            { width: 800, crop: "limit" }, // Redimensiona fotos pesadas de 8MB a max 800px
            { quality: "auto" },           // Compresión visual óptima
          ],
        },
        (error, result) => {
          if (error || !result) {
            return reject(error || new Error("Error al subir a Cloudinary"));
          }
          resolve({
            url: result.secure_url,
            publicId: result.public_id,
            provider: "cloudinary",
          });
        }
      );

      uploadStream.end(buffer);
    });
  }

  // 2. Fallback de Producción sin Cloudinary (Serverless-Safe: Cero escrituras a disco, previene EROFS)
  if (process.env.NODE_ENV === "production") {
    const base64 = buffer.toString("base64");
    const dataUri = `data:${safeMime};base64,${base64}`;
    return {
      url: dataUri,
      publicId: `datauri-${Date.now()}`,
      provider: "base64",
    };
  }

  // 3. Fallback en Desarrollo Local (Condicionado estrictamente a NODE_ENV !== "production")
  const { writeFile, mkdir } = await import("fs/promises");
  const path = await import("path");

  const uploadDir = path.join(process.cwd(), "public", "uploads");
  await mkdir(uploadDir, { recursive: true });

  const uniqueName = `dish-${Date.now()}-${Math.random().toString(36).substring(2, 7)}${safeExt}`;
  const filePath = path.join(uploadDir, uniqueName);

  await writeFile(filePath, buffer);

  return {
    url: `/uploads/${uniqueName}`,
    publicId: uniqueName,
    provider: "local",
  };
}
