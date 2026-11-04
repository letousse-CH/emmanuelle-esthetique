import { supabase } from './supabase';
import { getSupabaseAdmin } from '../utils/supabaseAdmin';
import { getAutomaticArticleImages, injectInlineImagesIntoContent } from '../utils/articleImages';
import { getSettingsServer } from './settingsServer';
import { generateBlogPost } from './aiTasks/blogPost';
import { seoIdeas } from '../data/seoIdeas';

export interface AutopilotConfig {
  enabled: boolean;
  frequency: 'weekly_1' | 'weekly_2' | 'monthly_1';
  mode: 'autonomous' | 'review_required';
  lastRunAt: string | null;
  nextRunAt: string | null;
}

export async function getAutopilotConfig(): Promise<AutopilotConfig> {
  const settings = await getSettingsServer([
    'autopilot_enabled',
    'autopilot_frequency',
    'autopilot_mode',
    'autopilot_last_run',
    'autopilot_next_run',
  ]);

  return {
    enabled: settings.autopilot_enabled === 'true',
    frequency: (settings.autopilot_frequency as any) || 'weekly_1',
    mode: (settings.autopilot_mode as any) || 'autonomous',
    lastRunAt: settings.autopilot_last_run || null,
    nextRunAt: settings.autopilot_next_run || calculateNextRunDate(settings.autopilot_frequency || 'weekly_1'),
  };
}

export async function saveAutopilotConfig(config: Partial<AutopilotConfig>): Promise<boolean> {
  const dbClient = getSupabaseAdmin() || supabase;
  const updates: Array<{ key: string; value: string }> = [];

  if (config.enabled !== undefined) {
    updates.push({ key: 'autopilot_enabled', value: config.enabled ? 'true' : 'false' });
  }
  if (config.frequency) {
    updates.push({ key: 'autopilot_frequency', value: config.frequency });
    const nextDate = calculateNextRunDate(config.frequency);
    updates.push({ key: 'autopilot_next_run', value: nextDate });
  }
  if (config.mode) {
    updates.push({ key: 'autopilot_mode', value: config.mode });
  }
  if (config.lastRunAt) {
    updates.push({ key: 'autopilot_last_run', value: config.lastRunAt });
  }
  // La prochaine échéance calculée après un cycle était ignorée.
  if (config.nextRunAt && !config.frequency) {
    updates.push({ key: 'autopilot_next_run', value: config.nextRunAt });
  }

  if (updates.length === 0) return true;
  const { error } = await dbClient.from('settings').upsert(updates, { onConflict: 'key' });
  if (error) throw new Error(`Réglages non enregistrés : ${error.message}`);

  return true;
}

export function calculateNextRunDate(frequency: string): string {
  const now = new Date();
  if (frequency === 'weekly_2') {
    now.setDate(now.getDate() + 3.5);
  } else if (frequency === 'monthly_1') {
    now.setMonth(now.getMonth() + 1);
  } else {
    now.setDate(now.getDate() + 7);
  }
  return now.toISOString();
}

/**
 * Exécute un cycle complet de création autonome (1 Article Long-Form + Visuels HD + 3 Posts Sociaux)
 */
