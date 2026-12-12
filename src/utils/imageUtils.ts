import { SCHOOL_CONTENT_LIMITS } from './tppkLogic';

const ALLOWED_IMAGE_MIME = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
]);

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Gagal membaca berkas gambar.'));
      }
    };
    reader.onerror = () => reject(new Error('Gagal membaca berkas gambar.'));
    reader.readAsDataURL(file);
  });
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Berkas gambar tidak dapat dimuat.'));
    img.src = src;
  });
}

/**
 * Compresses an uploaded image file via HTML5 canvas into a compact JPEG data URL
 * so it complies with Firestore document size limits and security rules.
 */
export async function compressImageFileToDataUrl(
  file: File,
  maxDimension = 900
): Promise<string> {
  if (!ALLOWED_IMAGE_MIME.has(file.type.toLowerCase())) {
    throw new Error(
      'Format gambar tidak didukung. Gunakan file JPG, PNG, atau WebP.'
    );
  }

  const rawDataUrl = await readFileAsDataUrl(file);
  const img = await loadImage(rawDataUrl);

  const scale = Math.min(
    1,
    maxDimension / Math.max(img.width || 1, img.height || 1)
  );
  const targetWidth = Math.max(1, Math.round(img.width * scale));
  const targetHeight = Math.max(1, Math.round(img.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = targetHeight;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Peramban tidak mendukung pemrosesan gambar kanvas.');
  }

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, targetWidth, targetHeight);
  ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

  const maxChars = Math.min(220000, SCHOOL_CONTENT_LIMITS.photoUrlMax);
  for (const quality of [0.82, 0.7, 0.56, 0.42]) {
    const candidate = canvas.toDataURL('image/jpeg', quality);
    if (candidate.length <= maxChars) {
      return candidate;
    }
  }

  throw new Error(
    'Ukuran gambar terlalu besar setelah dikompresi. Pilih gambar dengan resolusi lebih kecil.'
  );
}
