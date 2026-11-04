'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'motion/react';
import {
  Plus,
  Sparkles,
  Calendar,
  CheckCircle2,
  Clock,
  Archive,
  Lightbulb,
  PenLine,
  Share2,
  Newspaper,
  Briefcase,
  ArrowRight,
  ChevronRight,
  ChevronLeft,
  Trash2,
  ExternalLink,
  Loader2,
  Wand2,
  GripVertical,
  Check,
  Filter,
  CalendarDays,
  Rocket,
  X,
} from 'lucide-react';
import { supabase } from '../../services/supabase';
import { Badge, Button, LinkButton, Card, PageHeader } from './ui';

export type BoardColumnId = 'idee' | 'en_cours' | 'programmee' | 'publiee' | 'archivee';
export type BoardCategoryId = 'gestion' | 'blog' | 'social' | 'newsletter';
export type HorizonFilter = 'all' | 'today' | 'week';

export interface UnifiedBoardItem {
  id: string;
  sourceTable: 'saved_ideas' | 'articles' | 'social_posts' | 'seo_clusters';
  rawId: string | number;
  title: string;
  subtitle?: string;
  column: BoardColumnId;
  category: BoardCategoryId;
  dueDate?: string | null; // ISO YYYY-MM-DD or full ISO
  dayOfWeek?: number | null; // 1 = Lundi ... 6 = Samedi, 0 = Dimanche
  editHref?: string;
  keyword?: string;
  rawData?: Record<string, any>;
  createdAt?: string;
}

export const BOARD_COLUMNS: {
  id: BoardColumnId;
  label: string;
  shortLabel: string;
  description: string;
  icon: React.ElementType;
  dotColor: string;
  headerBg: string;
  badgeTone: 'neutral' | 'info' | 'warning' | 'success' | 'danger';
}[] = [
  {
    id: 'idee',
    label: 'Idée',
    shortLabel: 'Idées',
    description: 'Sujets, inspirations et tâches à lancer',
    icon: Lightbulb,
    dotColor: 'bg-amber-500',
    headerBg: 'bg-amber-50/70 border-amber-200/60',
    badgeTone: 'warning',
  },
  {
    id: 'en_cours',
    label: 'En cours de réalisation',
    shortLabel: 'En cours',
    description: 'Brouillons et actions en préparation',
    icon: PenLine,
    dotColor: 'bg-sky-600',
    headerBg: 'bg-sky-50/70 border-sky-200/60',
    badgeTone: 'info',
  },
  {
    id: 'programmee',
    label: 'Programmée',
    shortLabel: 'Programmées',
    description: 'Planifiées à une date précise',
    icon: Clock,
    dotColor: 'bg-accent',
    headerBg: 'bg-stone-100/80 border-stone-200/80',
    badgeTone: 'info',
  },
  {
    id: 'publiee',
    label: 'Publiée',
    shortLabel: 'Publiées / Fait',
    description: 'En ligne sur le site ou terminées',
    icon: CheckCircle2,
    dotColor: 'bg-emerald-600',
    headerBg: 'bg-emerald-50/70 border-emerald-200/60',
    badgeTone: 'success',
  },
  {
    id: 'archivee',
    label: 'Archivée',
    shortLabel: 'Archivées',
    description: 'Historique rangé et clôturé',
    icon: Archive,
    dotColor: 'bg-stone-400',
    headerBg: 'bg-stone-100/60 border-stone-200/60',
    badgeTone: 'neutral',
  },
];

export const CATEGORY_META: Record<
  BoardCategoryId,
  { label: string; icon: React.ElementType; pillClass: string; defaultHref: string }
> = {
  gestion: {
    label: 'Gestion & Cabine',
    icon: Briefcase,
    pillClass: 'bg-stone-100 text-stone-800 border-stone-200',
    defaultHref: '/admin/reservations',
  },
  blog: {
    label: 'Article SEO',
    icon: PenLine,
    pillClass: 'bg-emerald-50 text-emerald-800 border-emerald-200/80',
    defaultHref: '/admin/blog',
  },
  social: {
    label: 'Réseaux sociaux',
    icon: Share2,
    pillClass: 'bg-amber-50 text-amber-900 border-amber-200/80',
    defaultHref: '/admin/social',
  },
  newsletter: {
    label: 'Offre & Newsletter',
    icon: Newspaper,
    pillClass: 'bg-sky-50 text-sky-900 border-sky-200/80',
    defaultHref: '/admin/newsletter',
  },
};

const WEEK_DAYS = [
  { day: 1, short: 'Lun', full: 'Lundi' },
  { day: 2, short: 'Mar', full: 'Mardi' },
  { day: 3, short: 'Mer', full: 'Mercredi' },
  { day: 4, short: 'Jeu', full: 'Jeudi' },
  { day: 5, short: 'Ven', full: 'Vendredi' },
  { day: 6, short: 'Sam', full: 'Samedi' },
];

function getStartOfCurrentWeek(): Date {
  const now = new Date();
  const day = now.getDay(); // 0 = Sun, 1 = Mon
  const diff = day === 0 ? -6 : 1 - day;
  const monday = new Date(now);
  monday.setDate(now.getDate() + diff);
  monday.setHours(0, 0, 0, 0);
  return monday;
}

