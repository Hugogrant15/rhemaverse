
import { existsSync } from 'fs';
import { networkInterfaces } from 'os';
import path from 'path';
import express from 'express';
import { createServer, Server } from 'http';
import { WebSocketServer, WebSocket } from 'ws';
import cors from 'cors';
import dotenv from 'dotenv';
import { parseScriptureFromTranscript } from './parser/scriptureNlp';
import { createMediaRouter } from './media/mediaRoutes';
import { ensureMediaDirs } from './media/mediaLibrary';

dotenv.config();

export interface StartServerOptions {
  port?: number;
  webDistDir?: string;
}

export interface RunningServer {
  server: Server;
  port: number;
  close: () => Promise<void>;
}

/**
 * Handles `/ws/deepgram`: receives an initial `{ type: 'AUTH', apiKey, url }` frame from the browser/Electron
 * console, opens an authenticated upstream WebSocket to Deepgram Nova-3 using `Authorization: Token <key>`
 * (so the key never sits in URLs), and pipes raw PCM audio up + JSON transcripts back.
 */
function attachDeepgramProxy(clientWs: WebSocket) {
  let upstream: WebSocket | null = null;
  let closed = false;

  const closeAll = (code = 1000, reason = '') => {
    if (closed) return;
    closed = true;
    try {
      if (upstream && (upstream.readyState === WebSocket.OPEN || upstream.readyState === WebSocket.CONNECTING)) {
        upstream.close();
      }
    } catch {}
    try {
      if (clientWs.readyState === WebSocket.OPEN) clientWs.close(code, reason);
    } catch {}
  };

  clientWs.on('message', (data, isBinary) => {
    if (closed) return;
    if (!upstream) {
      if (isBinary) return;
      try {
        const msg = JSON.parse(data.toString()) as { type?: string; apiKey?: string; url?: string };
        if (msg.type !== 'AUTH' || !msg.apiKey || !msg.url) {
          clientWs.send(JSON.stringify({ type: 'ERROR', error: 'Invalid Deepgram auth handshake' }));
          closeAll(1008, 'Invalid auth');
          return;
        }
        // Only allow connecting to Deepgram's official API host
        const parsed = new URL(msg.url);
        if (parsed.protocol !== 'wss:' || parsed.hostname !== 'api.deepgram.com') {
          clientWs.send(JSON.stringify({ type: 'ERROR', error: 'Invalid Deepgram endpoint' }));
          closeAll(1008, 'Invalid host');
          return;
        }
        upstream = new WebSocket(msg.url, {
          headers: { Authorization: `Token ${msg.apiKey.trim()}` }
        });
        upstream.on('open', () => {
          if (!closed && clientWs.readyState === WebSocket.OPEN) {
            clientWs.send(JSON.stringify({ type: 'READY' }));
          }
        });
        upstream.on('message', (dgData) => {
          if (!closed && clientWs.readyState === WebSocket.OPEN) {
            clientWs.send(dgData.toString());
          }
        });
        upstream.on('error', (err) => {
          if (!closed && clientWs.readyState === WebSocket.OPEN) {
            clientWs.send(JSON.stringify({ type: 'ERROR', error: err.message || 'Deepgram connection failed' }));
          }
          closeAll(1011, 'Upstream error');
        });
        upstream.on('close', (code, reasonBuf) => {
          const reason = reasonBuf?.toString() || '';
          if (!closed && clientWs.readyState === WebSocket.OPEN) {
            clientWs.send(JSON.stringify({ type: 'CLOSED', code, reason }));
          }
          closeAll(1000, reason);
        });
      } catch {
        closeAll(1008, 'Malformed auth');
      }
      return;
    }

    if (upstream.readyState === WebSocket.OPEN) {
      if (isBinary) {
        upstream.send(data);
      } else {
        upstream.send(data.toString());
      }
    }
  });

  clientWs.on('close', () => closeAll());
  clientWs.on('error', () => closeAll());
}

