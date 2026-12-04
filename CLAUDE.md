# Emmanuelle Esthétique — Projet Dev

Site web d'Emmanuelle : institut de beauté et bien-être en **cabine privée** à
Palézieux-Gare (Vaud, Suisse), autour de la cosmétique marine **Phytomer**.
Soins du visage, rituels et massages du corps, mains et pieds, beauté du regard,
épilation cire douce et sucre, bons cadeaux. La carte de référence est
`src/constants/carteSoins.ts` (septembre 2026) — ni Head Spa ni ateliers ni cours
de maquillage n'y figurent.

⚠️ Le `.env` de ce dépôt a été copié depuis le projet d'origine et peut encore
pointer sur **une autre base Supabase**. Vérifier `NEXT_PUBLIC_SUPABASE_URL`
avant toute écriture (seeder, admin) : le bouton « Pages par défaut » de
`/admin/pages` fait un upsert par slug et écraserait les pages du projet visé.

Ce dépôt est aussi la base d'un **template réutilisable** pour de futurs sites
(module system, coordonnées d'entreprise et branding pilotables depuis l'admin —
voir "Modules & template" ci-dessous).

## Stack technique

- Next.js 16 (App Router) + React 19 + TypeScript
- Tailwind CSS v4 (config via `@theme` dans `src/index.css`, pas de `tailwind.config.*`)
- Supabase (base de données + auth)
- Stripe (paiement des inscriptions événements)
- Cloudflare R2 (stockage médias) + Resend (e-mails transactionnels)
- Anthropic Claude / Google Gemini (génération IA d'article, SEO)
- `@react-pdf/renderer` (quittances PDF du module Caisse, rendu serveur Node)
- Déploiement Netlify (`@netlify/plugin-nextjs`)

## Commandes clés

```bash
npm run dev       # Serveur local (next dev)
npm run build     # Build prod Next.js
npm run start     # Serveur prod (après build)
npm run lint      # tsc --noEmit
npm run setup     # Assistant d'installation (coordonnées, modules, .env.local)
```

## Structure

```
src/
  app/            # Routes Next.js App Router
    (public)/     # Pages publiques (layout avec Navbar/Footer)
    admin/        # Back-office (auth Supabase, layout partagé)
    api/          # Route handlers (remplace l'ancien server.ts Express)
  components/     # Composants réutilisables
  services/       # Appels Supabase, Stripe, API
  hooks/          # Custom hooks
  types/          # Types TypeScript
  utils/          # Fonctions utilitaires
  config/         # SITE_CONFIG, modules.ts (feature flags)
  constants/      # SETTINGS_DEFAULTS (valeurs par défaut de la table settings)
supabase/
  migrations/     # Migrations SQL versionnées — seule source de vérité du schéma
scripts/
  setup.mjs       # Assistant d'installation (npm run setup)
```

`supabase/migrations/` couvre **toutes** les tables utilisées par le code. Les
scripts SQL ad-hoc qui traînaient à la racine de `supabase/` (dont ceux du site
précédent : `quiz_*`) ont été supprimés — pour vérifier qu'aucune table
n'échappe aux migrations :

```bash
comm -23 <(grep -rhoE "\.from\('[a-z_]+'\)" src | sed "s/\.from('//;s/')//" | sort -u) <(grep -rhoiE "CREATE TABLE (IF NOT EXISTS )?[a-z_]+" supabase/migrations/ | sed -E 's/.* //' | sort -u)
```

Il n'y a plus de `server.ts` Express ni de prerender Puppeteer : Next.js gère le
SSR/SSG/ISR nativement. `vite_legacy_backup/` (gitignoré, local) est l'ancienne
stack Vite/Express conservée pour référence historique — pas utilisée par l'app.

## Admin : navigation et design (2026-10-16)

- **Menu** (`components/admin/mobile/nav.ts`) : en tête, toujours visibles,
  Tableau de bord · Réservations · Encaisser ; le reste en rubriques repliables
  (Caisse, Gestion, Communication, Site web, Audience, Assistants), une seule
  ouverte à la fois — celle de la page affichée.
- **Tableau de bord** : chiffre d'affaires du mois (en grand), de la semaine et
  du jour (`loadMoney`, même règle `recetteEncaissee` qu'ailleurs), puis
  rendez-vous et demandes. Les statistiques de visites vivent sur `/admin/analytics`.
- **Palette** (`src/theme.css`, `src/app/admin/admin.css`) — cinq familles apparentées :
  **marine** = actions et sélection (accent, couleur du site ; plus d'aplats
  noirs) ; **vert** `growth` (#2C8160) = grands aplats des chiffres clés, contenu
  en blanc (AA) — « être dans le vert » ; **safran** `warm*` = petits accents
  (attention, objectifs, rendez-vous perso), encre marine `warm-ink` dessus ;
  **lagon** = réussite ; **brique** = erreur. `admin.css` remappe les variables
  Tailwind dans l'admin (`amber`→safran, `emerald`→lagon, `sky/blue/violet/purple`
  →marine, `red/rose`→brique) et réduit les gris à trois (`stone-50/100/200`) ;
  l'aperçu `.pb-page` retrouve la palette d'origine. Un aplat vert ne se pose que
  sur une bonne nouvelle (bénéfice négatif → brique, dette des bons → gris).
- **Épuré** : pas de cartes à filet ni d'ombres décoratives — aplats gris
  (`bg-stone-50`) ; les tableaux et listes de données ont fond blanc, filet 1 px
  gris clair (`.data-frame`, ou tout `<table>`) et lignes zébrées (`.zebra`).
- **Chiffres sans cartes** : `Metric` / `MetricStrip` / `ProgressBar` (`onColor`
  sur aplat) / `AnimatedNumber` / `SectionHeading` / `SubNav`
  (`components/admin/ui.tsx`). Un seul chiffre en grand par page.
- **Arrondis très légers : 4 px** pour tout élément `rounded-*` (règle dans
  `admin.css`) ; `rounded-full` seulement pour ce qui est rond (points, avatars,
  interrupteurs). L'aperçu `.pb-page` et les styles en ligne gardent les leurs.
- Couleurs des catégories de soins : `components/admin/categoryColors.ts`, les
  mêmes en caisse et dans le catalogue.

## Modules & template

Le site a un système de modules activables/désactivables depuis
`/admin/settings` (onglet **Modules**) : Blog/Articles, Génération IA d'article,
Événements/Ateliers, Newsletter, Réseaux sociaux, Caisse & facturation. Un
module désactivé disparaît des pages publiques, de la nav et du sitemap, mais
reste modifiable dans l'admin. Voir `src/config/modules.ts`.

Le modèle Claude utilisé par toutes les générations, le niveau de réflexion et
le budget mensuel se règlent dans `/admin/settings` (onglet **IA & Budget**) —
catalogue des modèles et tarifs dans `src/constants/aiModels.ts`.
La consommation est journalisée dans la table `ai_usage` (Anthropic n'expose pas
le solde du compte) et une bannière d'alerte s'affiche dans l'admin dès que le
seuil du budget est atteint.

Les coordonnées d'entreprise (nom, adresse, téléphone, e-mail, gamme de prix), la ligne éditoriale (activité, persona cible, ton de voix, ton de marque, piliers du blog) et le branding (couleurs, polices, logos) sont éditables depuis `/admin/settings` (onglets **Entreprise**, **Éditorial & Marque** et **Design & Style**) — stockés dans la table Supabase `settings`, avec repli sur `src/constants/settings.ts` si absents.

Pour démarrer un nouveau site à partir de ce template : `npm run setup` (coordonnées,
modules, clés de service), puis appliquer `supabase/migrations/*.sql` sur le
nouveau projet Supabase.

## Nom de domaine & stockage des médias

**Domaine.** `emmanuelle-esthetique.ch`, DNS gérés par Netlify (NS1). Aucune
boîte mail sur le domaine (pas de MX) : les e-mails du site partent par Resend
de `emmanuelle@emmanuelle-esthetique.ch` (champ « Adresse d'expédition » d'Admin ›
Clés API, sinon prénom de la gérante sur le domaine ; jamais contact@, mal vu des
filtres anti-spam), au nom de l'institut ; domaine à vérifier chez Resend (sous-domaine
`send.`). Les réponses vont à l'e-mail de l'onglet Entreprise (`defaultSender`,
`services/email.ts`). `SITE_CONFIG.url` (`src/config/site.ts`)
résout dans cet ordre : `NEXT_PUBLIC_SITE_URL` → `URL` (injecté par Netlify,
**serveur uniquement**) → repli sur l'URL Netlify.

Seul `NEXT_PUBLIC_SITE_URL` est injecté aussi dans le bundle navigateur — c'est
donc lui qu'il faut définir. Pour changer de domaine :

```bash
netlify env:set NEXT_PUBLIC_SITE_URL "https://le-vrai-domaine.ch"
```

Rien d'autre à changer : canonicals, sitemap, robots.txt, `@id` Schema.org,
Open Graph et liens de partage en découlent tous.

**Médias.** Aucun stockage n'est requis pour faire tourner le site. Les images
s'ajoutent **par URL** depuis la bibliothèque médias de l'admin (bouton
« Ajouter » à côté du champ URL) — utile tant que R2 n'est pas configuré, et
sans rapport avec le nom de domaine.

Pour activer l'upload de fichiers, renseigner les cinq variables R2
(`R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET_NAME`,
`NEXT_PUBLIC_R2_PUBLIC_URL`) en local et sur Netlify. Tant qu'il en manque une,
`/api/upload-media` répond `501` avec la liste des variables absentes au lieu
d'une erreur S3 opaque. Le sous-domaine public `pub-xxxx.r2.dev` d'un bucket
suffit : pas besoin de domaine personnalisé.

## Réservations en ligne (v2, 2026-10-03)

Détail, audit et contrat d'API : `PLAN-RESERVATIONS.md`. Migration :
`supabase/migrations/20261004_reservations_v2.sql` (après `20261003`).

> **Depuis le 2026-10-19, la cliente choisit son heure** (dans les heures d'ouverture),
> un soin et, si elle veut, d'autres soins en plus (soins réservables en ligne ou
> compléments, rangés dans `options` avec `ajoute_par: 'cliente'`). La durée totale
> + **30 min de battement incompressible** bloquent l'agenda dès la demande, qui
> reste `en_attente` jusqu'à ce qu'Emmanuelle la confirme.

- Demande en ligne = `horaire_fixe = true` + `en_attente` + `heure_rdv` choisie ;
  `periode` est déduite de l'heure (coupure des réglages). `horaire_fixe = false` :
  ancienne demande « souple » (matin / après-midi), encore gérée par le moteur.
- Battement : `effectiveBuffer()` = réglage, jamais moins de `MIN_BUFFER_MINUTES`
  (30, `bookingEngine.ts`) ; le réglage refuse aussi moins de 30. Les heures
  proposées = grille (`pas_creneau_minutes`) + le plus tôt possible après un
  rendez-vous ou une indisponibilité (un soin de 70 min fini à 10:10 libère 10:40).
- Création : `checkSlot()` avant l'INSERT, puis re-vérification face aux seuls
  rendez-vous déposés avant (`compareBookings`, ordre `created_at, id`) : de deux
  demandes simultanées sur la même heure, la première reste (409 `creneau_pris`
  pour l'autre). La demande part aussi dans Google Agenda (« [À confirmer] »).
- Le moteur de créneaux est pur et testable : `src/services/bookingEngine.ts`
  (`npx tsx scripts/test-booking-engine.ts`). Tout se calcule en `Europe/Zurich`,
  jamais avec `toISOString().split('T')` (UTC).
- **Prix, durées et options viennent toujours du catalogue côté serveur**, jamais du
  navigateur. Aucune écriture `anon` sur `bookings` : tout passe par `POST /api/bookings`
  (clé de service). La disponibilité est *fail-closed* (503 si la base ne répond pas).
- Les indisponibilités (jour, période, plage horaire) vivent dans `booking_blocks` ;
  `fermetures_exceptionnelles` est un héritage vidé par la migration.
- CRM : rapprochement par e-mail puis téléphone normalisé, **jamais par nom seul**
  (homonymes). Une réservation ne vaut pas consentement publicitaire : cases décochées
  par défaut sur le formulaire.
- E-mails à la cliente : confirmation, déplacement, annulation seulement (jamais de
  renvoi si rien de pertinent n'a changé). Tout texte interpolé est échappé.
- **Textes modifiables** (2026-10-13) : Réglages › Réservations › « E-mails aux
  clientes » (`ClientEmailsSection`). Objet + message par e-mail, mots-clés
  `{prenom}`, `{date}`, `{recapitulatif}`…, `**gras**`, `# titre`. Rangés en JSON
  dans le réglage `booking_email_templates` (seuls les textes modifiés) ; textes
  d'origine, mots-clés et rendu dans `utils/bookingEmails.ts`, partagé par l'envoi
  et l'aperçu. Tout texte saisi est échappé : aucun HTML ne passe.
- **Notification push** à l'institut pour chaque demande en ligne (2026-10-12) :
  Web Push vers les appareils activés dans Réglages › Réservations
  (`PushNotificationsCard`), affichée par `/admin/sw.js`, envoyée par
  `services/pushNotifications.ts`. Clés VAPID et abonnements dans `app_secrets`
  (générées au premier usage — ne jamais les régénérer, les abonnements
  deviendraient muets). Aucune migration ni variable d'environnement. Vise un
  navigateur, pas un numéro : pour un SMS, il faudrait un fournisseur payant.
- **Rappel de la veille** (2026-10-13) : e-mail aux clientes dont le rendez-vous
  confirmé à horaire fixé a lieu le lendemain, chaque jour à 8 h UTC
  (`cron-booking-reminders` → `/api/cron/booking-reminders` →
  `sendDayBeforeReminders`). `rappel_effectue` est réservé avant l'envoi (jamais
  deux rappels), rendu si l'envoi échoue, remis à faux quand le rendez-vous est
  déplacé. Sans e-mail, pas de rappel (WhatsApp/SMS : pas encore branchés).
- **Google Agenda** (2026-10-13) : chaque rendez-vous à horaire fixé (confirmé, en
  attente ou terminé) a un événement dans l'agenda, déplacé ou retiré avec lui ; les
  occupations de cet agenda grisent les créneaux en ligne (FreeBusy). Connexion OAuth
  dans Réglages › Réservations (`GoogleCalendarCard`, `services/googleCalendar.ts`) :
  même client Google que Drive, mais jeton à part (`google_calendar_refresh_token`).
  Le retour de Google est commun (`/api/admin/google-drive/callback`, le `state` signé
  porte la connexion visée) : aucune URI à ajouter dans Google Cloud, seulement l'API
  Google Calendar à activer. Connecter active la synchro et envoie les rendez-vous à
  venir ; le dernier refus de Google s'affiche dans la carte. Avant ce jour, le code
  attendait un jeton d'accès figé jamais saisi : rien n'arrivait dans l'agenda.
- **Rendez-vous perso** (2026-10-16) : dentiste, pause, banque… = une
  indisponibilité **sur une plage horaire** nommée (`booking_blocks` avec
  `heure_debut`/`heure_fin` et `motif` = le titre). Pas de migration : la règle
  est `isPersoBlock()` (`reservations/PersoPanel.tsx`) — plage horaire = perso,
  journée entière = jour fermé (hachuré). Affiché en safran dans l'agenda,
  cliquable pour le modifier (`PATCH /api/admin/booking-blocks/[id]`, mêmes
  contrôles qu'à la création via `parseBlockBody`) ou le supprimer ; bloque la
  réservation en ligne ; les rendez-vous clientes touchés sont signalés, jamais
  annulés. Création : bouton « Rendez-vous perso », ou « Ce n'est pas une
  cliente ? » dans « Nouveau rendez-vous ».
- **Page publique `/reservation`** (refonte du 2026-10-20, styles `rsv-*` dans
  `reservation/reservation.css`) : toute la carte s'affiche, rangée par univers
  (`families.ts` : libellé, photo portrait de la page pilier, cadrage, univers
  associés), avec une barre collante qui suit le défilement (`?category=` y mène).
  « Ajouter » compose la séance (`seance.ts` : offre ou premier soin = soin
  principal, le reste part dans `options`) ; compléments proposés sous le soin
  choisi et dans « Complétez votre séance » ; récapitulatif collant au bureau,
  barre du bas sur mobile. La catégorie API `services` est coupée en « Mains &
  pieds » / « Regard » côté navigateur. Descriptions : celle de la caisse, sinon
  celle de la carte (`carteDescriptionForName`, affichage seulement).
- Pas encore fait : passage « Encaisser » vers la caisse, pièce jointe .ics
  (`sendEmail` ne la gère pas).

## Offres du moment (2026-10-05)

Campagne datée, gérée sur `/admin/offres` : visuel **carré** (1:1, cadré pareil
sur le site, en réservation, en caisse et dans l'admin), titre, description en
texte riche (éditeur Tiptap des blocs texte ; HTML nettoyé par
`offerDescriptionHtml`, les anciennes descriptions en texte brut deviennent des
paragraphes), tarif (+ prix habituel barré), durée, conditions, période, nombre de places,
« réservable en ligne », « publiée » (sinon brouillon). Migration :
`supabase/migrations/20261005_offres_du_moment.sql` — elle étend la table
`monthly_offers` de l'ancienne « offre du mois » et **remplace le corps de
`caisse_create_transaction`** (même signature, + `offer_id` sur les lignes) :
à appliquer après `20260802`, et ne jamais rejouer `20260802` ensuite.

- **La période décide de tout.** Entre `date_debut` et `date_fin` (Zurich,
  incluses), l'offre apparaît d'elle-même : bloc page builder `current_offer`,
  formulaire de réservation (`/reservation?offre=<id>`), tuile en tête du
  catalogue de caisse (bureau et téléphone), catalogue de l'agenda admin
  (`service_id = offre:<uuid>`). C'est la **date du soin** qui doit tomber dans la
  période ; le serveur le revérifie (`loadBookableOffer`, `services/booking.ts`).
- **Les places se déduisent, elles ne se saisissent pas** (vue `monthly_offer_stats`) :
  `places prises = lignes de facture non annulées portant l'offre + réservations
  en attente ou confirmées`. Une réservation encaissée depuis l'agenda passe en
  « terminé » et n'est donc jamais comptée deux fois. Règles pures et testées :
  `src/types/offers.ts`.
- **Complète = expirée pour le public** : elle quitte le site et la réservation
  en ligne. La caisse la garde (les clientes qui ont réservé doivent pouvoir
  être encaissées) et l'affiche « Complet », sans bloquer — comme le stock.
- La dernière place est protégée contre deux réservations simultanées par la même
  re-vérification déterministe que les périodes (`offerPlaceHeld`, rang
  `created_at, id`).
- Une offre citée par une réservation ou une facture **s'archive**, elle ne se
  supprime pas (clé étrangère `RESTRICT` côté facture). « Relancer » crée une
  nouvelle offre avec de nouvelles dates : chaque campagne garde ses compteurs.
  Historique rangé par année (celle du début).
- Rendu « édition limitée » (classes `pb-co-*`, blocks.css) : la section qui
  contient le bloc reçoit `pb-section-offer` (SectionView) — dégradé lagon → marine
  bord à bord, ondes et grande algue `public/images/algue.svg` (vectorielle, nette à
  toute taille) dans `.pb-offer-bg` ; ce décor remplace le fond choisi pour la
  section. Contenu centré. Visuel carré encadré posé PAR-DESSUS la carte (jamais masqué),
  sceau tournant décoratif (algue bleu clair, aucun montant) au coin bas du visuel,
  compte à rebours. Fond de la carte réglable dans le bloc (champ `color` du page
  builder : pastilles de la charte + nuancier) ; sous une luminance de 0.22 le
  texte passe en blanc. La carte redéfinit `--pb-fg` / `--pb-fg-muted` pour rester
  lisible dans une section sombre.
- Le bloc ne contient que son cadre (surtitre, bouton, options) : tout le reste
  vient de la base, lue par `BlockPage` à chaque régénération ISR. Sans offre en
  cours, une section qui ne contient que ce bloc n'est pas rendue du tout.
  `scripts/add-offer-section-home.mjs` (essai par défaut, `--write`) pose la
  section sous l'en-tête de l'accueil — **après** le déploiement du code.

## Réseaux sociaux : Instagram + Facebook (refonte du 2026-10-20)

`/admin/social`, une seule page : la liste, l'éditeur, les comptes. **Une
publication = un visuel + une légende**, publiés sur Instagram et/ou Facebook
tout de suite ou à l'heure choisie. Migration
`20261020_social_publication_fiable.sql` (appliquée en prod le 2026-10-20).
Règles pures et testées : `src/types/social.ts` (`npx tsx scripts/test-social.ts`).
L'ancien Studio (assistant, autopilote, calendrier, ADN de marque, LinkedIn,
fiche Google, génération quotidienne de 3 posts par l'IA) est supprimé : ne pas
le réintroduire.

- **Rédaction** : `services/socialWriting.ts`, un appel IA court à partir d'une
  idée, d'un soin de la carte, d'un article ou d'une offre ; la carte
  (`carteFactsForPrompt`, `utils/blogSilo.ts`) est la seule source de noms et de prix.
- **Visuel aux couleurs du site** (`utils/socialVisual.ts`) : polices, couleur
  principale et logos de « Design & Style », algue `public/images/algue.svg`,
  turquoise `--pb-accent`. Trois mises en page (photo plein cadre, éditorial
  blanc, marine de l'offre du moment), portrait 4:5 ou carré. Le même dessin
  sert à l'aperçu et au **JPEG** déposé sur R2 (`/api/admin/social/visual`) —
  Instagram refuse tout autre format. R2 n'envoie pas de CORS : les photos
  passent par `/api/admin/social/photo` (admin, hôtes de la médiathèque seulement).
- **Légende** : la même pour les deux réseaux ; Instagram reçoit les hashtags,
  Facebook le lien vers la page du site (pas en local) et trois hashtags (`captionFor`).
- **Envoi** (`services/socialPublish.ts`) : une ligne `social_publications` par
  réseau, écrite **par le serveur seul** ; le navigateur ne peut que rédiger,
  archiver, supprimer un brouillon (déclencheur `social_posts_guard`). Un réseau
  n'est publié qu'une fois : UNIQUE (post, réseau), verrou `locked_until`
  conditionné à l'état lu, déclencheur qui interdit de remettre en file un envoi
  publié. Facebook sans réponse → échec « vérifiez la Page avant de relancer »,
  jamais de renvoi automatique. Instagram : conteneur, attente, `media_publish`.
- **Programmation** : `/api/cron/social-publish`, toutes les dix minutes
  (`netlify/functions/cron-social-publish.mjs`), termine aussi les envois laissés
  en cours. Budgets : 25 s depuis l'écran, 20 s pour la tâche (Netlify : 60 s / 30 s).
- **Connexion Meta** (`services/metaConnection.ts`) : OAuth Facebook Login
  (`/api/admin/meta/login` en POST, `callback` protégé par `state`). Jeton
  utilisateur longue durée → jeton de Page (n'expire pas), qui publie sur les
  deux réseaux. **App Secret et jetons dans `app_secrets`, jamais dans `settings`**
  (lisible par tout visiteur : c'est là qu'ils fuyaient avant cette date). Le
  statut est vérifié en direct auprès de Meta (jeton, App Secret, Pages accessibles).
  Version d'API : `GRAPH_VERSION` (`services/metaGraph.ts`), une seule constante.
- Prérequis Meta (affichés dans l'écran Comptes) : adresse de retour
  `https://<domaine>/api/admin/meta/callback` déclarée dans Facebook Login ; la
  personne qui relie est dans « Rôles de l'app » tant que l'app est en mode
  Développement, administre la Page (contrôle total) ; Instagram professionnel
  relié à la Page. App de type Entreprise : « Facebook Login for Business » +
  ID de configuration (champ avancé de l'écran Comptes). Sur Netlify,
  `request.url` est l'adresse interne du déploiement : les retours OAuth passent
  par `publicOrigin()` (`utils/publicOrigin.ts`).

### Cycle hebdomadaire, stories et Reels (2026-10-21)

Migration `20261021_social_plan_stories_reels.sql` (appliquée en prod le
2026-10-21). L'exploitante ne crée rien : elle valide le plan, puis relit.

- **Le jour réglé (mercredi par défaut)**, `/api/cron/social-weekly`
  (`cron-social-weekly.mjs`, chaque matin) propose le plan de la semaine
  suivante sur les créneaux du rythme (`services/socialWeekly.ts` →
  `socialPlan.ts`) et envoie une notification push (lien `?semaine=`). Réglages :
  `social_autopilot`, `social_weekly_day`, `social_rhythm` (table `settings`).
- **Écran « Semaine à préparer »** (`WeekPanel.tsx`) : 1. valider le plan (sujets
  = brouillons avec `planned_at`, `pillar`, `plan_note`) ; 2. préparation dans la
  foulée — textes en parallèle (IA, serveur), puis visuels et Reels **dans le
  navigateur** (`postActions.prepareDraft`), page ouverte ; 3. relecture :
  « Valider » = programmer à `planned_at` (serveur), « Modifier », « Refaire »,
  « Écarter ». État d'une publication : `weekState()` (`types/social.ts`).
- **Stories** : visuel 9:16 (`insets()` : marges des zones d'interface
  d'Instagram), sans légende. Facebook : photo déposée non publiée puis
  `photo_stories` ; Instagram : conteneur `STORIES`.
- **Reels** (`utils/reelRender.ts`) : scènes photo (zoom lent), texte (fond
  marine du site), vidéo Pexels (CORS ouvert), carton final ; encodage
  Mediabunny (versions figées 1.61.3, H.264 + AAC 48 kHz, encodeur AAC de
  secours), métadonnées en tête, `edts` renommé `free` (`utils/mp4Boxes.ts`) —
  Instagram refuse les listes d'éditions. **MP4 déposé par le navigateur
  directement sur R2** (PUT signé par `/api/admin/social/video`, 20 min) :
  jusqu'au 2026-12-04 il montait par morceaux de 5 Mio à travers cette route et
  AUCUN Reel n'est jamais parti — une fonction Netlify encode le corps binaire
  en base64 (+33 %), un morceau de 5 Mio y pèse 6,67 Mio et dépassait le
  plafond de 6 Mo (413 rendu par la plateforme, avant la route). Pas de repli
  par morceaux possible : le maximum qui tienne dans le plafond (4,5 Mio) est
  sous le minimum d'un envoi multipart S3/R2 (5 Mio). Le bucket doit donc
  autoriser PUT depuis le domaine du site — `npx tsx scripts/r2-cors.ts`
  (essai, puis `--write`), ou à la main dans Cloudflare › R2 › Settings › CORS
  Policy si le jeton n'a que les droits sur les objets.
  Facebook : `video_reels` (start → `file_url` sur rupload → finish).
- **Musique** : l'API Meta ne donne pas accès à la musique d'Instagram ; elle est
  intégrée au MP4, depuis la bibliothèque `social_music` (MP3 ≤ 4 Mo, licences
  vérifiées, ex. Pixabay), relue par `/api/admin/social/photo` (R2 sans CORS).
  Banque de vidéos : clé `pexels_api_key` (`app_secrets`, écran Comptes).
- Heures d'audience réelles (`online_followers`) : Meta ne les donne qu'à partir
  de 100 abonnées et avec `instagram_manage_insights` ; d'ici là, le rythme par
  défaut vise un public local (mar./jeu. 18:30, sam. 9:30).

## Puces du site : l'algue

Toutes les listes à puces du site public ont pour puce l'algue de la charte
(`public/images/algue.webp`) : règle unique dans `src/index.css` pour `.pb-prose`
(blocs texte), `.prose` (articles), `.rich-text` (description d'offre),
`.algue-bullets` (anciennes sections) et `ul.algue-list` ; la liste cochée
`.pb-check` (blocks.css) utilise la même image. Les listes numérotées gardent
leurs chiffres.

⚠️ GlobalStyles impose `[data-site-theme] p, li { font-size }` (CSS non
superposé, il bat les utilitaires Tailwind) : un `<p className="text-xs">` du site
public s'affiche à la taille du corps de texte. Utiliser un `<div>`, ou un
sélecteur `[data-site-theme] .pb-page .classe` comme dans blocks.css.

## Caisse, clientèle & facturation

Module **interne** (rien n'est exposé au rôle `anon`), sous `/admin/caisse` :
encaissement, fichier clientes, catalogue de prestations, journal des recettes
et export pour la fiducie. Migrations : `supabase/migrations/20260731_caisse.sql`, puis
`20260801_caisse_bons_cadeaux.sql`, puis
`20260802_caisse_categories_forfaits_stock.sql` — **dans cet ordre**, chacune
remplaçant le corps de `caisse_create_transaction` et `caisse_cancel_transaction`
laissé par la précédente. Rejouer une migration antérieure après une plus
récente ferait perdre les décomptes de stock, voire recréerait une signature de
fonction obsolète que PostgREST ne saurait plus départager.

Ce qui n'est **pas** négociable, parce que le Code des obligations suisse
l'impose (art. 957a « intégralité, chronologie, traçabilité » et art. 958f
« conservation 10 ans ») :

- **Les montants ne se calculent jamais dans le navigateur.** Créer un
  encaissement passe par la fonction Postgres `caisse_create_transaction`, qui
  alloue le numéro de facture et calcule HT/TVA/TTC à partir des lignes. Le
  client n'a ni policy INSERT ni GRANT INSERT sur `transactions`.
- **Numérotation continue par année civile** (`FAC-2026-0001`), allouée par
  `caisse_next_invoice_seq` avec un verrou de ligne — pas une séquence
  Postgres, qui laisserait des trous en cas de rollback.
- **Aucune écriture ne se supprime ni ne se recalcule.** Des triggers
  (`caisse_transactions_guard`, `caisse_items_guard`) refusent le DELETE et
  toute modification du numéro, de la date et des montants. Une erreur se
  corrige par une annulation (`caisse_cancel_transaction`), qui laisse la trace.
- **Les libellés sont figés au moment de la vente** : le nom de la cliente est
  recopié sur la transaction, le libellé et le prix de la prestation sur la
  ligne. Renommer une cliente ou retirer un soin du catalogue ne réécrit donc
  aucune facture déjà émise. C'est aussi pourquoi une fiche cliente citée sur
  une facture est *archivée* et non supprimée.

**Version en vigueur de `caisse_create_transaction` : `20261015_caisse_bons_tva_produits.sql`**
(après `20261005`). Elle émet les bons AVANT les lignes de facture : jusque-là,
la ligne était modifiée après coup pour y lier le bon, ce que
`caisse_items_guard` refuse — aucune vente de bon n'avait jamais abouti. Elle
force aussi le 0 % de TVA tant que `caisse_tva_assujetti` ≠ `'true'`, et accorde
à `authenticated` l'écriture de `products.usage_type`/`contenance`. Tests :
`npx tsx scripts/test-caisse.ts` (règles pures : recette, ventilation du CA, AVS).

⚠️ Sur Supabase, `REVOKE EXECUTE … FROM public` ne retire rien à `anon`, qui
reçoit EXECUTE explicitement par défaut. `20261015_caisse_droits_execution.sql`
a fermé les fonctions SECURITY DEFINER de la caisse à `anon` (avant, la clé
publique suffisait pour créer ou annuler une facture). Toute nouvelle fonction
SECURITY DEFINER doit révoquer `anon` nommément.

**TVA.** 0 % par défaut : l'activité n'est pas assujettie tant que le chiffre
d'affaires reste sous CHF 100'000/an (LTVA art. 10). Les produits gardent un
taux par défaut (8.1 %) pour le jour de l'assujettissement, mais tant qu'elle
ne l'est pas, Postgres facture toutes les lignes à 0 % : une TVA écrite sur une
quittance serait due quand même (LTVA art. 27 al. 2). La structure gère déjà un
taux par ligne — le jour de l'assujettissement, il suffit d'activer la TVA et de
choisir le taux (8.1 / 3.8 / 2.6 %) dans `/admin/settings` → onglet **Caisse**.
Les factures antérieures gardent le leur, elles ne sont jamais recalculées.

**Formatage des montants.** Toujours `de-CH`, jamais `fr-CH` : seul `de-CH`
produit la convention suisse `CHF 1'234.50` (point décimal). `fr-CH` écrirait
`1'234,50 CHF`, avec une virgule qu'aucune fiduciaire n'attend. Les dates, elles,
restent en `fr-CH`. Voir `formatCHF` dans `src/types/caisse.ts`.

**Bons cadeaux.** Vendus soit à un montant libre, soit contre un ou plusieurs
soins de la carte, puis présentés en paiement par leur code `BON-2026-0001`.
Migration : `supabase/migrations/20260801_caisse_bons_cadeaux.sql` — à appliquer
**après** celle de la caisse, dont elle remplace `caisse_create_transaction`.

⚠️ **Un bon ne produit de recette qu'une fois : à sa vente.** Le jour où la
cliente l'utilise, aucun argent n'entre. D'où `transactions.montant_bon`, et la
règle qui gouverne tout le module :

```
recette encaissée = total_ttc - montant_bon      (0 si la facture est annulée)
```

C'est `recetteEncaissee()` dans `src/types/caisse.ts`. **Ne jamais sommer
`total_ttc` pour calculer un CA** — journal, tableau de bord, graphiques et
export passent tous par cette fonction. Le modèle couvre aussi le bon partiel :
bon de CHF 150 sur un soin à CHF 200 → `montant_bon` = 150, mode = twint pour
les 50 restants.

Vendre un bon n'est pas une prestation : en TVA suisse l'impôt est dû à
l'utilisation, pas à la vente, donc la ligne est toujours à 0 %. L'échéance est
figée sur chaque bon à l'émission — changer `caisse_bon_validite_mois` (60 mois
par défaut) n'affecte jamais un bon déjà vendu. Aucune durée minimale n'existe
en droit suisse : un bon est une créance ordinaire, prescrite par 10 ans
(CO art. 127) à défaut d'accord contraire.

**Bons commandés en ligne, payés par TWINT** (2026-10-24, migration
`20261024_bons_commande_en_ligne.sql`, après `20261022` ; ne remplace aucune
fonction de caisse). Page `/bon-cadeau` : montant libre (dès
`bon_en_ligne_montant_min`, 100 par défaut, plafond 2'000) ou soins de la carte
(toute la caisse active sauf abonnements ; un complément ne s'offre pas seul),
bénéficiaire obligatoire, petit mot facultatif (300 caractères, imprimé sur le
bon : `gift_cards.message`).

> **Une commande n'est pas une vente.** Le compte TWINT est direct (lien de
> paiement), sans API : l'exploitante voit l'argent dans son app, puis clique
> « Paiement reçu » (Caisse › Bons cadeaux). Alors seulement
> `bon_commande_confirmer` émet facture (mode `twint`) et bon en une
> transaction, via `caisse_create_transaction`.

- `gift_card_orders` (`CMD-2026-0001`) : écrite par le serveur seul
  (`bon_commande_creer` / `_confirmer`, EXECUTE réservé à `service_role`),
  lue par l'admin. Prix figés depuis le catalogue côté serveur. Contenu
  immuable ; payée ou annulée = état final (déclencheur). Double clic : la
  confirmation renvoie la commande déjà payée sans rien refaire.
- Revenir sur une vente : annuler sa facture au journal (le bon s'annule, la
  commande reste « payée »). Une commande non payée s'annule depuis l'écran.
- **Paiement = lien TWINT pré-rempli** (2026-10-25) : `twintPayUrl` ajoute au
  lien du portail commerçant `&amount=150.00&trxInfo=Bon+cadeau+CMD-…` (notice
  TWINT « personnaliser le lien de paiement »). Écran de paiement : bouton
  officiel `public/images/twint-payer-fr.svg` (version claire) ; sur ordinateur,
  TWINT affiche son propre QR, qui porte montant et référence. **Pas de code QR
  statique** : TWINT le réserve au paiement sur place. Le motif ne porte que la
  référence (TWINT y interdit les données personnelles) ; l'acheteuse peut
  encore modifier les champs, d'où la vérification du montant avant « Paiement
  reçu ». Ne jamais publier le lien seul, sans référence de commande (interdit).
- E-mails (`services/giftOrders.ts`) : instructions de paiement (montant,
  référence, lien pré-rempli) ; à l'institut, e-mail + push ; après paiement, bon et
  quittance en pièces jointes (`sendEmail` gère `attachments`, PDF rendus par
  `services/caissePdf.ts`, partagé avec les routes de téléchargement). Un envoi
  refusé est consigné (`email_erreur`) : bouton « Renvoyer le bon ».
- Réglages (bouton « Réglages » de la section, table `settings`) :
  `bon_en_ligne_actif`, `_montant_min`, `_twint_lien` (`https://go.twint.ch/…`
  seulement, `isTwintPayLink`). L'ancien `_twint_qr` n'est plus lu.
  Ouverte = interrupteur + lien TWINT + module Caisse (`isGiftOrderOpen`) ;
  sinon le parcours cède la place à un renvoi au contact (la page reste indexée).
- Règles pures et testées : `src/types/giftOrders.ts`
  (`npx tsx scripts/test-gift-orders.ts`). Boutons et textes de la page
  `/bon-cadeau` : `scripts/bon-cadeau-en-ligne.mjs` (essai, puis `--write`),
  **après** la mise en ligne et l'ouverture de la vente.
- **Une seule page `/bon-cadeau`** (fusion du 2026-10-25,
  `app/(public)/bon-cadeau/page.tsx`, prioritaire sur `[...slug]`) : en-tête
  (H1) et parcours rendus par le code, puis le contenu de la page `bon-cadeau`
  du page builder (conditions, FAQ ; SEO de la page dans l'admin).
  `/bon-cadeau/commander` redirige en 308 (`next.config.ts`), paramètres
  compris. `scripts/fusion-bon-cadeau.mjs` (essai, puis `--write`, **après** la
  mise en ligne) retire du contenu l'ancien en-tête, les trois cartes et
  l'encart « Commander », que le code affiche déjà.
- **Parcours** (`bon-cadeau/GiftOrderClient.tsx`, styles `gco-*`) :
  quatre écrans (le cadeau → montant ou soins → pour qui → coordonnées), chacun
  une entrée de l'historique (le « retour » du navigateur revient d'un écran),
  puis le paiement sur fond marin. Liens directs : `?famille=corps`,
  `?soin=<id ou nom>`, `?montant=150`, `?type=montant|soins`. Photos de cabine :
  `components/gift/visuals.ts`. Les défilements passent par Lenis
  (`window.__lenis`, posé par `MotionLayer`) : un `scrollTo` natif pendant son
  inertie serait repris, et Lenis ajoute la `scroll-margin` CSS au décalage.
- **Le bon** : PDF « carte de spa » (`components/pdf/BonCadeauDocument.tsx`) —
  photo pleine hauteur, logo clair (`footer_logo`) sur bandeau marine,
  bénéficiaire, soin ou valeur, petit mot, algue en filigrane. **Un bon
  « soins » n'affiche pas de prix** (le soin seulement ; son solde s'il est
  entamé) : seul le bon « montant » montre sa valeur. Photo par défaut
  et algue intégrées (`bonCadeauAssets.ts`, base64) ; autre photo : réglage
  `caisse_bon_image` (JPG/PNG — react-pdf ignore WebP et SVG). Le nom de
  l'acheteuse n'y figure pas (la signature passe par le petit mot). Le même
  dessin en miniature à l'écran : `components/gift/VoucherCard.tsx` (`gv-*`).
- **Bloc `gift_cta`** (« Offrir un bon cadeau », page builder) : photo de
  l'univers, bon en miniature, bouton vers la commande sur cet univers. Posé
  avant la FAQ des pages soins, de la carte et de l'accueil par
  `scripts/add-gift-sections.mjs` (essai, puis `--write`, **après** la mise en
  ligne). Autres liens « Offrir » : icône cadeau sur l'entrée « Bon cadeau » du
  menu, bouton du menu mobile, barre mobile du bas, pied de page, écran de fin
  de réservation (« Offrir ce soin »).

**Abonnements de séances** (2026-10-22, migration `20261022_caisse_abonnements.sql`,
après `20261015_caisse_bons_tva_produits` — elle remplace `caisse_create_transaction`
et `caisse_cancel_transaction`). Une formule = une entrée du catalogue
`services.type = 'abonnement'` (prix, `validite_mois`, 12 par défaut) dont la
composition vit dans `service_forfait_items` : `quantite` = séances au total,
`offertes` = dont offertes (ex. 10 massages + 1 offert, + 1 soin visage offert).

> **La recette entre une fois, à la vente (payée en une fois). Chaque séance
> figure ensuite sur une facture à CHF 0.00.**

- Contrairement au bon (une somme soustraite par `montant_bon`), une séance n'a pas
  de prix propre : la ligne est à zéro, `recetteEncaissee` ne change pas.
- Vente : Postgres reconnaît la formule par son `service_id`, exige une cliente
  (nominatif) et une quantité 1, émet `subscriptions` (ABO-2026-0001, échéance
  figée) + un compteur par soin (`subscription_credits`) AVANT les lignes.
- Séance : ligne avec `subscription_credit_id` (ou `seance_de_ligne` = rang de la
  vente sur le même ticket, première séance le jour de l'achat). Postgres force
  prix 0 et TVA 0, vérifie cliente, échéance et solde sous verrou, et écrit le
  libellé « séance 4/11 (abonnement ABO-…) ». Facture soldée par ses séances →
  mode `abonnement` (refusé s'il reste un montant dû).
- Annulation : rend les séances de la facture ; une vente d'abonnement ne s'annule
  plus dès qu'une séance a été prise sur une autre facture. Prolonger :
  `caisse_subscription_prolonger` (l'échéance d'origine reste).
- Écrans : caisse (bloc « Séance d'abonnement » dès qu'une cliente en a un, bouton
  « Déduire une séance »), `/admin/caisse/abonnements` (séances dues, prolonger),
  fiche cliente, catalogue (bouton « Abonnement »). Exclues de la réservation en
  ligne et de l'agenda (`classifyCatalogRow`). Règles pures dans `types/caisse.ts`
  (`appliquerSeance`, `seanceLabel`, `subscriptionEncours`…), testées.
- Migration vérifiée sur un Postgres PGlite en mémoire (toutes les migrations
  rejouées + scénario), puis appliquée en production le 2026-10-22.

**Corriger une erreur de caisse.** Bouton « Corriger » du journal : la facture
fautive est annulée (elle reste au journal avec son numéro), et l'écran de
caisse rouvre avec son panier pré-rempli via `src/utils/caissePrefill.ts`. La
nouvelle facture porte `corrige_transaction_id` vers l'ancienne. C'est la seule
correction légale — le CO interdit de réécrire une écriture, il exige que
l'erreur *et* sa correction restent visibles.

**Cliente oubliée à l'encaissement** (2026-10-18, migration
`20261018_caisse_cliente_indiquee.sql`, après `20260801`). Une facture payée émise
« Client de passage » peut recevoir sa cliente après coup : journal → « Indiquer la
cliente » (`ClienteDialog`, `indiquerClienteFacture`). Seul le nom change, pas la
date — « Corriger » l'aurait datée du jour. `caisse_transactions_guard` recopie le
nom **depuis la fiche** (jamais un texte du navigateur), date l'ajout dans
`client_indiquee_le` (affiché au journal) et refuse tout changement de cliente sur
une facture émise au nom de quelqu'un ou annulée. Règle pure : `clienteAIndiquer`.
Renommer une fiche ne réécrit toujours aucune facture.

**Web app (PWA).** La caisse s'installe sur l'écran d'accueil du téléphone :
manifeste servi par `src/app/admin/caisse/manifest/route.ts`, déclaré **par le
seul** `src/app/admin/caisse/layout.tsx`. Le site public ne référence aucun
manifeste et ne proposera donc jamais d'être installé — c'est ce qui garde les
deux mondes séparés ; ne pas remonter cette déclaration dans `app/layout.tsx`.

Le `scope` du manifeste s'écrit `/admin/caisse` **sans slash final** : la
correspondance se fait par préfixe de chaîne, et `/admin/caisse/` exclurait
`start_url` lui-même, ce qui rouvrirait l'app dans un onglet ordinaire.

Lancée depuis le raccourci, `useAppMode()` (`src/hooks/useAppMode.ts`) détecte
le mode autonome et `admin/layout.tsx` efface alors la barre latérale et la
topbar ; la navigation passe par `CaisseTabBar`. Icônes générées dans
`public/icons/` (monogramme sauge, plus une variante `maskable` réduite pour le
rognage Android).

**Catalogue : catégories, prestations, forfaits.** Le catalogue vit dans
`services`, rangé par `service_categories` (Épilation, Soins du visage, Soins du
corps, Maquillage, Divers — modifiables depuis `/admin/caisse/prestations`). Les
catégories deviennent les onglets de l'écran d'encaissement ; elles ne figurent
sur **aucune** facture — une ligne ne cite jamais qu'un libellé figé.

Un **forfait** est une prestation à part entière (`services.type = 'forfait'`)
avec son propre prix groupé. Sa composition (`service_forfait_items`) sert
uniquement à le monter dans l'admin et à afficher l'économie offerte : il tombe
dans le panier en **une seule ligne** au prix du forfait. Ne jamais ventiler ce
prix sur ses composantes après coup — le prix groupé n'est pas la somme de ses
parties, et la ventilation inventerait des montants que personne n'a encaissés.
Un forfait ne peut pas en contenir un autre (trigger `caisse_forfait_items_guard`) :
l'imbrication ouvrirait la porte aux cycles.

**Produits & stock.** La marchandise revendue vit dans `products`, distincte des
prestations parce qu'elle a un coût, une marge et un stock.
`/admin/caisse/produits`. La règle qui gouverne cette partie :

> **Le stock ne se saisit pas, il se déduit du journal des mouvements.**

`products.stock` est maintenu par trigger depuis `stock_movements`, append-only
comme le journal des recettes (réception, vente, retour, inventaire, perte ;
quantité signée). La colonne `stock` n'est **pas accordée en UPDATE** au rôle
`authenticated` — un privilège colonne par colonne, pour que la règle ne repose
pas sur la seule discipline du code. Un écart se corrige par
`caisse_stock_inventaire` (on saisit ce qu'on a compté, Postgres archive
l'écart), jamais en réécrivant le compteur : c'est ce qui rend l'écart
explicable devant la fiducie.

Trois conséquences à ne pas défaire :

- **Le coût d'achat est figé sur la ligne de facture** à la vente
  (`transaction_items.prix_achat_unitaire`), au même titre que le libellé et le
  prix. Renégocier un tarif fournisseur ne réécrit jamais une marge passée. La
  marge se calcule avec `ligneMarge()` (`src/types/caisse.ts`), jamais avec le
  `prix_achat_chf` courant de la fiche.
- **Le stock peut passer sous zéro, délibérément.** Refuser une vente parce que
  le compteur dit 0 bloquerait une cliente qui tient le produit en main. La
  caisse affiche l'alerte, l'inventaire rattrape l'écart — la vente passe.
- **La marge n'est pas un chiffre d'affaires** et ne s'ajoute pas au CA. Elle
  porte sur la marchandise *sortie du stock* sur la période, sans la
  proratisation « bon cadeau » appliquée aux recettes : un produit remis contre
  un bon a bien quitté le rayon ce mois-ci.

Comme les clientes, un produit qui a une histoire en stock est **désactivé** et
non supprimé (`deleteOrArchiveProduct`).

**Vente ou cabine : `products.usage_type` fait foi** (`isVenteProduct`), jamais
le nom ni la référence. `vente` → caisse et « Produits vente » ; `cabine`,
`consommable`, `testeur`, `echantillon` → « Stock cabine ». Jusqu'au 2026-10-15
la base refusait d'écrire l'usage : toutes les fiches importées étaient restées
« vente » (flacons cabine vendus à CHF 0 en caisse). `ReclassementCallout`
propose de reprendre l'usage des lignes de facture (`planReclassement`).
**Coût d'un article = `coutAchat()`** : prix d'achat HT + TVA non récupérable
tant que l'activité n'est pas assujettie — valeur du stock, marges, coût matière.
Fiches techniques des soins : `service_supplies.quantite_estimee` = nombre de
soins par flacon (coût par soin = coût du flacon ÷ ce nombre) ; aucun coût
n'est inventé pour un soin sans fiche.

**Entrées en stock : toujours par une facture d'achat**
(`20261015_stock_achats_fiables.sql`, après `20261015_depenses_versements`).
- Facture fournisseur détaillée : Dépenses › « Facture fournisseur → stock »
  (`FactureImportModal`). L'IA lit le PDF ou la photo (`services/invoiceScan.ts`,
  route `/api/admin/expenses/parse`), l'exploitante relit chaque ligne (usage,
  fiche existante ou nouvelle, prix de vente des nouveautés),
  `controlerFactureAchat` (`types/factureAchat.ts`) bloque l'import tant que le
  total des lignes ≠ HT (sauf écart justifié), HT + TVA ≠ TTC, doublon, compte
  ≠ 4xxx, nouveau produit de revente sans prix. La pièce est archivée, puis
  `stock_importer_facture` (Postgres) rejoue ces contrôles et fait TOUT l'import
  en une transaction : dépense, lignes, fiches, réceptions — ou rien.
- Une facture de stock (même fournisseur + n°, non annulée) ne s'importe qu'une
  fois (index unique). Annulée, son stock repart (mouvements inverses) ; elle ne
  se supprime pas et ne se rétablit pas.
- Toute réception porte `stock_movements.expense_id` (facture 4xxx non annulée,
  montant non dépassé) ; une ligne de facture n'entre qu'une fois. Saisie
  manuelle (`caisse_stock_movement`) : réception rattachée ou perte, rien
  d'autre ; un retour cliente se fait en corrigeant sa facture de vente. Pas de
  « stock de départ » à la création d'une fiche : facture ou inventaire.
- L'ancien import (`invoiceParser.ts`, facture Coskyn codée en dur, « lecture »
  du nom de fichier) est supprimé : ne pas le réintroduire. Une prestation citée dans un forfait
refuse d'être supprimée tant qu'elle n'en est pas retirée.

**Export fiducie.** Journal filtrable par mois ou par année, exporté en CSV
(séparateur `;`, BOM UTF-8 — double-clic et ça s'ouvre dans Excel), une ligne
par prestation. Les factures annulées y figurent avec des montants à 0.00 :
la somme de la colonne TTC donne le CA net, et la numérotation reste continue
sous les yeux du comptable. Les colonnes « Nature », « Prix d'achat unitaire »
et « Marge » ne sont renseignées que sur les lignes de marchandise ; la marge
n'entre pas dans le chiffre d'affaires. En modifiant l'export, vérifier que les
lignes de synthèse gardent le bon nombre de colonnes — elles sont positionnelles.

## Dépenses : ticket de caisse photographié (2026-10-08)

`/admin/caisse/depenses` → « Photographier un ticket » (photo ou PDF). Migration
`20261008_depenses_tickets_justificatifs.sql`, **après**
`20260927_finances_depenses_cabine_avs.sql` — appliquées toutes deux en
production le 2026-10-08. Avant cette date, le module Dépenses écrivait dans le
navigateur seulement (`localStorage`) ; `listExpenses` n'affiche plus ces
anciennes saisies locales dès que la base contient une dépense.

- L'IA (`services/receiptScan.ts`, route `/api/admin/expenses/scan`, mode rapide)
  **lit seulement** : fournisseur, adresse, n° IDE, n° de pièce, date, TVA taux par
  taux, mode de paiement, articles, compte proposé. Rien n'est écrit avant que
  l'exploitante ait relu le formulaire (`TicketScanModal`).
- Règles pures et testées dans `src/types/receipts.ts`
  (`npx tsx scripts/test-receipts.ts`) : montants, dates, chiffre de contrôle IDE
  (eCH-0097), ventilation qui tombe juste, alertes.
- **Un ticket ventilé = une dépense par compte**, toutes avec le même
  `justificatif_path`. Les rapports gardent leur règle « une dépense = un compte ».
  Ce qui reste du total est la part privée : **non comptabilisée** (mentionnée
  dans la remarque de la première ligne).
- **Justificatifs dans Google Drive** (`services/googleDrive.ts`) : dossier
  « Justificatifs — <institut> » / année / année-mois du compte Google connecté
  depuis le panneau Drive de la page Dépenses (OAuth, portée `drive.file` : l'app
  ne voit que ses propres fichiers ; jeton dans `app_secrets`). Le dossier se
  partage **en lecture, personne par personne** avec la fiduciaire — jamais de
  lien public (un dépôt sur le CDN R2 public a été écarté pour cette raison).
  L'app OAuth doit être **publiée en production** dans Google Cloud, sinon le
  jeton expire au bout de 7 jours. `justificatif_path = gdrive:<id>`,
  `document_url` = lien Drive.
- Tant que Drive n'est pas connecté, la pièce (JPEG réduit à 2200 px) va dans le
  bucket Supabase **privé** `justificatifs`, lu par lien signé de 5 min.
  `scripts/move-justificatifs-to-drive.ts` (essai, puis `--write`) transfère ces
  pièces vers Drive. Aucune pièce n'est effacée nulle part (CO art. 958f), et
  aucun repli `localStorage` : une pièce qui n'arrive pas en base doit le dire.
- Bouton « Joindre la pièce » sur une dépense sans justificatif (facture
  fournisseur, saisie manuelle).
- Export fiduciaire (CSV `;` + BOM, `utils/expensesExport.ts`) : une ligne par
  dépense avec adresse, IDE, compte, TVA 8.1 / 2.6 / 3.8, justificatif, puis un
  total par compte (lignes de synthèse positionnelles, à la largeur de l'en-tête).
  En fin de ligne : payé et reste dû au 31.12, versements datés.

## Factures d'achat payées en plusieurs fois (2026-10-15)

Migration `20261015_depenses_versements.sql`. Une facture d'achat reste UNE
pièce avec son total : la charge de l'exercice de sa date, quelle que soit la
façon de la payer. Ses paiements vivent dans `expense_payments` :
`date_paiement` NULL = échéance à venir (plan, modifiable, supprimable) ;
renseignée = versement effectué, écriture de trésorerie à SA date, qui ne se
modifie ni ne se supprime (déclencheurs) — une erreur s'annule avec un motif.

- `expenses.statut` / `date_paiement` sont des reflets recalculés par
  `expenses_sync_paiement` (payée = versements ≥ total). Les anciens chemins
  (ticket photographié, saisie « déjà payée », statut changé à la main)
  créent ou annulent les versements eux-mêmes. Une facture qui a reçu un
  versement ne se supprime pas : elle s'annule (ses versements aussi).
- Écran : bouton ✓ d'une dépense → `PaymentsDialog` (échelonner en 2 à 6 fois,
  marquer une échéance payée, versement libre, annulation). Règles pures dans
  `types/finance.ts` (`splitEcheances`, `situationPaiement`,
  `dettesFournisseursAu`, `decaissementsPeriode`).
- Bilan : trésorerie = versements à leur date ; « Dettes fournisseurs » = reste
  dû à la date d'arrêté (31.12, ou aujourd'hui pour l'exercice en cours).
- **Variation de stock** : stock au 01.01 et au 31.12 reconstitués depuis
  `stock_movements` (`valeurStock`, `types/caisse.ts`), au prix de la dernière
  réception, TVA non récupérable comprise tant que l'activité n'est pas
  assujettie. Coût des marchandises = achats − variation. Le chiffre vaut ce que
  vaut le stock enregistré : inventaire physique au 31.12 (bouton Inventaire),
  et toute réception de stock doit correspondre à une facture d'achat.

## CRM : fiche cliente, suivi, promotions

Migration : `supabase/migrations/20260803_crm_clients_promotions.sql`, après
celle des catégories et du stock.

**La fiche cliente** (`/admin/caisse/clients`, clic sur le nom) ouvre un
panneau : date de naissance, notes générales, repères (visites, dernière venue,
encaissé — vue `client_stats`, qui applique `total_ttc - montant_bon` comme
partout ailleurs), accords publicitaires et historique des passages reconstruit
depuis les factures, produits emportés compris.

**Aucune donnée de santé n'est conservée.** Ni allergies, ni observation après
soin : `clients.allergies` et la table `client_notes`, introduites par
`20260803`, sont supprimées par `20260804_retrait_donnees_sante.sql`. C'est une
décision de l'exploitante — le droit suisse ne l'interdit pas, il les classe
comme données sensibles (LPD art. 5 let. c) soumises à consentement explicite et
à des mesures renforcées. Ne pas réintroduire de champ de santé sans elle. Le
champ `clients.notes` qui subsiste est destiné aux préférences et aux habitudes.

**Les promotions** (`/admin/promotions`) fusionnent deux fichiers en une seule
audience dédoublonnée par e-mail : les fiches clientes de la caisse et les
abonnés `subscribers` du site. La fiche cliente l'emporte sur l'abonné — elle
porte un nom, un numéro et un historique.

> **Encaisser quelqu'un n'est pas un consentement publicitaire.**

La LCD (art. 3 al. 1 let. o) exige un accord préalable, l'identification de
l'expéditeur et un refus gratuit et facile. D'où `clients.consent_email` et
`consent_whatsapp`, horodatés et sourcés par le trigger `clients_consent_stamp`
— qui efface la date dès qu'un accord est retiré, pour qu'une fiche ne garde
jamais la trace d'un opt-in qu'elle n'a plus. **Toute audience passe par
`buildAudience()`** (`src/types/promotions.ts`), jamais par un `listClients()`
brut. Un abonné actif du site a consenti en s'inscrivant : sa présence dans
`subscribers` vaut opt-in e-mail même sans case cochée sur la fiche.

`/api/unsubscribe` coupe **les deux** fichiers à la fois — un lien de refus qui
n'en traiterait qu'un laisserait la personne continuer à recevoir des offres.

Trois mécanismes à ne pas défaire :

- **WhatsApp n'envoie rien tout seul.** Un clic ouvre `wa.me` avec le message
  déjà rédigé ; c'est l'utilisatrice qui appuie sur envoyer. L'app ne peut donc
  consigner que l'ouverture de la conversation — d'où le bouton « annuler » sur
  chaque ligne. Le modèle est prêt pour l'API Meta Cloud, seul le connecteur
  manque.
- **L'envoi e-mail se fait par paquets de 12**, la route rendant la main avec
  `remaining` que le navigateur relance. Une fonction Netlify s'arrête à dix
  secondes ; sans découpage, une campagne de trente adresses serait coupée en
  plein milieu. C'est sans danger parce que `promotion_sends` a une contrainte
  `UNIQUE (promotion_id, canal, destinataire)` : personne ne reçoit deux fois,
  même si un appel meurt après l'envoi et avant la réponse.
- **Un échec est journalisé comme un envoi** (`status = 'echec'`), donc pas
  réessayé automatiquement — sinon la boucle s'acharnerait sur une adresse
  invalide. La reprise est explicite : bouton « Réessayer » de l'éditeur, qui
  efface les lignes en échec.

La route serveur recalcule l'audience à partir du segment enregistré et
n'accepte **jamais** une liste de destinataires venue du navigateur : une page
restée ouverte enverrait à une audience périmée, et rien n'empêcherait d'écrire
une liste à la main.

## E-mails & désinscription

Tous les liens de désinscription sont signés en HMAC-SHA256 avec `UNSUB_SECRET`
(`src/utils/unsubToken.ts`). Ce secret **n'a pas de repli** : signer avec une
clé vide rendrait le lien reproductible, donc n'importe qui pourrait désinscrire
l'adresse d'un tiers. Tant qu'il n'est pas défini, `/api/send-newsletter` et
`/api/welcome-email` répondent `501` au lieu d'envoyer.

Le générer une fois (`npm run setup` le fait automatiquement) :

```bash
openssl rand -hex 32
```

Ne jamais le faire tourner ensuite : cela invaliderait les liens des e-mails
déjà partis.

## Architecture du site — refonte en silo (2026-09-28)

Le site tient en **11 pages** rangées en silo, au lieu de 18 pages à plat :

```
/                      Accueil
/soins                 La carte des soins & tarifs (hub du silo)
  /soins/visage          Soins du visage Phytomer
  /soins/corps           Rituels & massages du corps
  /soins/mains-et-pieds  Beauté des mains & des pieds
  /soins/regard          Beauté du regard
  /soins/epilation       Épilation cire douce & sucre
/phytomer              La cosmétique marine (page de soutien visage/corps)
/a-propos  /contact  /bon-cadeau  /mentions-legales
```

Règles : une page pilier par catégorie de la carte (pas une page par soin —
chaque soin a son titre, sa durée, son prix et sa FAQ dans sa page pilier) ;
chaque pilier renvoie au hub `/soins`, à `/phytomer` et à une page voisine
pertinente, jamais en vrac. Le blog (module Blog) sert aux articles de soutien
futurs, rattachés à un pilier.

- **URL à plusieurs niveaux** : la route est `(public)/[...slug]`. Le slug stocké
  dans `dynamic_pages` est le chemin complet (`soins/visage`). La clé SEO d'un
  slug imbriqué remplace `/` par `_` (`seo_pages_soins_visage_title`).
- **Une seule source pour la carte** : `src/constants/carteSoins.ts` alimente le
  script de pages, le catalogue Schema.org (`app/layout.tsx`) et `llms.txt`.
  Changer un prix : le modifier là **et** dans la page concernée du page builder
  (les pages gardent leur texte en base).
- **Blocs ajoutés** : `pricelist` (une ligne par soin : nom, durée, prix) et
  `contact_form` (formulaire de message). `/contact` passe par `BlockPage` quand
  la page est en v2.
- **Anciennes URL** : `src/config/legacyRedirects.ts`. La route `[...slug]`
  redirige en 301 **uniquement** quand aucune page publiée ne porte le slug
  demandé — donc rien ne change tant que les anciennes pages sont en ligne.
- **Brouillons** : les pages de la refonte sont enregistrées `brouillon/<slug>`,
  non publiées. `npm run dev:brouillons` (port 5180, dossier de build `.next-drafts`)
  les sert à l'URL définitive avec le menu `navigation_menu_draft` ; ne jamais
  définir `DRAFT_PREVIEW` sur Netlify. Après un changement de menu en base,
  **redémarrer** ce serveur (le cache des réglages est en mémoire côté serveur).
  Il utilise `tsconfig.drafts.json` (qui étend `tsconfig.json` et déclare déjà les types de
  `.next-drafts`) : `tsconfig.json` n'est plus réécrit. `next-env.d.ts` est généré, donc ignoré par git.
- **Reconstruire les brouillons** : `npx tsx scripts/seed-site-v2.ts --write`
  (écrase les brouillons : à ne plus lancer une fois qu'Emmanuelle les retouche).
- **Mise en ligne** : `node scripts/publish-site-v2.mjs` (essai par défaut,
  `--write` pour appliquer, `--rollback <fichier> --write` pour revenir). Lire
  l'ordre des opérations en tête du script : fusionner le code avant de publier.

⚠️ Le bouton « Pages par défaut » de `/admin/pages` (`seederEmmanuelle.ts`) recrée
**l'ancienne** arborescence (Head Spa, ateliers, anciens tarifs) : ne pas l'utiliser
après la mise en ligne.

**SEO (audit du 2026-10-19).** Le sitemap date chaque page par son `updated_at`
(jamais la date du rendu), liste `/reservation`, et n'inclut `/blog` qu'avec au
moins un article publié — sinon `/blog` est `noindex`. Aucune `<meta keywords>`
n'est émise. Le graphe Schema.org (`app/layout.tsx`) lit, en plus des
coordonnées, des réglages sans écran d'admin : `business_owner_bio`,
`business_owner_photo` (une vraie photo, jamais le logo), `business_knows_about`
et `business_images` (une valeur par ligne), `business_payment_accepted` ; le
pays est converti en code ISO (`CH`). Les données de l'audit (titres, H1 et FAQ
de l'accueil, textes alternatifs, page `/venir`) : `scripts/seo-2026-10-19.mjs`.

**Blog = contenu de soutien du silo.** `utils/blogSilo.ts` donne aux deux
prompts d'article (`utils/articleGeneration.ts`, `services/aiTasks/blogPost.ts`)
la carte des soins comme seule source autorisée (noms, durées, prix, pages) et
impose les liens internes vers la page pilier ; aucune cliente, anecdote,
citation ou statistique inventée. La page article retrouve son pilier
(`pillarForArticle` : premier lien `/soins/…`, sinon mots du titre) et le
propose en marge. En-tête de `/blog` : réglages `blog_heading`, `blog_intro`.

## Contenu des pages — page builder v2 (2026-09-26)

Les pages publiques vivent dans la table Supabase `dynamic_pages`. Depuis le
2026-09-26 elles sont rendues et éditées par le **page builder v2**
(`src/components/blocks/`) : sections > colonnes > blocs, canvas cliquable,
glisser-déposer, et des
fonctions de Studio (bibliothèque par intention, annuler/rétablir, IA, médias,
dictée).

**Stockage.** Deux colonnes coexistent :
- `sections` (JSONB, format Studio `{ type, data }`) : **jamais écrite** par le
  nouvel éditeur. C'est ce que lit encore le code en production tant que la
  v2 n'est pas déployée, et c'est le retour arrière.
- `content` (JSONB, format v2) + `content_version` (2 = v2). Ajoutées par
  `supabase/migrations/20260926_page_blocks_content.sql` (à exécuter une fois
  dans le SQL Editor : les clés du site ne permettent pas de DDL).

`resolvePageContent()` (`pageContent.ts`) sert `content` si
`content_version = 2`, sinon convertit `sections` à la volée
(`convert.ts`). Pour figer la conversion en base :
`npx tsx scripts/migrate-pages-to-blocks.ts` (rapport) puis `--write`.
Retour arrière complet : `UPDATE dynamic_pages SET content_version = 1;`.

**Fichiers.**
- `types.ts` — modèle ; `blockMeta.ts` — **source unique** des blocs
  (libellés, champs du formulaire, valeurs par défaut, catégories). Ajouter un
  bloc = un type dans `types.ts`, une entrée dans `blockMeta.ts`, une vue dans
  `BlockRenderer.tsx`. L'inspecteur, la bibliothèque et le schéma IA
  (`aiSchema.ts`) suivent automatiquement.
- `BlockRenderer.tsx` — rendu **sans hook**, côté serveur pour les visiteurs
  (contenu visible sans JavaScript), réutilisé par l'éditeur via la prop
  `editor`. `blocks.css` — styles `pb-*`, couleurs via les variables de la
  charte (`--brand-*` de GlobalStyles) ; crème, sable et lagon ont leurs
  valeurs dans `:root` (`--pb-warm`, `--pb-warm-strong`, `--pb-accent`).
- `presets.ts` — sections prêtes et gabarits de pages ; `validate.ts` —
  normalisation de tout contenu externe (IA) ; `sanitize.ts` — HTML des blocs
  texte.
- `editor/PageBuilder.tsx` — l'éditeur (canvas, inspecteur, bibliothèque, IA,
  sauvegarde auto 1,5 s, Cmd+Z/Cmd+S). Deux entrées : `/admin/pages/edit/[id]`
  et le bouton « Modifier cette page » sur le site (`PageEditGate`, chargé
  seulement pour une admin connectée).
- Mode **Contenu** (par défaut, pour Emmanuelle : textes, images, liens) et
  mode **Mise en page** (colonnes, fonds, espacements, animation). Les champs
  marqués `style: true` dans `blockMeta.ts` n'apparaissent qu'en Mise en page.
- Double-clic sur un texte simple dans le canvas = édition directe
  (attribut `data-pb-field`).
- `legacy_section` : bloc qui rend une section Studio telle quelle (sert aux
  sections sans équivalent et aux fonctions « Derniers articles » /
  « Newsletter »). Le registre Studio n'est chargé que si une page en contient.
- IA : `/api/admin/blocks-ai` (modes `page` et `section`).

L'ancien constructeur Studio (`src/components/pagebuilder/`) reste présent
pour `legacy_section`, la création de page (`/admin/pages/new`) et le seeder
(**Pages par défaut**, qui écrit encore au format Studio : une page déjà en v2
garde son `content`).

## Ton éditorial & prompts IA

Aucun prompt IA ne code en dur l'activité ni le positionnement du site : tous
lisent les réglages **Éditorial & Marque** de `/admin/settings`
(`site_activity_context`, `site_target_persona`, `site_tone_of_voice`,
`site_brand_tone`, `site_blog_topics`), avec repli sur
`src/constants/settings.ts`. Pour changer la voix du site, modifier ces
réglages — pas les fichiers `src/app/api/*` ni `src/utils/*Generation.ts`.

Règle appliquée dans tous les prompts : ne jamais inventer un nom d'offre, un
tarif, un horaire, un diplôme ou une certification qui ne figure pas dans les
réglages.
