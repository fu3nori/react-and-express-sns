import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { getPool } from './db.js';
import { ipFilterRegionBlock, _geoDebug } from './ipfilter.js';

const app = express();
app.set('trust proxy', true); // プロキシ/ALB配下で x-forwarded-for を信用
app.use(cors());
app.use(express.json());

// 最初にフィルタを通す
app.use(ipFilterRegionBlock);

const PORT = Number(process.env.API_PORT || 3003);

app.get('/api/health', async (_req, res) => {
    try {
        const pool = await getPool();
        const [rows] = await pool.query('SELECT 1 AS ok');
        res.json({ ok: true, db: rows[0].ok === 1 });
    } catch (e) {
        res.status(500).json({ ok: false, error: String(e) });
    }
});

app.get('/api/users', async (_req, res) => {
    try {
        const pool = await getPool();
        const [rows] = await pool.query('SELECT id, name, email FROM users ORDER BY id DESC LIMIT 50');
        res.json(rows);
    } catch (e) {
        res.status(500).json({ error: String(e) });
    }
});

// デバッグ用: region_name を確認
if (process.env.NODE_ENV !== 'production') {
    app.get('/api/_geo_debug', _geoDebug);
}

app.listen(PORT, () => {
    console.log(`API listening on http://localhost:${PORT}`);
});
