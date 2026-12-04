/**
 * Autorise le navigateur à déposer les vidéos de Reels directement sur le
 * bucket Cloudflare R2 (règle CORS).
 *
 *   npx tsx --env-file=.env scripts/r2-cors.ts                      # essai : montre la règle en place et celle à poser
 *   npx tsx --env-file=.env scripts/r2-cors.ts --write              # applique
 *   npx tsx --env-file=.env scripts/r2-cors.ts --origin=https://... # ajoute une origine (répétable)
 *
 * Pourquoi : depuis le 2026-12-04 le MP4 d'un Reel ne transite plus par
 * Netlify (plafond de 6 Mo, qu'un morceau de 5 Mio dépassait une fois encodé
 * en base64 — aucun Reel n'était jamais parti). Le navigateur fait désormais
 * un PUT direct sur R2, avec une autorisation signée par
 * `/api/admin/social/video`. Sans règle CORS, ce PUT est bloqué par le
 * navigateur avant même d'atteindre R2.
 *
 * Seul PUT est ouvert, et seulement depuis les origines du site : la lecture
 * des médias n'en a pas besoin (les photos passent par
 * `/api/admin/social/photo`, et les pages publiques affichent les images sans
 * requête XHR).
 *
 * Si Cloudflare refuse (« Access Denied »), c'est que le jeton R2 n'a que les
 * droits sur les objets : la même règle se pose à la main dans le tableau de
 * bord Cloudflare (R2 › le bucket › Settings › CORS Policy).
 */
import { S3Client, GetBucketCorsCommand, PutBucketCorsCommand } from '@aws-sdk/client-s3';
import { getR2Config } from '../src/utils/r2Config';

const write = process.argv.includes('--write');
const extra = process.argv.filter((a) => a.startsWith('--origin=')).map((a) => a.slice(9).replace(/\/+$/, ''));

const { accountId, accessKey, secretKey, bucket } = await getR2Config();
if (!accountId || !accessKey || !secretKey || !bucket) {
  throw new Error('Identifiants R2 absents : renseignez-les dans Admin › Clés API, ou les variables R2_* du fichier .env.');
}

const site = (process.env.NEXT_PUBLIC_SITE_URL || '').trim().replace(/\/+$/, '');
const origins = [...new Set([...(site ? [site] : []), 'http://localhost:3000', 'http://localhost:5180', ...extra])];

const rule = {
  AllowedOrigins: origins,
  AllowedMethods: ['PUT'],
  // Le seul en-tête que le navigateur ajoute au PUT signé.
  AllowedHeaders: ['content-type'],
  MaxAgeSeconds: 3600,
};

const s3 = new S3Client({
  region: 'auto',
  endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
  credentials: { accessKeyId: accessKey, secretAccessKey: secretKey },
  forcePathStyle: true,
});

console.log(`Bucket : ${bucket} (compte ${accountId.slice(0, 6)}…)`);
if (!site) console.log('⚠️  NEXT_PUBLIC_SITE_URL absente du .env : seules les origines locales seront autorisées.');

const current = await s3
  .send(new GetBucketCorsCommand({ Bucket: bucket }))
  .then((r) => r.CORSRules ?? [])
  .catch(() => null);
console.log('Règle en place :', current === null ? 'aucune (ou lecture refusée)' : JSON.stringify(current, null, 2));
console.log('Règle à poser  :', JSON.stringify([rule], null, 2));

if (!write) {
  console.log('\nEssai : rien n’a été modifié. Ajoutez --write pour appliquer.');
  process.exit(0);
}

try {
  await s3.send(new PutBucketCorsCommand({ Bucket: bucket, CORSConfiguration: { CORSRules: [rule] } }));
  console.log('\n✅ Règle CORS appliquée. Les Reels peuvent partir.');
} catch (err: any) {
  console.error(`\n❌ Cloudflare a refusé : ${err?.message || err}`);
  console.error(
    'Le jeton R2 n’a probablement que les droits sur les objets. Posez la règle ci-dessus à la main :\n' +
    '  Cloudflare › R2 › ' + bucket + ' › Settings › CORS Policy.',
  );
  process.exit(1);
}
