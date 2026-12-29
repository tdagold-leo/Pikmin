/**
 * Pikmin Tracker - Cloud Mail Watcher & Web Push Worker
 * Runs on Cloudflare Workers (Free Plan) with SQLite-backed Durable Objects.
 * Zero external dependencies: implements RFC 8292 (VAPID) + RFC 8291 (aes128gcm) via Web Crypto API.
 */

const textEncoder = new TextEncoder();

function base64UrlEncode(bytes) {
    let bin = '';
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlDecode(str) {
    const pad = '='.repeat((4 - (str.length % 4)) % 4);
    const b64 = (str + pad).replace(/-/g, '+').replace(/_/g, '/');
    const bin = atob(b64);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
}

function concatBytes(...arrays) {
    const total = arrays.reduce((sum, a) => sum + a.length, 0);
    const out = new Uint8Array(total);
    let offset = 0;
    for (const a of arrays) {
        out.set(a, offset);
        offset += a.length;
    }
    return out;
}

async function hmacSha256(keyBytes, dataBytes) {
    const key = await crypto.subtle.importKey(
        'raw',
        keyBytes,
        { name: 'HMAC', hash: 'SHA-256' },
        false,
        ['sign']
    );
    const sig = await crypto.subtle.sign('HMAC', key, dataBytes);
    return new Uint8Array(sig);
}

/**
 * Create RFC 8292 VAPID Authorization header using raw base64url P-256 keys.
 */
async function buildVapidAuthHeader(endpoint, vapidPublicKeyB64, vapidPrivateKeyB64, subject) {
    const pubBytes = base64UrlDecode(vapidPublicKeyB64);
    if (pubBytes.length !== 65 || pubBytes[0] !== 0x04) {
        throw new Error('Invalid VAPID_PUBLIC_KEY format (expected 65-byte uncompressed P-256 key)');
    }
    const x = base64UrlEncode(pubBytes.slice(1, 33));
    const y = base64UrlEncode(pubBytes.slice(33, 65));

    const privateKey = await crypto.subtle.importKey(
        'jwk',
        { kty: 'EC', crv: 'P-256', x, y, d: vapidPrivateKeyB64 },
        { name: 'ECDSA', namedCurve: 'P-256' },
        false,
        ['sign']
    );

    const aud = new URL(endpoint).origin;
    const exp = Math.floor(Date.now() / 1000) + 12 * 3600;
    const headerB64 = base64UrlEncode(textEncoder.encode(JSON.stringify({ typ: 'JWT', alg: 'ES256' })));
    const payloadB64 = base64UrlEncode(textEncoder.encode(JSON.stringify({ aud, exp, sub: subject })));
    const signingInput = `${headerB64}.${payloadB64}`;

    const sigBuf = await crypto.subtle.sign(
        { name: 'ECDSA', hash: 'SHA-256' },
        privateKey,
        textEncoder.encode(signingInput)
    );
    const jwt = `${signingInput}.${base64UrlEncode(new Uint8Array(sigBuf))}`;
    return `vapid t=${jwt}, k=${vapidPublicKeyB64}`;
}

/**
 * Encrypt Web Push payload per RFC 8291 (aes128gcm).
 */
async function encryptWebPushPayload(plaintext, p256dhB64, authB64) {
    const userPubBytes = base64UrlDecode(p256dhB64);
    const userAuthBytes = base64UrlDecode(authB64);
    const plaintextBytes = textEncoder.encode(plaintext);

    const userPubKey = await crypto.subtle.importKey(
        'raw',
        userPubBytes,
        { name: 'ECDH', namedCurve: 'P-256' },
        false,
        []
    );

    const ephemeral = await crypto.subtle.generateKey(
        { name: 'ECDH', namedCurve: 'P-256' },
        true,
        ['deriveBits']
    );
    const asPubBytes = new Uint8Array(await crypto.subtle.exportKey('raw', ephemeral.publicKey));
    const ecdhSecret = new Uint8Array(
        await crypto.subtle.deriveBits({ name: 'ECDH', public: userPubKey }, ephemeral.privateKey, 256)
    );

    const salt = crypto.getRandomValues(new Uint8Array(16));

    // RFC 8291 Section 3.3
    const prkKey = await hmacSha256(userAuthBytes, ecdhSecret);
    const keyInfo = concatBytes(textEncoder.encode('WebPush: info\0'), userPubBytes, asPubBytes);
    const ikm = await hmacSha256(prkKey, concatBytes(keyInfo, new Uint8Array([1])));

    // RFC 8188 Section 2.2 & 2.3
    const prk = await hmacSha256(salt, ikm);
    const cekFull = await hmacSha256(prk, concatBytes(textEncoder.encode('Content-Encoding: aes128gcm\0'), new Uint8Array([1])));
    const cek = cekFull.slice(0, 16);
    const nonceFull = await hmacSha256(prk, concatBytes(textEncoder.encode('Content-Encoding: nonce\0'), new Uint8Array([1])));
    const nonce = nonceFull.slice(0, 12);

    const aesKey = await crypto.subtle.importKey('raw', cek, { name: 'AES-GCM' }, false, ['encrypt']);
    const padded = concatBytes(plaintextBytes, new Uint8Array([2])); // 0x02 final record delimiter
    const ciphertext = new Uint8Array(
        await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, aesKey, padded)
    );

    // Header: salt(16) || rs(4, BE=4096) || idlen(1=65) || asPubBytes(65)
    const rsBytes = new Uint8Array(4);
    new DataView(rsBytes.buffer).setUint32(0, 4096, false);
    const header = concatBytes(salt, rsBytes, new Uint8Array([asPubBytes.length]), asPubBytes);

    return concatBytes(header, ciphertext);
}

