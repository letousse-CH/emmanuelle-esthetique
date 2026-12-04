import { NextResponse, type NextRequest } from 'next/server';
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { validateSupabaseToken, getBearerToken } from '../../../../../utils/apiAuth';
import { getR2Config } from '../../../../../utils/r2Config';

/**
 * Adresse d'envoi de la vidéo MP4 d'un Reel : le navigateur dépose le fichier
 * DIRECTEMENT sur R2, cette route ne fait que signer l'autorisation.
 *
 * Les octets ne traversent plus Netlify. Jusqu'au 2026-12-04 la vidéo montait
 * par morceaux de 5 Mio à travers cette route, et aucun Reel n'est jamais
 * parti : une fonction Netlify tourne sur AWS Lambda, qui encode le corps
 * binaire en base64 (+33 %) avant de le passer au code. Un morceau de 5 Mio
 * pèse alors 6,67 Mio, au-dessus du plafond de 6 Mo — la plateforme répondait
 * 413 avant même d'exécuter la route. Impossible de réduire les morceaux : le
 * maximum qui tienne dans le plafond (4,5 Mio) est sous le minimum qu'exige un
 * envoi multipart S3/R2 (5 Mio, sauf le dernier morceau). Les deux fenêtres ne
 * se recouvrent pas ; il fallait sortir les octets du chemin Netlify.
 *
 *   POST ?action=sign → { key, uploadUrl, publicUrl }
 *
 * Le navigateur fait ensuite un PUT sur `uploadUrl` (jusqu'à 5 Gio ; un Reel
 * pèse 10 à 40 Mo), puis donne `publicUrl` à Instagram et Facebook, qui
 * téléchargent la vidéo depuis R2.
 *
 * ⚠️ Le bucket R2 doit autoriser PUT depuis le domaine du site (règle CORS) :
 *    `npx tsx scripts/r2-cors.ts` (essai), puis `--write`.
 */
export const runtime = 'nodejs';
export const maxDuration = 30;

/** Durée de validité de l'autorisation : de quoi déposer 40 Mo sur une connexion lente. */
const SIGNED_URL_TTL_S = 20 * 60;

export async function POST(req: NextRequest) {
  if (!(await validateSupabaseToken(getBearerToken(req)))) {
    return NextResponse.json({ error: 'Session expirée : reconnectez-vous.' }, { status: 401 });
  }
  const { accountId, accessKey, secretKey, bucket, publicUrl } = await getR2Config();
  if (!accountId || !accessKey || !secretKey || !bucket || !publicUrl) {
    return NextResponse.json({ error: 'Stockage des médias (Cloudflare R2) non configuré : Réglages › Clés API.' }, { status: 501 });
  }
  if (req.nextUrl.searchParams.get('action') !== 'sign') {
    return NextResponse.json({ error: 'Action inconnue.' }, { status: 400 });
  }

  const s3 = new S3Client({
    region: 'auto',
    endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
    credentials: { accessKeyId: accessKey, secretAccessKey: secretKey },
    forcePathStyle: true,
  });

  // Le nom du fichier est fabriqué ici : le navigateur ne choisit jamais où il écrit.
  const key = `social/${new Date().toISOString().slice(0, 10)}/${Date.now()}-${crypto.randomUUID().slice(0, 8)}.mp4`;

  try {
    // La signature ne couvre que l'hôte (`SignedHeaders=host`) : `ContentType`
    // ne verrouille rien, c'est l'en-tête envoyé par le navigateur qui fixe le
    // type sous lequel R2 enregistre le fichier — d'où le même `video/mp4` des
    // deux côtés. Tout en-tête ajouté ici doit donc l'être aussi dans
    // `uploadMp4`, et autorisé dans la règle CORS du bucket.
    const uploadUrl = await getSignedUrl(
      s3,
      new PutObjectCommand({ Bucket: bucket, Key: key, ContentType: 'video/mp4' }),
      { expiresIn: SIGNED_URL_TTL_S },
    );
    return NextResponse.json({ key, uploadUrl, publicUrl: `${publicUrl.replace(/\/+$/, '')}/${key}` });
  } catch (err: any) {
    console.error('[social/video]', err);
    return NextResponse.json({ error: `Autorisation de dépôt refusée par R2 : ${err?.message || 'erreur'}` }, { status: 502 });
  }
}
