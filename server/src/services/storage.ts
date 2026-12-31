import { randomUUID } from 'node:crypto';
import { mkdir, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { v2 as cloudinary, type UploadApiResponse } from 'cloudinary';
import { cloudinaryReady, env } from '../config/environment.js';
import { HttpError } from '../utils/http.js';

export const UPLOAD_DIR = path.resolve('uploads');

if (cloudinaryReady) {
  cloudinary.config({ cloud_name: env.CLOUDINARY_CLOUD_NAME, api_key: env.CLOUDINARY_API_KEY, api_secret: env.CLOUDINARY_API_SECRET, secure: true });
}

type Kind = { ext: string; type: 'image' | 'video' };

/** Decides the type from the file's own bytes. The name and MIME type sent by the browser are not trusted. SVG is refused: it can carry scripts. */
export function sniff(b: Buffer): Kind | null {
  const ascii = (from: number, to: number) => b.subarray(from, to).toString('latin1');
  if (b.length < 16) return null;
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return { ext: 'jpg', type: 'image' };
  if (ascii(1, 4) === 'PNG' && b[0] === 0x89) return { ext: 'png', type: 'image' };
  if (ascii(0, 4) === 'RIFF' && ascii(8, 12) === 'WEBP') return { ext: 'webp', type: 'image' };
  if (ascii(4, 8) === 'ftyp') {
    const brand = ascii(8, 12);
    if (brand === 'avif' || brand === 'avis') return { ext: 'avif', type: 'image' };
    if (/^(isom|iso\d|mp4\d|avc1|M4V |MSNV|dash)$/.test(brand)) return { ext: 'mp4', type: 'video' };
  }
  if (b.readUInt32BE(0) === 0x1a45dfa3) return { ext: 'webm', type: 'video' };
  return null;
}

export const MAX_IMAGE = 12 * 1024 * 1024;
export const MAX_VIDEO = 80 * 1024 * 1024;

export async function saveFile(buffer: Buffer) {
  const kind = sniff(buffer);
  if (!kind) throw new HttpError(415, 'Use a JPG, PNG, WebP, AVIF, MP4 or WebM file', 'UNSUPPORTED_MEDIA');
  if (kind.type === 'image' && buffer.length > MAX_IMAGE) throw new HttpError(413, 'Images can be up to 12 MB', 'UPLOAD');

  if (cloudinaryReady) {
    const r = await new Promise<UploadApiResponse>((resolve, reject) =>
      cloudinary.uploader.upload_stream({ folder: 'sagar-kunj', resource_type: kind.type }, (e, res) => (res ? resolve(res) : reject(e))).end(buffer));
    const thumbnailUrl = kind.type === 'video'
      ? cloudinary.url(r.public_id, { resource_type: 'video', format: 'jpg', width: 1200, crop: 'limit' })
      : cloudinary.url(r.public_id, { width: 900, crop: 'limit', fetch_format: 'auto', quality: 'auto' });
    return { secureUrl: r.secure_url, thumbnailUrl, providerAssetId: r.public_id, mediaType: kind.type };
  }
  await mkdir(UPLOAD_DIR, { recursive: true });
  const name = `${randomUUID()}.${kind.ext}`;
  await writeFile(path.join(UPLOAD_DIR, name), buffer);
  return { secureUrl: `/uploads/${name}`, thumbnailUrl: kind.type === 'image' ? `/uploads/${name}` : '', providerAssetId: `local:${name}`, mediaType: kind.type };
}

export async function deleteFile(assetId: string, mediaType: string) {
  if (assetId.startsWith('local:')) {
    await unlink(path.join(UPLOAD_DIR, path.basename(assetId.slice(6)))).catch((e: NodeJS.ErrnoException) => { if (e.code !== 'ENOENT') throw e; });
  } else if (cloudinaryReady) {
    await cloudinary.uploader.destroy(assetId, { resource_type: mediaType, invalidate: true });
  } else throw new HttpError(503, 'Media storage is not configured', 'STORAGE');
}
