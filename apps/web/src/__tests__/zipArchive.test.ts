import { describe, it, expect } from 'vitest';
import { promises as fs } from 'fs';
import { createWriteStream } from 'fs';
import os from 'os';
import path from 'path';
import { writeZipToStream, extractZipFile, crc32Buffer } from '../../../server/src/media/zipArchive';

describe('Streaming ZIP Archive for Full Church Backup & Media', () => {
  it('writes and extracts buffer and disk-file entries with exact CRC-32 verification', async () => {
    const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'rv-zip-test-'));
    try {
      const sampleVideoPath = path.join(tmpDir, 'sample.mp4');
      const fakeVideoBytes = Buffer.from([0x00, 0x00, 0x00, 0x18, 0x66, 0x74, 0x79, 0x70, 0x6d, 0x70, 0x34, 0x32]);
      await fs.writeFile(sampleVideoPath, fakeVideoBytes);

      const jsonBuf = Buffer.from(JSON.stringify({ app: 'RhemaVerse', ok: true }), 'utf8');
      const zipPath = path.join(tmpDir, 'backup.zip');

      const out = createWriteStream(zipPath);
      const finished = new Promise<void>((resolve, reject) => {
        out.on('finish', resolve);
        out.on('error', reject);
      });

      await writeZipToStream(
        [
          { name: 'church-backup.json', buffer: jsonBuf },
          { name: 'media/files/sample.mp4', filePath: sampleVideoPath, size: fakeVideoBytes.length }
        ],
        out
      );
      out.end();
      await finished;

      const extractedJson: Record<string, unknown>[] = [];
      const restoredMedia = path.join(tmpDir, 'restored.mp4');

      await extractZipFile(zipPath, async (entry) => {
        if (entry.name === 'church-backup.json') {
          const buf = await entry.readBuffer();
          extractedJson.push(JSON.parse(buf.toString('utf8')) as Record<string, unknown>);
        } else if (entry.name === 'media/files/sample.mp4') {
          await entry.writeToFile(restoredMedia);
        }
      });

      expect(extractedJson).toEqual([{ app: 'RhemaVerse', ok: true }]);
      const restoredBytes = await fs.readFile(restoredMedia);
      expect(restoredBytes.equals(fakeVideoBytes)).toBe(true);
      expect(crc32Buffer(restoredBytes)).toBe(crc32Buffer(fakeVideoBytes));
    } finally {
      await fs.rm(tmpDir, { recursive: true, force: true });
    }
  });

  it('rejects unsafe path traversal entries when writing a ZIP', async () => {
    const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'rv-zip-bad-'));
    try {
      const zipPath = path.join(tmpDir, 'bad.zip');
      const out = createWriteStream(zipPath);
      await expect(
        writeZipToStream([{ name: '../evil.txt', buffer: Buffer.from('nope') }], out)
      ).rejects.toThrow(/Unsafe path traversal/i);
      out.destroy();
    } finally {
      await fs.rm(tmpDir, { recursive: true, force: true });
    }
  });
});