function getDateForWeekday(weekday: number): string {
  const monday = getStartOfCurrentWeek();
  const target = new Date(monday);
  target.setDate(monday.getDate() + (weekday - 1));
  const y = target.getFullYear();
  const m = String(target.getMonth() + 1).padStart(2, '0');
  const d = String(target.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function todayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function isSameDayIso(dateStr: string | null | undefined, targetYmd: string): boolean {
  if (!dateStr) return false;
  return dateStr.slice(0, 10) === targetYmd;
}

function isInCurrentWeek(dateStr: string | null | undefined): boolean {
  if (!dateStr) return false;
  const monday = getStartOfCurrentWeek();
  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);
  sunday.setHours(23, 59, 59, 999);
  const d = new Date(dateStr);
  return d >= monday && d <= sunday;
}

function formatShortDate(dateStr: string | null | undefined): string | null {
  if (!dateStr) return null;
  try {
    const d = new Date(dateStr.length === 10 ? `${dateStr}T12:00:00` : dateStr);
    if (Number.isNaN(d.getTime())) return null;
    const today = todayIso();
    if (dateStr.slice(0, 10) === today) return "Aujourd'hui";
    return d.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' });
  } catch {
    return null;
  }
}

export default function TaskBoardClient({ compact = false }: { compact?: boolean }) {
  const [items, setItems] = useState<UnifiedBoardItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [horizon, setHorizon] = useState<HorizonFilter>('all');
  const [selectedWeekday, setSelectedWeekday] = useState<number | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<BoardCategoryId | 'all'>('all');
  const [showArchived, setShowArchived] = useState(!compact);

  // Drag & Drop state
  const [draggedItemId, setDraggedItemId] = useState<string | null>(null);
  const [dragOverCol, setDragOverCol] = useState<BoardColumnId | null>(null);

  // Action / AI loading state per card
  const [busyCardId, setBusyCardId] = useState<string | null>(null);
  const [generatingRoutine, setGeneratingRoutine] = useState(false);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Modal de création rapide
  const [createOpen, setCreateOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newSubtitle, setNewSubtitle] = useState('');
  const [newCategory, setNewCategory] = useState<BoardCategoryId>('gestion');
  const [newColumn, setNewColumn] = useState<BoardColumnId>('idee');
  const [newDueDate, setNewDueDate] = useState<string>(todayIso());
  const [creating, setCreating] = useState(false);

  const showToast = useCallback((type: 'success' | 'error', text: string) => {
    setToast({ type, text });
    window.setTimeout(() => {
      setToast((prev) => (prev?.text === text ? null : prev));
    }, 4000);
  }, []);

  const loadBoard = useCallback(async () => {
    setLoading(true);
    try {
      const [ideasRes, articlesRes, socialRes, clustersRes] = await Promise.all([
        supabase.from('saved_ideas').select('*').order('created_at', { ascending: false }).limit(120),
        supabase
          .from('articles')
          .select('id, title, slug, category, published, scheduled_at, created_at, meta_description')
          .order('created_at', { ascending: false })
          .limit(60),
        supabase
          .from('social_posts')
          .select('id, headline, caption, status, scheduled_at, published_at, source_kind, kind, created_at')
          .order('created_at', { ascending: false })
          .limit(60),
        supabase
          .from('seo_clusters')
          .select('id, focus_keyword, suggested_title, category, created_at')
          .order('created_at', { ascending: false })
          .limit(20),
      ]);

      const unified: UnifiedBoardItem[] = [];

      // 1. Tâches & idées sauvegardées (`saved_ideas`)
      for (const row of ideasRes.data ?? []) {
        const d = (row.data && typeof row.data === 'object' ? row.data : {}) as Record<string, any>;
        const col: BoardColumnId =
          d.status === 'en_cours' ||
          d.status === 'programmee' ||
          d.status === 'publiee' ||
          d.status === 'archivee'
            ? d.status
            : 'idee';

        let cat: BoardCategoryId = 'gestion';
        if (d.boardCategory === 'blog' || row.type === 'article') cat = 'blog';
        else if (d.boardCategory === 'social' || row.type === 'social') cat = 'social';
        else if (d.boardCategory === 'newsletter' || row.type === 'newsletter') cat = 'newsletter';
        else if (d.boardCategory === 'gestion' || row.type === 'task') cat = 'gestion';

        const dueDate = d.dueDate || null;
        const dayOfWeek = dueDate ? new Date(`${dueDate.slice(0, 10)}T12:00:00`).getDay() : d.dayOfWeek ?? null;

        unified.push({
          id: `idea:${row.id}`,
          sourceTable: 'saved_ideas',
          rawId: row.id,
          title: row.title || d.keyword || 'Idée sans titre',
          subtitle: d.subtitle || d.angle || d.category || undefined,
          column: col,
          category: cat,
          dueDate,
          dayOfWeek,
          editHref: d.editHref || CATEGORY_META[cat].defaultHref,
          keyword: d.keyword || row.title,
          rawData: d,
          createdAt: row.created_at,
        });
      }

      // 2. Articles du blog (`articles`)
      for (const art of articlesRes.data ?? []) {
        let col: BoardColumnId = 'en_cours';
        if (art.category === 'Archive') col = 'archivee';
        else if (art.published) col = 'publiee';
        else if (art.scheduled_at) col = 'programmee';
        else col = 'en_cours';

        const dateRef = art.scheduled_at || art.created_at || null;
        const dayOfWeek = dateRef ? new Date(dateRef).getDay() : null;

        unified.push({
          id: `article:${art.id}`,
          sourceTable: 'articles',
          rawId: art.id,
          title: art.title || 'Article sans titre',
          subtitle: art.category ? `Article · ${art.category}` : 'Article de blog',
          column: col,
          category: 'blog',
          dueDate: dateRef,
          dayOfWeek,
          editHref: `/admin/blog/edit/${art.id}`,
          createdAt: art.created_at,
        });
      }

      // 3. Publications Réseaux Sociaux (`social_posts`)
      for (const post of socialRes.data ?? []) {
        let col: BoardColumnId = 'en_cours';
        if (post.status === 'archived') col = 'archivee';
        else if (post.status === 'published') col = 'publiee';
        else if (post.status === 'scheduled') col = 'programmee';
        else if (!post.caption || post.caption.trim().length < 10) col = 'idee';
        else col = 'en_cours';

        const dateRef = post.scheduled_at || post.published_at || post.created_at || null;
        const dayOfWeek = dateRef ? new Date(dateRef).getDay() : null;
        const kindLabel = post.kind === 'reel' ? 'Reel' : post.kind === 'story' ? 'Story' : 'Post';

        unified.push({
          id: `social:${post.id}`,
          sourceTable: 'social_posts',
          rawId: post.id,
          title: post.headline || (post.caption ? post.caption.slice(0, 65) : 'Publication réseaux sociaux'),
          subtitle: `${kindLabel} Instagram / Facebook`,
          column: col,
          category: 'social',
          dueDate: dateRef,
          dayOfWeek,
          editHref: '/admin/social',
          createdAt: post.created_at,
        });
      }

      // 4. Sujets SEO en file d'attente (`seo_clusters`, non dupliqués)
      const existingTitles = new Set(unified.map((u) => u.title.toLowerCase().trim()));
      for (const cluster of clustersRes.data ?? []) {
        const cTitle = cluster.suggested_title || cluster.focus_keyword || 'Sujet SEO';
        if (existingTitles.has(cTitle.toLowerCase().trim())) continue;
        unified.push({
          id: `cluster:${cluster.id}`,
          sourceTable: 'seo_clusters',
          rawId: cluster.id,
          title: cTitle,
          subtitle: cluster.category ? `Sujet SEO · ${cluster.category}` : 'Sujet SEO à rédiger',
          column: 'idee',
          category: 'blog',
          dueDate: null,
          dayOfWeek: null,
          editHref: '/admin/seo',
          keyword: cluster.focus_keyword || cTitle,
          createdAt: cluster.created_at,
        });
      }

      setItems(unified);
    } catch (err) {
      console.error('[TaskBoard] Erreur de chargement:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadBoard();
  }, [loadBoard]);

  // Déplacer une carte vers une autre colonne
  const moveCardToColumn = useCallback(
    async (item: UnifiedBoardItem, targetCol: BoardColumnId) => {
      if (item.column === targetCol) return;

      // Mise à jour optimiste immédiate
      setItems((prev) =>
        prev.map((it) => (it.id === item.id ? { ...it, column: targetCol } : it))
      );

      try {
        if (item.sourceTable === 'saved_ideas') {
          const nextData = {
            ...(item.rawData ?? {}),
            status: targetCol,
            boardCategory: item.category,
            dueDate:
              targetCol === 'programmee' && !item.dueDate
                ? getDateForWeekday(4) // Jeudi par défaut si programmé sans date
                : item.dueDate,
          };
          const { error } = await supabase
            .from('saved_ideas')
            .update({ data: nextData })
            .eq('id', item.rawId);
          if (error) throw error;
        } else if (item.sourceTable === 'articles') {
          const updates: Record<string, any> = {};
          if (targetCol === 'publiee') {
            updates.published = true;
            updates.scheduled_at = null;
            if (item.subtitle?.includes('Archive')) updates.category = 'Conseils';
          } else if (targetCol === 'programmee') {
            updates.published = false;
            const tomorrow = new Date();
            tomorrow.setDate(tomorrow.getDate() + 1);
            tomorrow.setHours(9, 0, 0, 0);
            updates.scheduled_at = item.dueDate || tomorrow.toISOString();
          } else if (targetCol === 'archivee') {
            updates.published = false;
            updates.scheduled_at = null;
            updates.category = 'Archive';
          } else {
            // idee ou en_cours -> brouillon
            updates.published = false;
            updates.scheduled_at = null;
          }
          const { error } = await supabase.from('articles').update(updates).eq('id', item.rawId);
          if (error) throw error;
        } else if (item.sourceTable === 'social_posts') {
          const updates: Record<string, any> = {};
          if (targetCol === 'publiee') {
            updates.status = 'published';
            updates.published_at = new Date().toISOString();
          } else if (targetCol === 'programmee') {
            updates.status = 'scheduled';
            const tomorrow = new Date();
            tomorrow.setDate(tomorrow.getDate() + 1);
            tomorrow.setHours(18, 0, 0, 0);
            updates.scheduled_at = item.dueDate || tomorrow.toISOString();
          } else if (targetCol === 'archivee') {
            updates.status = 'archived';
          } else {
            updates.status = 'draft';
          }
          const { error } = await supabase.from('social_posts').update(updates).eq('id', item.rawId);
          if (error) throw error;
        } else if (item.sourceTable === 'seo_clusters') {
          // Si on glisse un sujet SEO de seo_clusters vers une autre colonne, on le promeut dans saved_ideas
          const nextData = {
            status: targetCol,
            boardCategory: 'blog',
            keyword: item.keyword || item.title,
            subtitle: item.subtitle || 'Sujet SEO',
            dueDate: todayIso(),
          };
          await supabase.from('saved_ideas').insert({
            type: 'article',
            title: item.title,
            data: nextData,
          });
          await supabase.from('seo_clusters').delete().eq('id', item.rawId);
          void loadBoard();
        }

        const colLabel = BOARD_COLUMNS.find((c) => c.id === targetCol)?.label ?? targetCol;
        showToast('success', `Déplacé dans « ${colLabel} »`);
      } catch (err: any) {
        console.error('[TaskBoard] Erreur lors du déplacement:', err);
        showToast('error', 'Impossible de mettre à jour le statut.');
        void loadBoard();
      }
    },
    [loadBoard, showToast]
  );

  // Action IA 1-clic sur une carte (ex: Rédiger l'article ou Rédiger le post)
  const triggerAiForCard = useCallback(
    async (item: UnifiedBoardItem) => {
      setBusyCardId(item.id);
      try {
        const { data: sessionData } = await supabase.auth.getSession();
        const token = sessionData.session?.access_token || '';

        if (item.category === 'blog') {
          showToast('success', 'Rédaction IA de l’article en cours (env. 20 sec)…');
          const res = await fetch('/api/admin/generate-blog-post', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              ...(token ? { Authorization: `Bearer ${token}` } : {}),
            },
            body: JSON.stringify({
              title: item.title,
              keyword: item.keyword || item.title,
            }),
          });
          const data = await res.json();
          if (!res.ok) throw new Error(data.error || 'Échec de la génération IA');

          const slug =
            (data.suggested_slug || item.title)
              .toLowerCase()
              .normalize('NFD')
              .replace(/[\u0300-\u036f]/g, '')
              .replace(/[^a-z0-9]+/g, '-')
              .replace(/(^-|-$)/g, '') +
            '-' +
            Date.now().toString().slice(-4);

          const plainExcerpt = (data.meta_description || data.content || '')
            .replace(/<[^>]+>/g, ' ')
            .replace(/\s+/g, ' ')
            .trim()
            .slice(0, 200);

          const { error: insertErr } = await supabase
            .from('articles')
            .insert({
              title: data.meta_title || item.title,
              slug,
              content: data.content || `<p>${plainExcerpt}</p>`,
              category: data.category || 'Conseils',
              published: false,
              cover_image:
                'https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=1200&q=80',
              meta_title: data.meta_title || item.title,
              meta_description: data.meta_description || plainExcerpt,
              meta_keywords: data.meta_keywords || item.title,
            });

          if (insertErr) throw insertErr;

          // Supprimer l'idée d'origine pour éviter un doublon avec le vrai brouillon d'article
          if (item.sourceTable === 'saved_ideas') {
            await supabase.from('saved_ideas').delete().eq('id', item.rawId);
          } else if (item.sourceTable === 'seo_clusters') {
            await supabase.from('seo_clusters').delete().eq('id', item.rawId);
          }

          showToast('success', 'Article rédigé et placé dans « En cours de réalisation » !');
          await loadBoard();
        } else if (item.category === 'social') {
          showToast('success', 'Rédaction IA de la publication en cours…');
          const res = await fetch('/api/admin/social/write', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              ...(token ? { Authorization: `Bearer ${token}` } : {}),
            },
            body: JSON.stringify({
              source: { kind: 'idee', text: item.title },
              kind: 'post',
            }),
          });
          const data = await res.json();
          if (!res.ok) throw new Error(data.error || 'Échec de la rédaction IA');

          const { error: postErr } = await supabase.from('social_posts').insert({
            status: 'draft',
            kind: 'post',
            platforms: ['instagram', 'facebook'],
            source_kind: 'idee',
            eyebrow: data.eyebrow || '',
            headline: data.headline || item.title,
            caption: data.caption || item.title,
            hashtags: data.hashtags || '',
            visual_template: 'edito',
          });
          if (postErr) throw postErr;

          if (item.sourceTable === 'saved_ideas') {
            await supabase.from('saved_ideas').delete().eq('id', item.rawId);
          }

          showToast('success', 'Post rédigé et prêt dans « En cours de réalisation » !');
          await loadBoard();
        }
      } catch (err: any) {
        console.error('[TaskBoard] Erreur IA:', err);
        showToast('error', err?.message || 'Erreur lors de la génération IA');
      } finally {
        setBusyCardId(null);
      }
    },
    [loadBoard, showToast]
  );

  // Créer une nouvelle tâche ou idée
  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    setCreating(true);
    try {
      const payload = {
        type: newCategory === 'blog' ? 'article' : newCategory === 'social' ? 'social' : 'task',
        title: newTitle.trim(),
        data: {
          status: newColumn,
          boardCategory: newCategory,
          subtitle: newSubtitle.trim() || CATEGORY_META[newCategory].label,
          dueDate: newDueDate || todayIso(),
          editHref: CATEGORY_META[newCategory].defaultHref,
          keyword: newTitle.trim(),
        },
      };
      const { error } = await supabase.from('saved_ideas').insert(payload);
      if (error) throw error;

      setNewTitle('');
      setNewSubtitle('');
      setCreateOpen(false);
      showToast('success', 'Tâche ajoutée au tableau !');
      await loadBoard();
    } catch (err: any) {
      showToast('error', err?.message || 'Impossible de créer la tâche.');
    } finally {
      setCreating(false);
    }
  };

  // Générer la routine hebdomadaire en 1 clic
  const handleGenerateWeeklyRoutine = async () => {
    setGeneratingRoutine(true);
    try {
      const routineItems = [
        {
          title: 'Confirmer les demandes de RDV & rappels clientes',
          category: 'gestion' as BoardCategoryId,
          status: 'en_cours' as BoardColumnId,
          weekday: 1, // Lundi
          subtitle: 'Routine du lundi · Agenda & réservations',
          href: '/admin/reservations',
        },
        {
          title: 'Idée post Instagram : coulisses ou conseil soin de saison',
          category: 'social' as BoardCategoryId,
          status: 'idee' as BoardColumnId,
          weekday: 2, // Mardi
          subtitle: 'Routine du mardi · Visibilité locale',
          href: '/admin/social',
        },
        {
          title: 'Quels sont les bienfaits d’un soin visage en institut selon la saison ?',
          category: 'blog' as BoardCategoryId,
          status: 'idee' as BoardColumnId,
          weekday: 3, // Mercredi
          subtitle: 'Routine du mercredi · Article SEO Google',
          href: '/admin/blog',
        },
        {
          title: 'Programmer la publication réseaux sociaux du week-end',
          category: 'social' as BoardCategoryId,
          status: 'programmee' as BoardColumnId,
          weekday: 4, // Jeudi
          subtitle: 'Routine du jeudi · Fidélisation',
          href: '/admin/social',
        },
        {
          title: 'Mettre à jour l’offre du moment ou préparer la newsletter',
          category: 'newsletter' as BoardCategoryId,
          status: 'idee' as BoardColumnId,
          weekday: 5, // Vendredi
          subtitle: 'Routine du vendredi · Offres & Clientes',
          href: '/admin/offres',
        },
        {
          title: 'Point caisse & vérification du stock cabine de la semaine',
          category: 'gestion' as BoardCategoryId,
          status: 'programmee' as BoardColumnId,
          weekday: 6, // Samedi
          subtitle: 'Routine du samedi · Gestion & Cockpit',
          href: '/admin/caisse/cockpit',
        },
      ];

      const rowsToInsert = routineItems.map((r) => ({
        type: r.category === 'blog' ? 'article' : r.category === 'social' ? 'social' : 'task',
        title: r.title,
        data: {
          status: r.status,
          boardCategory: r.category,
          subtitle: r.subtitle,
          dueDate: getDateForWeekday(r.weekday),
          dayOfWeek: r.weekday,
          editHref: r.href,
          keyword: r.title,
        },
      }));

      const { error } = await supabase.from('saved_ideas').insert(rowsToInsert);
      if (error) throw error;

      showToast('success', 'Votre plan de la semaine (Lundi → Samedi) est prêt !');
      await loadBoard();
    } catch (err: any) {
      showToast('error', err?.message || 'Impossible de générer la semaine type.');
    } finally {
      setGeneratingRoutine(false);
    }
  };

  // Supprimer une tâche personnalisée
  const handleDeleteIdea = async (item: UnifiedBoardItem) => {
    if (item.sourceTable !== 'saved_ideas') {
      await moveCardToColumn(item, 'archivee');
      return;
    }
    setItems((prev) => prev.filter((it) => it.id !== item.id));
    await supabase.from('saved_ideas').delete().eq('id', item.rawId);
    showToast('success', 'Élément supprimé');
  };

  // Filtrage des cartes selon l'horizon (Tout / Aujourd'hui / Cette semaine + Jour) et la catégorie
  const filteredItems = useMemo(() => {
    const today = todayIso();
    return items.filter((item) => {
      if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;

      if (horizon === 'today') {
        // Aujourd'hui : ce qui est prévu aujourd'hui OU ce qui est en cours de réalisation sans date future
        const isToday = isSameDayIso(item.dueDate, today);
        const isActiveNow = item.column === 'en_cours' && (!item.dueDate || item.dueDate.slice(0, 10) <= today);
        if (!isToday && !isActiveNow) return false;
      } else if (horizon === 'week') {
        const inWeek = isInCurrentWeek(item.dueDate) || !item.dueDate;
        if (!inWeek) return false;
        if (selectedWeekday !== null) {
          const itemDay = item.dueDate
            ? new Date(`${item.dueDate.slice(0, 10)}T12:00:00`).getDay()
            : item.dayOfWeek;
          if (itemDay !== selectedWeekday) return false;
        }
      }

      return true;
    });
  }, [items, categoryFilter, horizon, selectedWeekday]);

  const visibleColumns = useMemo(() => {
    if (compact) {
      return BOARD_COLUMNS.filter((c) => c.id !== 'archivee');
    }
    return showArchived ? BOARD_COLUMNS : BOARD_COLUMNS.filter((c) => c.id !== 'archivee');
  }, [compact, showArchived]);

  // Compteurs rapides
  const countsByCol = useMemo(() => {
    const map: Record<BoardColumnId, number> = {
      idee: 0,
      en_cours: 0,
      programmee: 0,
      publiee: 0,
      archivee: 0,
    };
    for (const it of filteredItems) {
      map[it.column] = (map[it.column] || 0) + 1;
    }
    return map;
  }, [filteredItems]);

  return (
    <div className="space-y-6">
      {!compact && (
        <PageHeader
          title="Tableau des tâches & contenus"
          description="Organisez votre semaine en un coup d’œil : glissez vos idées et vos tâches d’une colonne à l’autre ou laissez l’IA rédiger pour vous."
          actions={
            <>
              <Button
                variant="secondary"
                icon={Wand2}
                loading={generatingRoutine}
                onClick={handleGenerateWeeklyRoutine}
              >
                Remplir ma semaine type
              </Button>
              <Button variant="primary" icon={Plus} onClick={() => setCreateOpen(true)}>
                Nouvelle tâche / idée
              </Button>
            </>
          }
        />
      )}

      {/* Notification flottante */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-[13.5px] font-medium shadow-xs ${
              toast.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : 'bg-red-50 border-red-200 text-red-900'
            }`}
          >
            <span className="flex items-center gap-2">
              <Check size={15} className="shrink-0" />
              {toast.text}
            </span>
            <button
              type="button"
              onClick={() => setToast(null)}
              className="text-current/70 hover:text-current cursor-pointer"
            >
              <X size={15} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Barre de filtres : Horizon (Tout / Aujourd'hui / Cette semaine) + Jours + Catégories */}
      <div className="flex flex-col gap-3 rounded-2xl bg-white border border-stone-200/80 p-3.5 sm:p-4 shadow-[0_1px_3px_rgba(28,25,23,0.03)]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Sélecteur Période (Par jour / Par semaine / Tout) */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-xl bg-stone-100/90 border border-stone-200/70 p-1">
              {(
                [
                  { id: 'all', label: 'Tout voir' },
                  { id: 'today', label: "Aujourd'hui" },
                  { id: 'week', label: 'Cette semaine' },
                ] as const
              ).map((tab) => {
                const active = horizon === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      setHorizon(tab.id);
                      if (tab.id !== 'week') setSelectedWeekday(null);
                    }}
                    className={`h-8 rounded-lg px-3 text-[13px] font-semibold transition-all cursor-pointer ${
                      active
                        ? 'bg-white text-stone-950 shadow-[0_1px_2px_rgba(28,25,23,0.08)]'
                        : 'text-stone-600 hover:text-stone-950'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {/* Jours de la semaine si horizon === 'week' */}
            {horizon === 'week' && (
              <div className="flex items-center gap-1 overflow-x-auto hide-scrollbar">
                <button
                  type="button"
                  onClick={() => setSelectedWeekday(null)}
                  className={`h-8 rounded-lg px-2.5 text-[12.5px] font-semibold transition-colors cursor-pointer ${
                    selectedWeekday === null
                      ? 'bg-stone-900 text-white'
                      : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
                  }`}
                >
                  Lun–Sam
                </button>
                {WEEK_DAYS.map((d) => {
                  const active = selectedWeekday === d.day;
                  return (
                    <button
                      key={d.day}
                      type="button"
                      onClick={() => setSelectedWeekday(active ? null : d.day)}
                      className={`h-8 rounded-lg px-2.5 text-[12.5px] font-semibold transition-colors cursor-pointer ${
                        active
                          ? 'bg-accent text-accent-fg'
                          : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
                      }`}
                    >
                      {d.short}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Filtres par catégorie + bouton Archives / Ajout rapide */}
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'all', label: 'Toutes catégories' },
                { id: 'gestion', label: 'Gestion' },
                { id: 'blog', label: 'Articles SEO' },
                { id: 'social', label: 'Réseaux sociaux' },
                { id: 'newsletter', label: 'Offres & Emails' },
              ] as const
            ).map((cat) => {
              const active = categoryFilter === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategoryFilter(cat.id)}
                  className={`h-8 rounded-lg px-2.5 text-[12.5px] font-medium transition-colors cursor-pointer ${
                    active
                      ? 'bg-stone-900 text-white font-semibold'
                      : 'bg-stone-100/80 text-stone-700 hover:bg-stone-200/70'
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}

            {!compact && (
              <button
                type="button"
                onClick={() => setShowArchived((v) => !v)}
                className={`h-8 rounded-lg px-2.5 text-[12.5px] font-medium border transition-colors cursor-pointer ${
                  showArchived
                    ? 'bg-stone-100 border-stone-300 text-stone-900'
                    : 'bg-white border-stone-200 text-stone-500 hover:text-stone-800'
                }`}
              >
                Archivées ({countsByCol.archivee})
              </button>
            )}

            {compact && (
              <Button size="sm" variant="primary" icon={Plus} onClick={() => setCreateOpen(true)}>
                Ajouter
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Modal / Tiroir d'ajout rapide */}
      <AnimatePresence>
        {createOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <form
              onSubmit={handleCreateTask}
              className="rounded-2xl bg-white border border-stone-200 p-5 shadow-sm space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-[16px] font-bold text-stone-950">
                  Ajouter une tâche ou une idée au tableau
                </h3>
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="rounded-lg p-1 text-stone-500 hover:bg-stone-100 hover:text-stone-900 cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="sm:col-span-2">
                  <label className="block text-[13px] font-semibold text-stone-800 mb-1">
                    Titre de la tâche ou sujet *
                  </label>
                  <input
                    type="text"
                    required
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder="Ex: Publier l'offre soin visage d'automne, Appeler Mme Martin..."
                    className="w-full h-10 rounded-xl border border-stone-300 bg-white px-3.5 text-[14px] text-stone-900 focus:border-accent focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[13px] font-semibold text-stone-800 mb-1">
                    Catégorie
                  </label>
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value as BoardCategoryId)}
                    className="w-full h-10 rounded-xl border border-stone-300 bg-white px-3 text-[14px] text-stone-900 focus:border-accent focus:outline-none"
                  >
                    <option value="gestion">Gestion & Cabine</option>
                    <option value="blog">Article de blog (SEO)</option>
                    <option value="social">Réseaux sociaux (Post / Reel)</option>
                    <option value="newsletter">Offre du moment / Newsletter</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[13px] font-semibold text-stone-800 mb-1">
                    Colonne de départ
                  </label>
                  <select
                    value={newColumn}
                    onChange={(e) => setNewColumn(e.target.value as BoardColumnId)}
                    className="w-full h-10 rounded-xl border border-stone-300 bg-white px-3 text-[14px] text-stone-900 focus:border-accent focus:outline-none"
                  >
                    {BOARD_COLUMNS.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 items-end">
                <div>
                  <label className="block text-[13px] font-semibold text-stone-800 mb-1">
                    Jour prévu (optionnel)
                  </label>
                  <input
                    type="date"
                    value={newDueDate}
                    onChange={(e) => setNewDueDate(e.target.value)}
                    className="w-full h-10 rounded-xl border border-stone-300 bg-white px-3 text-[14px] text-stone-900 focus:border-accent focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[13px] font-semibold text-stone-800 mb-1">
                    Précision / Note courte
                  </label>
                  <input
                    type="text"
                    value={newSubtitle}
                    onChange={(e) => setNewSubtitle(e.target.value)}
                    placeholder="Ex: Mettre en avant le drainage..."
                    className="w-full h-10 rounded-xl border border-stone-300 bg-white px-3.5 text-[14px] text-stone-900 focus:border-accent focus:outline-none"
                  />
                </div>
                <div className="flex justify-end gap-2">
                  <Button type="button" variant="ghost" onClick={() => setCreateOpen(false)}>
                    Annuler
                  </Button>
                  <Button type="submit" variant="primary" loading={creating} icon={Check}>
                    Ajouter au tableau
                  </Button>
                </div>
              </div>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Grille Kanban (5 colonnes glisser-déposer) */}
      <div
        className={`grid grid-cols-1 gap-4 md:grid-cols-2 ${
          visibleColumns.length === 5 ? 'xl:grid-cols-5' : 'xl:grid-cols-4'
        }`}
      >
        {visibleColumns.map((col) => {
          const colItems = filteredItems.filter((it) => it.column === col.id);
          const isOver = dragOverCol === col.id;
          const ColIcon = col.icon;

          return (
            <div
              key={col.id}
              onDragOver={(e) => {
                e.preventDefault();
                if (dragOverCol !== col.id) setDragOverCol(col.id);
              }}
              onDragLeave={() => {
                if (dragOverCol === col.id) setDragOverCol(null);
              }}
              onDrop={(e) => {
                e.preventDefault();
                setDragOverCol(null);
                const droppedId = e.dataTransfer.getData('text/plain') || draggedItemId;
                setDraggedItemId(null);
                if (!droppedId) return;
                const found = items.find((it) => it.id === droppedId);
                if (found) void moveCardToColumn(found, col.id);
              }}
              className={`flex flex-col rounded-2xl border transition-all min-h-[340px] ${
                isOver
                  ? 'bg-accent-soft/40 border-accent ring-2 ring-accent/25'
                  : 'bg-stone-100/65 border-stone-200/80'
              }`}
            >
              {/* En-tête de colonne */}
              <div className="flex items-center justify-between gap-2 px-3.5 pt-3.5 pb-2.5 border-b border-stone-200/60">
                <div className="flex items-center gap-2 min-w-0">
                  <span className={`size-2.5 rounded-full shrink-0 ${col.dotColor}`} />
                  <h3 className="text-[14px] font-bold text-stone-950 truncate">{col.label}</h3>
                </div>
                <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-full bg-white border border-stone-200/80 px-2 text-[12px] font-bold text-stone-700 tabular-nums shadow-2xs">
                  {colItems.length}
                </span>
              </div>

              <p className="px-3.5 pt-1.5 pb-2 text-[12px] text-stone-500">{col.description}</p>

              {/* Liste des cartes */}
              <div className="flex-1 space-y-2.5 px-2.5 pb-3">
                {loading ? (
                  <div className="space-y-2 pt-2">
                    <div className="h-24 rounded-xl bg-white/70 animate-pulse" />
                    <div className="h-20 rounded-xl bg-white/50 animate-pulse" />
                  </div>
                ) : colItems.length === 0 ? (
                  <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-stone-200/90 bg-white/40 px-3 py-8 text-center">
                    <ColIcon size={18} className="text-stone-400 mb-1.5" />
                    <p className="text-[12.5px] font-medium text-stone-500">Aucun élément</p>
                    <p className="text-[11.5px] text-stone-400 mt-0.5">
                      Glissez une carte ici
                    </p>
                  </div>
                ) : (
                  colItems.slice(0, compact ? 4 : 30).map((item) => {
                    const catMeta = CATEGORY_META[item.category];
                    const CatIcon = catMeta.icon;
                    const dateLabel = formatShortDate(item.dueDate);
                    const isBusy = busyCardId === item.id;
                    const colIndex = BOARD_COLUMNS.findIndex((c) => c.id === item.column);
                    const prevCol = colIndex > 0 ? BOARD_COLUMNS[colIndex - 1] : null;
                    const nextCol =
                      colIndex < BOARD_COLUMNS.length - 1 ? BOARD_COLUMNS[colIndex + 1] : null;

                    return (
                      <motion.div
                        layout
                        key={item.id}
                        draggable
                        onDragStart={(e: any) => {
                          setDraggedItemId(item.id);
                          if (e?.dataTransfer) {
                            e.dataTransfer.setData('text/plain', item.id);
                            e.dataTransfer.effectAllowed = 'move';
                          }
                        }}
                        onDragEnd={() => {
                          setDraggedItemId(null);
                          setDragOverCol(null);
                        }}
                        className={`group relative rounded-xl bg-white border border-stone-200/90 p-3.5 shadow-[0_1px_2px_rgba(28,25,23,0.04)] hover:border-stone-300 hover:shadow-sm transition-all cursor-grab active:cursor-grabbing ${
                          draggedItemId === item.id ? 'opacity-40 scale-98' : ''
                        }`}
                      >
                        {/* Ligne du haut : Badge catégorie + Date + Poignée */}
                        <div className="flex items-center justify-between gap-1.5 mb-2">
                          <span
                            className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-semibold ${catMeta.pillClass}`}
                          >
                            <CatIcon size={11} />
                            {catMeta.label}
                          </span>

                          <div className="flex items-center gap-1">
                            {dateLabel && (
                              <span className="inline-flex items-center gap-1 rounded-md bg-stone-100 px-1.5 py-0.5 text-[11px] font-medium text-stone-600">
                                <Calendar size={10} />
                                {dateLabel}
                              </span>
                            )}
                            <GripVertical
                              size={14}
                              className="text-stone-300 group-hover:text-stone-500 transition-colors shrink-0"
                            />
                          </div>
                        </div>

                        {/* Titre & Sous-titre */}
                        <p className="text-[13.5px] font-semibold text-stone-950 leading-snug">
                          {item.title}
                        </p>
                        {item.subtitle && (
                          <p className="mt-1 text-[12px] text-stone-500 line-clamp-1">
                            {item.subtitle}
                          </p>
                        )}

                        {/* Barre d'actions rapides de la carte */}
                        <div className="mt-3 pt-2.5 border-t border-stone-100 flex flex-wrap items-center justify-between gap-1.5">
                          {/* Action IA ou ouverture de l'outil */}
                          <div className="flex items-center gap-1.5">
                            {item.column === 'idee' &&
                            (item.category === 'blog' || item.category === 'social') ? (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => void triggerAiForCard(item)}
                                className="inline-flex items-center gap-1 rounded-lg bg-accent-soft px-2.5 py-1 text-[11.5px] font-semibold text-accent hover:bg-accent hover:text-accent-fg transition-colors cursor-pointer disabled:opacity-50"
                              >
                                {isBusy ? (
                                  <Loader2 size={12} className="animate-spin" />
                                ) : (
                                  <Sparkles size={12} />
                                )}
                                {isBusy ? 'Rédaction…' : 'Rédiger avec l’IA'}
                              </button>
                            ) : item.editHref ? (
                              <Link
                                href={item.editHref}
                                className="inline-flex items-center gap-1 rounded-lg bg-stone-100 px-2.5 py-1 text-[11.5px] font-semibold text-stone-700 hover:bg-stone-200 hover:text-stone-950 transition-colors"
                              >
                                Ouvrir
                                <ExternalLink size={11} />
                              </Link>
                            ) : null}
                          </div>

                          {/* Flèches de déplacement rapide (idéal sur mobile ou sans glisser) */}
                          <div className="flex items-center gap-1 ml-auto">
                            {prevCol && (
                              <button
                                type="button"
                                title={`Reculer vers : ${prevCol.label}`}
                                onClick={() => void moveCardToColumn(item, prevCol.id)}
                                className="inline-flex size-6 items-center justify-center rounded-md text-stone-400 hover:bg-stone-100 hover:text-stone-800 transition-colors cursor-pointer"
                              >
                                <ChevronLeft size={14} />
                              </button>
                            )}
                            {nextCol && (
                              <button
                                type="button"
                                title={`Avancer vers : ${nextCol.label}`}
                                onClick={() => void moveCardToColumn(item, nextCol.id)}
                                className="inline-flex h-6 items-center gap-0.5 rounded-md bg-stone-100 px-1.5 text-[11px] font-semibold text-stone-700 hover:bg-accent hover:text-accent-fg transition-colors cursor-pointer"
                              >
                                <span className="hidden sm:inline">{nextCol.shortLabel}</span>
                                <ChevronRight size={13} />
                              </button>
                            )}
                            {item.sourceTable === 'saved_ideas' && (
                              <button
                                type="button"
                                title="Supprimer"
                                onClick={() => void handleDeleteIdea(item)}
                                className="inline-flex size-6 items-center justify-center rounded-md text-stone-300 hover:bg-red-50 hover:text-red-600 transition-colors cursor-pointer"
                              >
                                <Trash2 size={12} />
                              </button>
                            )}
                          </div>
                        </div>
                      </motion.div>
                    );
                  })
                )}

                {compact && colItems.length > 4 && (
                  <Link
                    href="/admin/taches"
                    className="block text-center py-1.5 text-[12px] font-semibold text-accent hover:underline"
                  >
                    + {colItems.length - 4} autre{colItems.length - 4 > 1 ? 's' : ''} dans cette colonne
                  </Link>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