export async function startServer(options: StartServerOptions = {}): Promise<RunningServer> {
  const app = express();
  app.use(cors());
  app.use(express.json({ limit: '50mb' }));
  app.use(createMediaRouter());

  const port = Number(options.port ?? process.env.PORT ?? 8080);
  const server = createServer(app);
  const wss = new WebSocketServer({ server });

  // This computer's addresses on the church network, so the console can show other computers what to open
  app.get('/api/network', (_req, res) => {
    const addresses = Object.values(networkInterfaces())
      .flat()
      .filter((a): a is NonNullable<typeof a> => Boolean(a && a.family === 'IPv4' && !a.internal))
      .map((a) => a.address);
    res.json({ addresses });
  });

  app.get('/health', (_req, res) => {
    res.json({ status: 'ok', service: 'RhemaVerse Gateway', version: '1.0.0' });
  });

  // Serve compiled web app directly on port 8080 in production / standalone Electron desktop mode
  const webDistDir = options.webDistDir || process.env.WEB_DIST_DIR || path.resolve(__dirname, '../../web/dist');
  const indexHtml = path.join(webDistDir, 'index.html');
  if (existsSync(indexHtml)) {
    app.use(express.static(webDistDir, { maxAge: '1h', index: false }));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api/') || req.path.startsWith('/ws/') || req.path === '/health') {
        next();
        return;
      }
      res.sendFile(indexHtml);
    });
    console.log(`📦 Serving compiled RhemaVerse UI from ${webDistDir}`);
  }

  // Each window joins a room (from ws://host:8080/?room=…; default "main") and only hears its own room —
  // a rehearsal, or an automated test, never reaches the live service's screens
  const roomOf = new WeakMap<WebSocket, string>();

  wss.on('connection', (ws, req) => {
    const parsedUrl = new URL(req.url ?? '/', 'http://localhost');

    // Deepgram Nova-3 live audio relay
    if (parsedUrl.pathname === '/ws/deepgram') {
      attachDeepgramProxy(ws);
      return;
    }

    const room = parsedUrl.searchParams.get('room') || 'main';
    roomOf.set(ws, room);
    console.log(`Client connected to RhemaVerse WebSocket (room "${room}")`);

    ws.on('message', (message) => {
      try {
        const rawString = typeof message === 'string' ? message : message.toString();
        const data = JSON.parse(rawString);

        if (data.type === 'TRANSCRIPT_DEBUG') {
          const scripture = parseScriptureFromTranscript(data.payload);
          if (scripture) {
            ws.send(JSON.stringify({ type: 'SCRIPTURE_DETECTED', payload: scripture }));
          }
        } else if (data.type === 'BROADCAST_STATE' || data.type === 'REQUEST_STATE' || data.type === 'CHANNEL') {
          // Relay to every other window (consoles, projectors, the pastor's laptop, OBS). The sender's
          // stamp ({from, seq, sentAt}) travels with it so receivers can drop stale duplicates.
          const relayed = JSON.stringify(data.type === 'BROADCAST_STATE' ? { ...data, type: 'UPDATE_STATE' } : data);
          wss.clients.forEach((client) => {
            if (client !== ws && client.readyState === WebSocket.OPEN && roomOf.get(client) === room) {
              client.send(relayed);
            }
          });
        }
      } catch (err) {
        console.error('WS Error:', err);
      }
    });

    ws.on('close', () => console.log('Client disconnected'));
  });

  await ensureMediaDirs();

  await new Promise<void>((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, () => {
      server.removeListener('error', reject);
      console.log(`⚡ RhemaVerse Server listening on http://localhost:${port}`);
      resolve();
    });
  });

  return {
    server,
    port,
    close: () =>
      new Promise<void>((resolve) => {
        wss.clients.forEach((c) => c.terminate());
        wss.close(() => {
          server.close(() => resolve());
        });
      })
  };
}

// Auto-start when executed directly (`npm run dev:server` or `node dist/server.js`)
if (require.main === module) {
  startServer().catch((err) => {
    console.error('Could not start RhemaVerse server:', err);
    process.exit(1);
  });
}
