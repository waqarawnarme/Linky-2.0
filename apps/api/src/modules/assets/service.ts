import { assetContexts, AssetContexts } from '@/modules/assets/constants';
import { MultipartFile } from '@fastify/multipart';
import { randomUUID } from 'crypto';
import { mkdir, writeFile } from 'fs/promises';
import os from 'os';
import path from 'path';
import sharp from 'sharp';

/**
 * Uploaded images are stored on the server's own disk instead of S3.
 * UPLOADS_DIR should sit outside the deployed app folder so redeploys keep
 * the files. They are served by the API at /uploads/<key>.
 */
export const uploadsDir = path.resolve(
  process.env.UPLOADS_DIR || path.join(os.homedir(), 'linky-uploads')
);

const publicUploadsBaseUrl = () =>
  (
    process.env.UPLOADS_PUBLIC_URL ||
    `${process.env.NEXT_PUBLIC_API_URL || process.env.API_BASE_URL || ''}/uploads`
  ).replace(/\/$/, '');

export async function uploadAsset({
  context,
  file,
  multipartFile,
  referenceId,
}: {
  context: AssetContexts;
  file?: File;
  multipartFile?: MultipartFile;
  referenceId: string;
}) {
  const assetConfig = assetContexts[context];
  const fileId = randomUUID();
  const safeReference = String(referenceId).replace(/[^a-zA-Z0-9-]/g, '');
  const folder = `${assetConfig.keyPrefix}-${safeReference}`;

  try {
    let buffer: Buffer;

    if (file) {
      buffer = Buffer.from(await file.arrayBuffer());
    } else if (multipartFile) {
      buffer = await multipartFile.toBuffer();
    } else {
      throw new Error('No file provided');
    }

    const resized = sharp(buffer).resize(
      assetConfig.resize.width,
      assetConfig.resize.height
    );

    const [webp, png] = await Promise.all([
      resized.clone().webp({ quality: assetConfig.quality }).toBuffer(),
      resized.clone().png({ quality: assetConfig.quality }).toBuffer(),
    ]);

    await mkdir(path.join(uploadsDir, folder), { recursive: true });
    await Promise.all([
      writeFile(path.join(uploadsDir, folder, `${fileId}.webp`), webp),
      writeFile(path.join(uploadsDir, folder, `${fileId}.png`), png),
    ]);

    return {
      data: {
        url: `${publicUploadsBaseUrl()}/${folder}/${fileId}.webp`,
      },
    };
  } catch (error) {
    console.error('Error uploading asset:', error);
    return {
      error: 'Failed to upload asset',
    };
  }
}