export async function runAutopilotCycle(
  origin: string = '',
): Promise<{ ok: boolean; articleTitle?: string; published?: boolean; error?: string }> {
  const dbClient = getSupabaseAdmin() || supabase;

  try {
    // 1. Chercher le meilleur mot-clé / sujet dans 'seo_clusters', puis 'saved_ideas', puis le catalogue SEO
    const { data: clusters } = await dbClient
      .from('seo_clusters')
      .select('id, focus_keyword, suggested_title, suggested_slug, suggested_intro, opportunity')
      .order('created_at', { ascending: false })
      .limit(1);

    let selectedKeyword = '';
    let selectedTitle = '';
    let selectedSlug = '';
    let selectedIntro = '';
    let clusterIdToClean: string | null = null;
    let savedIdeaIdToClean: string | null = null;

    if (clusters && clusters.length > 0) {
      const top = clusters[0];
      selectedKeyword = top.focus_keyword || top.suggested_title || 'soin esthétique';
      selectedTitle = top.suggested_title || top.focus_keyword;
      selectedSlug = top.suggested_slug || '';
      selectedIntro = top.suggested_intro || top.opportunity || '';
      clusterIdToClean = top.id;
    } else {
      const { data: savedRows } = await dbClient
        .from('saved_ideas')
        .select('id, title, data')
        .eq('type', 'article')
        .order('created_at', { ascending: true })
        .limit(10);

      const pendingIdea = (savedRows ?? []).find((r: any) => {
        const st = r.data?.status;
        return !st || st === 'idee' || st === 'en_cours';
      });

      if (pendingIdea) {
        selectedTitle = pendingIdea.title;
        selectedKeyword = pendingIdea.data?.keyword || pendingIdea.title;
        selectedIntro = pendingIdea.data?.subtitle || pendingIdea.data?.angle || '';
        savedIdeaIdToClean = pendingIdea.id;
      } else {
        // Sélection automatique depuis le catalogue métier ou les prestations de l'institut
        const { data: existingArticles } = await dbClient.from('articles').select('title').limit(100);
        const existingTitles = new Set((existingArticles ?? []).map((a: any) => (a.title || '').toLowerCase().trim()));
        const defaultTopics = [
          {
            suggestedTitle: 'Comment préparer sa peau aux changements de saison en institut ?',
            keyword: 'soin visage institut changement de saison',
            suggestedIntro: 'Découvrez les gestes essentiels et les soins professionnels en cabine pour préserver l’éclat de votre peau toute l’année.',
          },
          {
            suggestedTitle: 'Quels sont les bienfaits d’un soin du visage professionnel en cabine ?',
            keyword: 'bienfaits soin visage en institut',
            suggestedIntro: 'Pourquoi un soin en institut va bien plus loin qu’une routine à la maison : diagnostic, actifs ciblés et détente profonde.',
          },
          {
            suggestedTitle: 'Comment prolonger l’éclat d’un soin esthétique chez soi ?',
            keyword: 'entretenir sa peau après soin institut',
            suggestedIntro: 'Nos conseils pratiques en sortie de cabine pour faire durer les résultats de votre soin jour après jour.',
          },
        ];
        const pool = seoIdeas.length > 0 ? seoIdeas : defaultTopics;
        const fallbackIdea =
          pool.find((idea) => !existingTitles.has(idea.suggestedTitle.toLowerCase().trim())) || pool[0];
        selectedTitle = fallbackIdea.suggestedTitle;
        selectedKeyword = fallbackIdea.keyword;
        selectedIntro = fallbackIdea.suggestedIntro || '';
      }
    }

    if (!selectedSlug) {
      selectedSlug = selectedTitle
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');
    }

    const autopilotConfig = await getAutopilotConfig();
    const publishDirectly = autopilotConfig.mode !== 'review_required';

    // 2. Obtenir l'illustration HD automatique (Couverture + 2 images d'illustration)
    const autoImages = getAutomaticArticleImages(selectedTitle);

    // 3. Rédiger l'article long-form et générer l'ensemble des balises SEO
    let articleHtml = '';
    let metaTitle = selectedTitle;
    let metaDescription = selectedIntro || selectedTitle;
    let metaKeywords = selectedKeyword;
    let category = 'Conseils';
    let aiFailure = '';

    try {
      const data = await generateBlogPost({ title: selectedTitle, keyword: selectedKeyword }, 'quick');
      articleHtml = data.content || '';
      if (data.meta_title) metaTitle = data.meta_title;
      if (data.meta_description) metaDescription = data.meta_description;
      if (data.meta_keywords) metaKeywords = data.meta_keywords;
      if (data.category) category = data.category;
      if (data.suggested_slug) selectedSlug = data.suggested_slug;
    } catch (err: any) {
      aiFailure = err?.message || 'le service IA est indisponible';
    }

    if (!articleHtml) {
      return {
        ok: false,
        error: `La rédaction de l'article n'a pas abouti (${aiFailure || 'réponse vide du service IA'}). Aucun article n'a été créé ; le sujet reste en attente.`,
      };
    }

    const finalHtmlContent = injectInlineImagesIntoContent(articleHtml, autoImages.inlineImages, selectedTitle);

    // 4. Inscrire l'article et TOUTES ses balises SEO dans Supabase 'articles'
    const { data: createdArticle, error: artErr } = await dbClient.from('articles').insert([
      {
        title: selectedTitle,
        slug: `${selectedSlug}-${Date.now().toString(36).slice(-4)}`,
        meta_title: metaTitle,
        meta_description: metaDescription,
        meta_keywords: metaKeywords,
        content: finalHtmlContent,
        category: category,
        cover_image: autoImages.coverImage,
        published: publishDirectly,
      },
    ]).select('id, slug').single();

    if (artErr) throw new Error(artErr.message);

    // 5. Nettoyer le sujet consommé
    if (clusterIdToClean) {
      await dbClient.from('seo_clusters').delete().eq('id', clusterIdToClean);
    }
    if (savedIdeaIdToClean) {
      await dbClient.from('saved_ideas').delete().eq('id', savedIdeaIdToClean);
    }

    // 6. Créer automatiquement la publication réseaux sociaux associée dans `social_posts`
    try {
      await dbClient.from('social_posts').insert({
        status: 'draft',
        kind: 'post',
        platforms: ['instagram', 'facebook'],
        source_kind: 'article',
        source_ref: String(createdArticle?.id || ''),
        eyebrow: 'Nouvel article sur le blog',
        headline: selectedTitle,
        caption: `✨ ${selectedTitle}\n\n${metaDescription}\n\n👉 Découvrez l’article complet sur notre site.`,
        hashtags: `#esthetique #bienetre #soinvisage #conseilsbeaute`,
        photo_url: autoImages.coverImage,
        link_url: createdArticle?.slug ? `/blog/${createdArticle.slug}` : '/blog',
        visual_template: 'edito',
      });
    } catch {
      /* ignore non-critical social draft error */
    }

    // 7. Mettre à jour la date de dernière exécution et prochaine exécution
    const nextDate = calculateNextRunDate(autopilotConfig.frequency);
    await saveAutopilotConfig({ lastRunAt: new Date().toISOString(), nextRunAt: nextDate });

    return { ok: true, articleTitle: selectedTitle, published: publishDirectly };
  } catch (err: any) {
    console.error('[AutopilotCycle] Erreur:', err);
    return { ok: false, error: err.message };
  }
}
