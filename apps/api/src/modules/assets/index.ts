'use strict';

import { assetContexts } from '@/modules/assets/constants';
import { uploadAsset, uploadsDir } from '@/modules/assets/service';
import { createReadStream } from 'fs';
import { stat } from 'fs/promises';
import path from 'path';
import { isObjKey } from '@/modules/assets/utils';
import { MultipartFile, MultipartValue } from '@fastify/multipart';
import { FastifyInstance, FastifyReply } from 'fastify';
import { FastifyRequest } from 'fastify';

export default async function assetsRoutes(
  fastify: FastifyInstance,
  opts: any
) {
  fastify.post('/upload', postUploadAssetHandler);
}

const contentTypes: Record<string, string> = {
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
};

/** Serves files saved by uploadAsset. Registered at /uploads/*. */
export async function uploadsRoutes(fastify: FastifyInstance) {
  fastify.get('/*', async (request, reply) => {
    const key = (request.params as { '*': string })['*'] || '';
    const filePath = path.resolve(uploadsDir, key);

    if (!filePath.startsWith(uploadsDir + path.sep)) {
      return reply.status(404).send({ error: 'Not found' });
    }

    try {
      const info = await stat(filePath);
      if (!info.isFile()) {
        return reply.status(404).send({ error: 'Not found' });
      }
    } catch {
      return reply.status(404).send({ error: 'Not found' });
    }

    reply.header(
      'Content-Type',
      contentTypes[path.extname(filePath).toLowerCase()] ||
        'application/octet-stream'
    );
    reply.header('Cache-Control', 'public, max-age=31536000, immutable');
    return reply.send(createReadStream(filePath));
  });
}

async function postUploadAssetHandler(
  request: FastifyRequest,
  response: FastifyReply
) {
  await request.server.authenticate(request, response);

  const data = await request.file();

  if (!data) {
    return response.status(400).send({
      error: {
        message: 'No file uploaded',
      },
    });
  }

  const referenceIdField = data.fields.referenceId as MultipartValue<string>;
  const contextField = data.fields.assetContext as MultipartValue<string>;
  const referenceId = referenceIdField?.value;
  const context = contextField?.value;

  if (!referenceId) {
    return response.status(400).send({
      error: {
        message: 'Missing referenceId field',
      },
    });
  }

  if (!isObjKey(context, assetContexts)) {
    return response.status(400).send({
      error: {
        message: 'Invalid asset context',
      },
    });
  }

  // Create a MultipartFile object from the file data
  const multipartFile: MultipartFile = {
    type: 'file',
    fieldname: data.fieldname,
    filename: data.filename,
    encoding: data.encoding,
    mimetype: data.mimetype,
    file: data.file,
    fields: data.fields,
    toBuffer: async () => {
      const chunks = [];
      for await (const chunk of data.file) {
        chunks.push(chunk);
      }
      return Buffer.concat(chunks);
    },
  };

  const uploadResult = await uploadAsset({
    context,
    multipartFile,
    referenceId,
  });

  if (uploadResult?.error) {
    return response.status(500).send({
      error: uploadResult.error,
    });
  }

  if (!uploadResult.data) {
    return response.status(500).send({
      error: {
        message: 'Failed to upload asset',
      },
    });
  }

  return response.status(200).send({
    message: 'success',
    url: uploadResult.data.url,
  });
}
