/**
 * Ce qu'un corps de requête ou de réponse peut réellement peser sur Netlify.
 *
 * Une fonction Netlify tourne sur AWS Lambda, dont la charge utile plafonne à
 * 6 Mo — mais le binaire y transite **encodé en base64**, soit +33 %. Le
 * maximum réellement transportable est donc d'environ 4,5 Mio, et non 6 Mo.
 * On s'arrête à 4 Mio pour garder de la marge (en-têtes et enveloppe Lambda).
 *
 * C'est ce plafond, et la différence entre les deux chiffres, qui a empêché
 * tout Reel de partir jusqu'au 2026-12-04 : les morceaux de 5 Mio de la vidéo
 * pesaient 6,67 Mio une fois encodés, et Netlify répondait 413 avant même
 * d'exécuter la route. Un plafond annoncé au-dessus de celui-ci ne protège de
 * rien : la plateforme coupe avant, avec une erreur que personne ne comprend.
 *
 * Le MP4 d'un Reel, lui, ne passe plus par ici : le navigateur le dépose
 * directement sur R2 (`/api/admin/social/video`), sans plafond de ce genre.
 */
export const MAX_NETLIFY_BODY_BYTES = 4 * 1024 * 1024;

/** Le plafond ci-dessus, tel qu'on l'écrit à l'utilisatrice. */
export const MAX_NETLIFY_BODY_LABEL = '4 Mo';
