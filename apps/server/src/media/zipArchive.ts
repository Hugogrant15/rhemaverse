import { createReadStream, createWriteStream, promises as fs } from 'fs';
import { pipeline } from 'stream/promises';
import zlib from 'zlib';

export type ZipSourceEntry =
  | { name: string; buffer: Buffer }
  | { name: string; filePath: string; size: number };

export interface ZipExtractEntry {
  name: string;
  size: number;
  readBuffer: () => Promise<Buffer>;
  writeToFile: (destPath: string) => Promise<void>;
}

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i += 1) {
    let c = i;
    for (let k = 0; k < 8; k += 1) {
      c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

export function crc32Buffer(buf: Buffer, seed = 0): number {
  let crc = (seed ^ 0xffffffff) >>> 0;
  for (let i = 0; i < buf.length; i += 1) {
    crc = CRC_TABLE[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

export async function computeFileCrc32(filePath: string): Promise<number> {
  return new Promise((resolve, reject) => {
    let crc = 0;
    const stream = createReadStream(filePath, { highWaterMark: 64 * 1024 });
    stream.on('data', (chunk: Buffer | string) => {
      const buf = typeof chunk === 'string' ? Buffer.from(chunk) : chunk;
      crc = crc32Buffer(buf, crc);
    });
    stream.on('end', () => resolve(crc));
    stream.on('error', reject);
  });
}

function writeChunk(out: NodeJS.WritableStream, data: Buffer): Promise<void> {
  return new Promise((resolve, reject) => {
    const ok = out.write(data);
    if (ok) {
      resolve();
    } else {
      out.once('drain', resolve);
      out.once('error', reject);
    }
  });
}

function pipeFileToStream(filePath: string, out: NodeJS.WritableStream): Promise<void> {
  return new Promise((resolve, reject) => {
    const read = createReadStream(filePath, { highWaterMark: 64 * 1024 });
    read.on('error', reject);
    out.on('error', reject);
    read.on('end', resolve);
    read.pipe(out, { end: false });
  });
}

function normalizeEntryName(raw: string): string {
  const cleaned = raw.replace(/\\/g, '/').replace(/^\/+/, '');
  if (!cleaned || cleaned.includes('\0')) {
    throw new Error(`Unsafe ZIP entry name "${raw}"`);
  }
  const parts = cleaned.split('/');
  if (parts.some((p) => p === '..')) {
    throw new Error(`Unsafe path traversal in ZIP entry "${raw}"`);
  }
  return cleaned;
}

/**
 * Streams entries as a standard ZIP (Store method 0) archive directly to `out`.
 * Multi-hundred-MB MP4 videos are streamed via 64KB chunks so memory stays flat.
 */
export async function writeZipToStream(entries: ZipSourceEntry[], out: NodeJS.WritableStream): Promise<void> {
  const centralRecords: Buffer[] = [];
  let offset = 0;

  for (const entry of entries) {
    const name = normalizeEntryName(entry.name);
    const nameBuf = Buffer.from(name, 'utf8');

    const size = 'buffer' in entry ? entry.buffer.length : entry.size;
    if (size > 0xffffffff) {
      throw new Error(`Entry "${name}" exceeds 4 GB standard ZIP limit`);
    }
    const crc = 'buffer' in entry ? crc32Buffer(entry.buffer) : await computeFileCrc32(entry.filePath);

    // Local file header (30 bytes + name)
    const lfh = Buffer.alloc(30);
    lfh.writeUInt32LE(0x04034b50, 0);
    lfh.writeUInt16LE(20, 4); // version needed: 2.0
    lfh.writeUInt16LE(0x0800, 6); // UTF-8 filename flag
    lfh.writeUInt16LE(0, 8); // compression: 0 (store)
    lfh.writeUInt16LE(0, 10); // mod time
    lfh.writeUInt16LE(0x5421, 12); // mod date
    lfh.writeUInt32LE(crc >>> 0, 14);
    lfh.writeUInt32LE(size >>> 0, 18);
    lfh.writeUInt32LE(size >>> 0, 22);
    lfh.writeUInt16LE(nameBuf.length, 26);
    lfh.writeUInt16LE(0, 28); // extra length

    await writeChunk(out, lfh);
    await writeChunk(out, nameBuf);

    if ('buffer' in entry) {
      if (entry.buffer.length > 0) {
        await writeChunk(out, entry.buffer);
      }
    } else if (size > 0) {
      await pipeFileToStream(entry.filePath, out);
    }

    // Central Directory header (46 bytes + name)
    const cdh = Buffer.alloc(46);
    cdh.writeUInt32LE(0x02014b50, 0);
    cdh.writeUInt16LE(20, 4); // version made by
    cdh.writeUInt16LE(20, 6); // version needed
    cdh.writeUInt16LE(0x0800, 8); // UTF-8 flag
    cdh.writeUInt16LE(0, 10); // store
    cdh.writeUInt16LE(0, 12);
    cdh.writeUInt16LE(0x5421, 14);
    cdh.writeUInt32LE(crc >>> 0, 16);
    cdh.writeUInt32LE(size >>> 0, 20);
    cdh.writeUInt32LE(size >>> 0, 24);
    cdh.writeUInt16LE(nameBuf.length, 28);
    cdh.writeUInt16LE(0, 30);
    cdh.writeUInt16LE(0, 32);
    cdh.writeUInt16LE(0, 34);
    cdh.writeUInt16LE(0, 36);
    cdh.writeUInt32LE(0, 38);
    cdh.writeUInt32LE(offset >>> 0, 42);
    centralRecords.push(cdh, nameBuf);

    offset += 30 + nameBuf.length + size;
  }

  const centralDirSize = centralRecords.reduce((sum, b) => sum + b.length, 0);
  for (const part of centralRecords) {
    await writeChunk(out, part);
  }

  // End of Central Directory (22 bytes)
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(entries.length, 8);
  eocd.writeUInt16LE(entries.length, 10);
  eocd.writeUInt32LE(centralDirSize >>> 0, 12);
  eocd.writeUInt32LE(offset >>> 0, 16);
  eocd.writeUInt16LE(0, 20);
  await writeChunk(out, eocd);
}

/**
 * Extracts entries sequentially from a `.zip` file on disk (supports Store method 0 and Deflate method 8)
 * with streaming writes and CRC-32 verification.
 */
export async function extractZipFile(
  zipPath: string,
  onEntry: (entry: ZipExtractEntry) => Promise<void>
): Promise<void> {
  const fh = await fs.open(zipPath, 'r');
  try {
    const stat = await fh.stat();
    const tailLen = Math.min(stat.size, 65558);
    if (tailLen < 22) {
      throw new Error('File is not a valid ZIP backup archive');
    }

    const tail = Buffer.alloc(tailLen);
    await fh.read(tail, 0, tailLen, stat.size - tailLen);

    let eocdOffsetInTail = -1;
    for (let i = tailLen - 22; i >= 0; i -= 1) {
      if (tail.readUInt32LE(i) === 0x06054b50) {
        eocdOffsetInTail = i;
        break;
      }
    }
    if (eocdOffsetInTail < 0) {
      throw new Error('Could not find ZIP directory — please select a valid .zip backup');
    }

    const entryCount = tail.readUInt16LE(eocdOffsetInTail + 10);
    const cdSize = tail.readUInt32LE(eocdOffsetInTail + 12);
    const cdOffset = tail.readUInt32LE(eocdOffsetInTail + 16);

    if (cdOffset + cdSize > stat.size) {
      throw new Error('Corrupt ZIP directory offset');
    }

    const cdBuf = Buffer.alloc(cdSize);
    await fh.read(cdBuf, 0, cdSize, cdOffset);

    let cursor = 0;
    for (let i = 0; i < entryCount; i += 1) {
      if (cursor + 46 > cdBuf.length || cdBuf.readUInt32LE(cursor) !== 0x02014b50) {
        throw new Error('Corrupt ZIP entry header');
      }
      const method = cdBuf.readUInt16LE(cursor + 10);
      const expectedCrc = cdBuf.readUInt32LE(cursor + 16);
      const compressedSize = cdBuf.readUInt32LE(cursor + 20);
      const uncompressedSize = cdBuf.readUInt32LE(cursor + 24);
      const nameLen = cdBuf.readUInt16LE(cursor + 28);
      const extraLen = cdBuf.readUInt16LE(cursor + 30);
      const commentLen = cdBuf.readUInt16LE(cursor + 32);
      const localHeaderOffset = cdBuf.readUInt32LE(cursor + 42);

      const rawName = cdBuf.subarray(cursor + 46, cursor + 46 + nameLen).toString('utf8');
      cursor += 46 + nameLen + extraLen + commentLen;

      if (rawName.endsWith('/')) continue; // skip directory entries
      const name = normalizeEntryName(rawName);

      if (method !== 0 && method !== 8) {
        throw new Error(`Unsupported ZIP compression method (${method}) for ${name}`);
      }

      const lfh = Buffer.alloc(30);
      await fh.read(lfh, 0, 30, localHeaderOffset);
      if (lfh.readUInt32LE(0) !== 0x04034b50) {
        throw new Error(`Invalid local file header for ${name}`);
      }
      const lfhNameLen = lfh.readUInt16LE(26);
      const lfhExtraLen = lfh.readUInt16LE(28);
      const dataStart = localHeaderOffset + 30 + lfhNameLen + lfhExtraLen;
      const dataEnd = dataStart + compressedSize - 1;

      const writeToFile = async (destPath: string): Promise<void> => {
        if (compressedSize === 0) {
          await fs.writeFile(destPath, Buffer.alloc(0));
          return;
        }
        const read = createReadStream('', { fd: fh.fd, start: dataStart, end: dataEnd, autoClose: false, highWaterMark: 64 * 1024 });
        const out = createWriteStream(destPath);
        if (method === 0) {
          await pipeline(read, out);
        } else {
          await pipeline(read, zlib.createInflateRaw(), out);
        }
        const actualCrc = await computeFileCrc32(destPath);
        if (actualCrc !== expectedCrc) {
          await fs.rm(destPath, { force: true });
          throw new Error(`Backup integrity check failed for ${name}`);
        }
      };

      const readBuffer = async (): Promise<Buffer> => {
        if (compressedSize === 0) return Buffer.alloc(0);
        const compressed = Buffer.alloc(compressedSize);
        await fh.read(compressed, 0, compressedSize, dataStart);
        const raw = method === 0 ? compressed : zlib.inflateRawSync(compressed);
        if (crc32Buffer(raw) !== expectedCrc) {
          throw new Error(`Backup integrity check failed for ${name}`);
        }
        return raw;
      };

      await onEntry({ name, size: uncompressedSize, readBuffer, writeToFile });
    }
  } finally {
    await fh.close();
  }
}
