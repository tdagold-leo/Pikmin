/**
 * 一鍵產生 Web Push VAPID 金鑰組 (P-256)
 * 使用方式：node generate-vapid.mjs
 * 注意：VAPID_PRIVATE_KEY 請務必設為 Cloudflare Secret，切勿上傳到公開 GitHub！
 */
function base64UrlEncode(bytes) {
    return Buffer.from(bytes).toString('base64url');
}

const keyPair = await crypto.subtle.generateKey(
    { name: 'ECDSA', namedCurve: 'P-256' },
    true,
    ['sign', 'verify']
);

const rawPub = new Uint8Array(await crypto.subtle.exportKey('raw', keyPair.publicKey));
const jwkPriv = await crypto.subtle.exportKey('jwk', keyPair.privateKey);

console.log('=== VAPID 金鑰產生完成（請妥善保存，勿上傳私鑰到 GitHub） ===\n');
console.log('VAPID_PUBLIC_KEY=');
console.log(base64UrlEncode(rawPub));
console.log('\nVAPID_PRIVATE_KEY=');
console.log(jwkPriv.d);
console.log('\n下一步：在 cloudflare-worker 目錄執行：');
console.log('  npx wrangler secret put VAPID_PUBLIC_KEY');
console.log('  npx wrangler secret put VAPID_PRIVATE_KEY');
