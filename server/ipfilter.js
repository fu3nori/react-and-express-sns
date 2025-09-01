// server/ipfilter.js
// 長崎県（region_name: Nagasaki）をブロックするIPフィルタ
// 失敗時は fail-open（通す）。本番で fail-close にしたい場合はコメントの指示を変更。

const API_KEY = '2EB2EEEC251CE0748AFCEEE660DDA667'; // ← ハードコードでOK（要望どおり）
const ENDPOINT = 'https://api.ip2location.io';
const BLOCKED_REGIONS = [/^nagasaki$/i];

// 簡易キャッシュ（メモリ）。キー=IP、値={ region_name, t }
// TTLを長めにしてAPIコール抑制。必要に応じて調整。
const CACHE = new Map();
const TTL_MS = 60 * 60 * 1000; // 1時間

function getClientIp(req) {
    // 代理/ロードバランサ配下を考慮（app.set('trust proxy', true) 前提）
    const xf = req.headers['x-forwarded-for'];
    let ip = (xf && xf.split(',')[0].trim()) || req.ip || req.connection?.remoteAddress;

    // IPv6表記の "::ffff:1.2.3.4" を "1.2.3.4" に正規化
    if (ip?.startsWith('::ffff:')) ip = ip.slice(7);

    // ローカル開発を通す
    const localIps = new Set(['127.0.0.1', '::1']);
    if (localIps.has(ip)) return ip;

    // 開発中はテスト用に ?_ip= を許可（本番では無効）
    if (process.env.NODE_ENV !== 'production' && typeof req.query?._ip === 'string') {
        return req.query._ip;
    }
    return ip;
}

function isBlockedRegion(regionName) {
    if (!regionName) return false;
    return BLOCKED_REGIONS.some((re) => re.test(regionName));
}

async function lookupRegion(ip) {
    // キャッシュ命中チェック
    const now = Date.now();
    const cached = CACHE.get(ip);
    if (cached && now - cached.t < TTL_MS) return cached.region_name;

    const url = `${ENDPOINT}/?key=${API_KEY}&ip=${encodeURIComponent(ip)}&format=json`;
    const res = await fetch(url, { method: 'GET', timeout: 5000 });
    if (!res.ok) throw new Error(`ip2location http ${res.status}`);
    const data = await res.json();
    const region = data?.region_name || '';

    CACHE.set(ip, { region_name: region, t: now });
    return region;
}

export async function ipFilterRegionBlock(req, res, next) {
    try {
        const ip = getClientIp(req);

        // ローカルはスキップ（127.0.0.1 / ::1）
        if (ip === '127.0.0.1' || ip === '::1') return next();

        const region = await lookupRegion(ip);

        if (isBlockedRegion(region)) {
            console.log(`[GEO BLOCK] ${ip} region=${region}`);
            return res.status(403).json({ error: 'Access denied (region blocked)' });
        }
        return next();
    } catch (err) {
        console.error('[ip2location error]', err?.message || err);
        // 失敗時の扱い：デフォルトは fail-open（通す）
        // セキュリティを優先して "失敗時は拒否" にしたい場合は以下を有効化
        // return res.status(503).json({ error: 'Geo check unavailable' });
        return next();
    }
}

export async function _geoDebug(req, res) {
    try {
        const ip = (req.query?._ip || req.ip || req.headers['x-forwarded-for']?.split(',')[0] || '').toString();
        const url = `${ENDPOINT}/?key=${API_KEY}&ip=${encodeURIComponent(ip)}&format=json`;
        const r = await fetch(url);
        const j = await r.json();
        res.json({ ip, region_name: j?.region_name, raw: j });
    } catch (e) {
        res.status(500).json({ error: String(e) });
    }
}