async function sendWebPush(subscription, payloadObj, env) {
    const body = await encryptWebPushPayload(
        JSON.stringify(payloadObj),
        subscription.keys.p256dh,
        subscription.keys.auth
    );
    const authHeader = await buildVapidAuthHeader(
        subscription.endpoint,
        env.VAPID_PUBLIC_KEY,
        env.VAPID_PRIVATE_KEY,
        env.VAPID_SUBJECT || 'mailto:pikmin-tracker@example.com'
    );

    const res = await fetch(subscription.endpoint, {
        method: 'POST',
        headers: {
            'Authorization': authHeader,
            'Content-Type': 'application/octet-stream',
            'Content-Encoding': 'aes128gcm',
            'TTL': '120',
            'Urgency': 'high'
        },
        body
    });
    return res;
}

function extractVerificationCode(htmlContent, subject = '') {
    const subjStr = String(subject || '');
    const bracketMatch = subjStr.match(/[【\[「]\s*(\d{4})\s*[】\]」]/);
    if (bracketMatch) return bracketMatch[1];

    const subjMatch = subjStr.match(/(?:驗證碼|認證碼|認証コード|code)[:：\s]*(\d{4})\b/i);
    if (subjMatch) return subjMatch[1];

    const plainText = String(htmlContent || '')
        .replace(/<style[\s\S]*?<\/style>/gi, ' ')
        .replace(/<script[\s\S]*?<\/script>/gi, ' ')
        .replace(/<br\s*\/?>/gi, '\n')
        .replace(/<\/(?:p|div|tr|td|li|h[1-6])>/gi, '\n')
        .replace(/<[^>]+>/g, ' ')
        .replace(/&nbsp;/gi, ' ')
        .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(parseInt(n, 10)));

    const kwMatch = plainText.match(/(?:驗證碼|認證碼|認証コード|verification\s*code|passcode)[:：\s\r\n]*(\d{4})\b/i);
    if (kwMatch) return kwMatch[1];

    const lineMatches = plainText.match(/^\s*(\d{4})\s*$/gm);
    if (lineMatches) {
        for (const m of lineMatches) {
            const num = m.trim();
            const yr = parseInt(num, 10);
            if (yr < 2020 || yr > 2035) return num;
        }
    }

    const allFour = plainText.match(/\b(\d{4})\b/g) || [];
    for (const num of allFour) {
        const yr = parseInt(num, 10);
        if (yr < 2020 || yr > 2035) return num;
    }
    return allFour[0] || null;
}

