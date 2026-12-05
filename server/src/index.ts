import cors from 'cors';
import dotenv from 'dotenv';
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { apiRouter } from './routes/api.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../../.env') });
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const app = express();
const PORT = Number(process.env.PORT) || 4000;

app.use(cors());
app.use(express.json());
app.use('/api', apiRouter);

app.listen(PORT, () => {
  const hasGemini = Boolean(process.env.GEMINI_API_KEY?.trim());
  console.log(
    `[WebMorph Server] Listening on http://localhost:${PORT} (AI engine: ${
      hasGemini ? 'Gemini @google/genai + fallback' : 'Deterministic fallback'
    })`
  );
});
