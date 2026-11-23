import express, { Router, Request, Response } from 'express';
import { createWriteStream, promises as fs } from 'fs';
import path from 'path';
import { randomUUID } from 'crypto';
import { FILES_DIR, MediaKind, MediaRecord, addMedia, listMedia, removeMedia } from './mediaLibrary';

// Only these types are accepted; the extension comes from this table, never from the uploaded file name
const EXTENSIONS: Record<string, { kind: MediaKind; ext: string }> = {
  'video/mp4': { kind: 'video', ext: 'mp4' },
  'video/webm': { kind: 'video', ext: 'webm' },
  'video/ogg': { kind: 'video', ext: 'ogv' },
  'video/quicktime': { kind: 'video', ext: 'mov' },
  'image/jpeg': { kind: 'image', ext: 'jpg' },
  'image/png': { kind: 'image', ext: 'png' },
  'image/webp': { kind: 'image', ext: 'webp' },
  'image/gif': { kind: 'image', ext: 'gif' },
  // Audio clips (proclamations, music) play through the console to the sound desk
  'audio/mpeg': { kind: 'audio', ext: 'mp3' },
  'audio/mp3': { kind: 'audio', ext: 'mp3' },
  'audio/wav': { kind: 'audio', ext: 'wav' },
  'audio/x-wav': { kind: 'audio', ext: 'wav' },
  'audio/wave': { kind: 'audio', ext: 'wav' },
  'audio/mp4': { kind: 'audio', ext: 'm4a' },
  'audio/x-m4a': { kind: 'audio', ext: 'm4a' },
  'audio/aac': { kind: 'audio', ext: 'aac' },
  'audio/ogg': { kind: 'audio', ext: 'ogg' }
};

const MAX_BYTES: Record<MediaKind, number> = {
  video: 4 * 1024 * 1024 * 1024, // 4 GB
  image: 50 * 1024 * 1024, // 50 MB
  audio: 500 * 1024 * 1024 // 500 MB
};

// Keep this much disk free after an upload so the OS and recordings aren't starved
const DISK_HEADROOM_BYTES = 500 * 1024 * 1024;

function isMediaKind(value: unknown): value is MediaKind {
  return value === 'video' || value === 'image' || value === 'audio';
}

function cleanText(value: unknown, fallback: string, maxLength: number): string {
  const text = typeof value === 'string' ? value.trim() : '';
  return (text || fallback).slice(0, maxLength);
}

async function freeDiskBytes(): Promise<number | null> {
  try {
    const stats = await fs.statfs(FILES_DIR);
    return stats.bavail * stats.bsize;
  } catch {
    return null;
  }
}

export function createMediaRouter(): Router {
  const router = Router();

  router.get('/api/media', async (req: Request, res: Response) => {
    const kind = req.query.kind;
    if (kind !== undefined && !isMediaKind(kind)) {
      res.status(400).json({ error: 'kind must be "video", "image" or "audio"' });
      return;
    }
    res.json(await listMedia(kind));
  });

  // Raw streaming upload: the request body IS the file, so multi-GB videos never sit in memory
  router.post('/api/media', async (req: Request, res: Response) => {
    const mimeType = (req.headers['content-type'] || '').split(';')[0].trim().toLowerCase();
    const type = EXTENSIONS[mimeType];
    if (!type) {
      res.status(415).json({ error: `Unsupported file type "${mimeType || 'unknown'}"` });
      return;
    }

    const declaredBytes = Number(req.headers['content-length']);
    if (!Number.isFinite(declaredBytes) || declaredBytes <= 0) {
      res.status(411).json({ error: 'Content-Length is required' });
      return;
    }
    if (declaredBytes > MAX_BYTES[type.kind]) {
      res.status(413).json({ error: `File is larger than the ${Math.round(MAX_BYTES[type.kind] / 1024 / 1024)} MB limit` });
      return;
    }
    const free = await freeDiskBytes();
    if (free !== null && declaredBytes + DISK_HEADROOM_BYTES > free) {
      res.status(507).json({ error: 'Not enough free disk space on the media PC for this file' });
      return;
    }

    const id = `srv-${randomUUID()}`;
    const fileName = `${id}.${type.ext}`;
    const finalPath = path.join(FILES_DIR, fileName);
    const partPath = `${finalPath}.part`;

    let received = 0;
    let failed = false;
    const out = createWriteStream(partPath);
    const fail = async (status: number, error: string) => {
      if (failed) return;
      failed = true;
      req.unpipe(out);
      out.destroy();
      await fs.rm(partPath, { force: true });
      if (!res.headersSent) res.status(status).json({ error });
    };

    req.on('data', (chunk: Buffer) => {
      received += chunk.length;
      if (received > declaredBytes) void fail(400, 'Upload is larger than its declared size');
    });
    req.on('aborted', () => void fail(400, 'Upload was cancelled'));
    out.on('error', (err) => {
      console.error('[media] write failed:', err);
      void fail(500, 'Could not write the file to disk');
    });

    out.on('finish', async () => {
      if (failed) return;
      if (received !== declaredBytes) {
        await fail(400, 'Upload was incomplete');
        return;
      }
      try {
        await fs.rename(partPath, finalPath);
        const record: MediaRecord = {
          id,
          kind: type.kind,
          title: cleanText(req.query.title, 'UNTITLED', 200),
          category: cleanText(req.query.category, 'custom', 40),
          fileName,
          mimeType,
          sizeBytes: received,
          createdAt: new Date().toISOString()
        };
        await addMedia(record);
        res.status(201).json(record);
      } catch (err) {
        console.error('[media] could not finalise upload:', err);
        await fs.rm(finalPath, { force: true });
        if (!res.headersSent) res.status(500).json({ error: 'Could not save the file to the library' });
      }
    });

    req.pipe(out);
  });

  router.delete('/api/media/:id', async (req: Request<{ id: string }>, res: Response) => {
    const removed = await removeMedia(req.params.id);
    if (!removed) {
      res.status(404).json({ error: 'Media not found' });
      return;
    }
    res.status(204).end();
  });

  // Files are served with HTTP range support (express.static), so video seeking works on every screen.
  // Names are unique per upload, so they can be cached forever.
  router.use(
    '/media',
    express.static(FILES_DIR, {
      immutable: true,
      maxAge: '365d',
      setHeaders: (res) => {
        // The web app runs cross-origin-isolated (COEP) for Whisper; allow it to embed these files
        res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
      }
    })
  );

  return router;
}