function corsHeaders(origin, env) {
    const allowedList = (env.ALLOWED_ORIGINS || '')
        .split(',')
        .map(s => s.trim())
        .filter(Boolean);
    const isAllowed =
        !origin ||
        allowedList.length === 0 ||
        allowedList.includes('*') ||
        allowedList.includes(origin) ||
        origin.startsWith('http://localhost:') ||
        origin.startsWith('http://127.0.0.1:');

    return {
        isAllowed,
        headers: {
            'Access-Control-Allow-Origin': isAllowed && origin ? origin : (allowedList[0] || '*'),
            'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
            'Access-Control-Allow-Headers': 'Content-Type',
            'Access-Control-Max-Age': '86400'
        }
    };
}

export class MailWatcher {
    constructor(state, env) {
        this.state = state;
        this.env = env;
    }

    async fetch(request) {
        const url = new URL(request.url);
        if (url.pathname === '/start' && request.method === 'POST') {
            const data = await request.json();
            const job = {
                sidToken: data.sid_token,
                subscription: data.subscription,
                gameUrl: data.url || '',
                attempts: 0,
                maxAttempts: 25 // 每 4 秒檢查一次，共約 100 秒
            };
            await this.state.storage.put('job', job);
            await this.state.storage.setAlarm(Date.now() + 3000);
            return new Response(JSON.stringify({ ok: true }), { status: 200 });
        }

        if (url.pathname === '/cancel' && request.method === 'POST') {
            await this.state.storage.deleteAlarm();
            await this.state.storage.deleteAll();
            return new Response(JSON.stringify({ ok: true }), { status: 200 });
        }

        return new Response('Not found', { status: 404 });
    }

    async alarm() {
        const job = await this.state.storage.get('job');
        if (!job || !job.sidToken || !job.subscription) {
            await this.state.storage.deleteAll();
            return;
        }

        try {
            const listRes = await fetch(
                `https://api.guerrillamail.com/ajax.php?f=get_email_list&offset=0&sid_token=${encodeURIComponent(job.sidToken)}`
            );
            if (listRes.ok) {
                const listJson = await listRes.json();
                const messages = Array.isArray(listJson && listJson.list) ? listJson.list : [];
                const realMessages = messages.filter(
                    m => m && m.mail_from && m.mail_from.indexOf('no-reply@guerrillamail.com') === -1
                );

                if (realMessages.length > 0) {
                    const first = realMessages[0];
                    const subject = first.mail_subject || '';
                    const excerpt = first.mail_excerpt || '';
                    let code = extractVerificationCode('', subject);

                    if (!code && first.mail_id) {
                        let bodyHtml = '';
                        try {
                            const bodyRes = await fetch(
                                `https://api.guerrillamail.com/ajax.php?f=fetch_email&email_id=${encodeURIComponent(first.mail_id)}&sid_token=${encodeURIComponent(job.sidToken)}`
                            );
                            if (bodyRes.ok) {
                                const bodyJson = await bodyRes.json();
                                bodyHtml = (bodyJson && bodyJson.mail_body) ? bodyJson.mail_body : '';
                            }
                        } catch (_) {}
                        code = extractVerificationCode(bodyHtml || excerpt, subject);
                    }

                    if (code) {
                        await sendWebPush(
                            job.subscription,
                            {
                                title: `🍄 Pikmin 驗證碼：${code}`,
                                body: `驗證碼已送達！直接輸入 ${code} 或點此返回複製`,
                                code,
                                sidToken: job.sidToken,
                                url: job.gameUrl
                            },
                            this.env
                        );
                        await this.state.storage.deleteAll();
                        return;
                    }
                }
            }
        } catch (err) {
            console.warn('MailWatcher alarm error:', err);
        }

        job.attempts = (job.attempts || 0) + 1;
        if (job.attempts >= (job.maxAttempts || 25)) {
            await this.state.storage.deleteAll();
            return;
        }
        await this.state.storage.put('job', job);
        await this.state.storage.setAlarm(Date.now() + 4000);
    }
}

