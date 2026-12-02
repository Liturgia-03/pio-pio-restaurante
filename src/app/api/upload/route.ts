import { NextResponse } from "next/server";
import { uploadImage, detectImageMime } from "@/lib/storage";
import { getSessionUser } from "@/lib/auth";

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export async function POST(request: Request) {
  try {
    const session = await getSessionUser();
    if (!session || (session.role !== "ADMIN" && session.role !== "SUPER_ADMIN")) {
      return NextResponse.json(
        { success: false, data: null, message: "No autorizado para subir imágenes" },
        { status: 401 }
      );
    }

    const formData = await request.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      return NextResponse.json(
        { success: false, data: null, message: "No se proporcionó ningún archivo" },
        { status: 400 }
      );
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      return NextResponse.json(
        {
          success: false,
          data: null,
          message: "La imagen supera el tamaño máximo permitido de 5 MB",
        },
        { status: 413 }
      );
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    if (buffer.length > MAX_FILE_SIZE_BYTES) {
      return NextResponse.json(
        {
          success: false,
          data: null,
          message: "La imagen supera el tamaño máximo permitido de 5 MB",
        },
        { status: 413 }
      );
    }

    // Validar tipo de imagen real mediante magic bytes (no confiar solo en header MIME)
    const detectedMime = detectImageMime(buffer);
    const validTypes = ["image/jpeg", "image/png", "image/webp", "image/avif"];
    if (!detectedMime || !validTypes.includes(detectedMime)) {
      return NextResponse.json(
        {
          success: false,
          data: null,
          message: "Archivo no válido. Utilice una imagen real JPG, PNG, WebP o AVIF",
        },
        { status: 400 }
      );
    }

    // Subir mediante el adaptador de almacenamiento (Cloudinary en prod / local fallback)
    const result = await uploadImage(buffer, file.name, detectedMime);

    return NextResponse.json({
      success: true,
      data: {
        url: result.url,
        publicId: result.publicId,
        provider: result.provider,
      },
      message:
        result.provider === "cloudinary"
          ? "Imagen optimizada y guardada en Cloudinary"
          : result.provider === "base64"
            ? "Imagen optimizada en Base64 (Serverless)"
            : "Imagen guardada localmente",
      error: null,
    });
  } catch (error) {
    console.error("Error al subir imagen:", error);
    return NextResponse.json(
      {
        success: false,
        data: null,
        message: "Error al procesar y subir la imagen",
        error: "Upload failed",
      },
      { status: 500 }
    );
  }
}
