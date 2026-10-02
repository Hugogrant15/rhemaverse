
import express from 'express';
import { createServer } from 'http';
import { WebSocketServer, WebSocket } from 'ws';
import cors from 'cors';
import dotenv from 'dotenv';
import { parseScriptureFromTranscript } from './parser/scriptureNlp';

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

const port = process.env.PORT || 8080;
const server = createServer(app);
const wss = new WebSocketServer({ server });

app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'RhemaVerse Gateway', version: '1.0.0' });
});

wss.on('connection', (ws) => {
  console.log('Client connected to RhemaVerse WebSocket');

  ws.on('message', (message) => {
    try {
      const rawString = typeof message === 'string' ? message : message.toString();
      const data = JSON.parse(rawString);

      if (data.type === 'TRANSCRIPT_DEBUG') {
        const scripture = parseScriptureFromTranscript(data.payload);
        if (scripture) {
          ws.send(JSON.stringify({ type: 'SCRIPTURE_DETECTED', payload: scripture }));
        }
      } else if (data.type === 'BROADCAST_STATE') {
        // Relay live state to all other connected screens (Projector, Lower-Third, OBS)
        wss.clients.forEach((client) => {
          if (client !== ws && client.readyState === WebSocket.OPEN) {
            client.send(JSON.stringify({ type: 'UPDATE_STATE', payload: data.payload }));
          }
        });
      }
    } catch (err) {
      console.error('WS Error:', err);
    }
  });

  ws.on('close', () => console.log('Client disconnected'));
});

server.listen(port, () => {
  console.log(`⚡ RhemaVerse Server listening on http://localhost:${port}`);
});