export default {
    async fetch(request, env) {
        const origin = request.headers.get('Origin') || '';
        const { isAllowed, headers } = corsHeaders(origin, env);

        if (request.method === 'OPTIONS') {
            return new Response(null, { status: 204, headers });
        }

        const url = new URL(request.url);
        const jsonResp = (obj, status = 200) =>
            new Response(JSON.stringify(obj), {
                status,
                headers: Object.assign({ 'Content-Type': 'application/json' }, headers)
            });

        if (url.pathname === '/health') {
            return jsonResp({
                ok: true,
                configured: Boolean(env.VAPID_PUBLIC_KEY && env.VAPID_PRIVATE_KEY)
            });
        }

        if (!isAllowed) {
            return jsonResp({ error: 'Origin not allowed' }, 403);
        }

        if (url.pathname === '/vapid-public-key' && request.method === 'GET') {
            if (!env.VAPID_PUBLIC_KEY) {
                return jsonResp({ error: 'VAPID_PUBLIC_KEY not configured' }, 503);
            }
            return jsonResp({ publicKey: env.VAPID_PUBLIC_KEY });
        }

        if (url.pathname === '/watch' && request.method === 'POST') {
            if (!env.VAPID_PUBLIC_KEY || !env.VAPID_PRIVATE_KEY) {
                return jsonResp({ error: 'VAPID secrets not configured' }, 503);
            }
            let body;
            try {
                body = await request.json();
            } catch (_) {
                return jsonResp({ error: 'Invalid JSON' }, 400);
            }

            const sidToken = String(body.sid_token || '').trim();
            const sub = body.subscription;
            if (!sidToken || sidToken.length > 128 || !/^[A-Za-z0-9_-]+$/.test(sidToken)) {
                return jsonResp({ error: 'Invalid sid_token' }, 400);
            }
            if (!sub || typeof sub.endpoint !== 'string' || !sub.endpoint.startsWith('https://') || !sub.keys || !sub.keys.p256dh || !sub.keys.auth) {
                return jsonResp({ error: 'Invalid push subscription' }, 400);
            }

            const id = env.MAIL_WATCHER.idFromName(sidToken);
            const stub = env.MAIL_WATCHER.get(id);
            await stub.fetch('https://watcher.internal/start', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    sid_token: sidToken,
                    subscription: sub,
                    url: typeof body.url === 'string' ? body.url.slice(0, 512) : ''
                })
            });
            return jsonResp({ ok: true });
        }

        if (url.pathname === '/cancel' && request.method === 'POST') {
            let body;
            try {
                body = await request.json();
            } catch (_) {
                return jsonResp({ error: 'Invalid JSON' }, 400);
            }
            const sidToken = String(body.sid_token || '').trim();
            if (!sidToken || sidToken.length > 128 || !/^[A-Za-z0-9_-]+$/.test(sidToken)) {
                return jsonResp({ error: 'Invalid sid_token' }, 400);
            }
            const id = env.MAIL_WATCHER.idFromName(sidToken);
            const stub = env.MAIL_WATCHER.get(id);
            await stub.fetch('https://watcher.internal/cancel', { method: 'POST' });
            return jsonResp({ ok: true });
        }

        return jsonResp({ error: 'Not found' }, 404);
    }
};
