'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { AlertTriangle, Check, ChevronRight, Info, Loader2, XCircle, Search, Sparkles, ArrowRight, CornerDownLeft } from 'lucide-react';

/**
 * Kit d'interface du back-office.
 *
 * Un seul endroit décide de la typographie, des contrastes, des rayons et de la
 * place des boutons. Avant, chaque écran réinventait les siens : d'où des
 * libellés en capitales étroites illisibles, du texte gris clair sur blanc, et
 * des boutons d'enregistrement à des endroits différents d'un onglet à l'autre.
 *
 * Trois règles tiennent l'ensemble :
 *
 * 1. **Le texte est lisible avant d'être élégant.** Titres en `stone-900`,
 *    texte courant en `stone-600`, jamais plus clair que `stone-500` pour une
 *    information utile. Les capitales espacées sont réservées aux surtitres de
 *    quelques mots.
 * 2. **L'action principale est toujours au même endroit** — en bas à droite du
 *    bloc qu'elle valide, ou en haut à droite de la page pour une action de
 *    page. Une seule action pleine par écran.
 * 3. **Rien ne flotte.** Tout contenu vit dans une `Card` qui porte son titre
 *    et, s'il y a lieu, son pied d'action.
 */

// ── Boutons ────────────────────────────────────────────────────────────────

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
type ButtonSize = 'sm' | 'md';

const BUTTON_BASE =
  'inline-flex items-center justify-center gap-2 rounded-xl font-semibold whitespace-nowrap transition-all duration-150 ' +
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 focus-visible:ring-offset-2 ' +
  'disabled:opacity-45 disabled:pointer-events-none cursor-pointer';

const BUTTON_VARIANT: Record<ButtonVariant, string> = {
  primary: 'bg-accent text-accent-fg hover:bg-accent-hover border border-transparent shadow-[0_1px_2px_rgba(28,25,23,0.1)]',
  secondary: 'bg-white text-stone-800 border border-stone-200/90 shadow-[0_1px_2px_rgba(28,25,23,0.04)] hover:bg-stone-50 hover:border-stone-300 hover:text-stone-950',
  ghost: 'text-stone-700 hover:bg-stone-100/80 hover:text-stone-950',
  danger: 'bg-red-50 text-red-700 border border-red-200/60 hover:bg-red-100',
};

const BUTTON_SIZE: Record<ButtonSize, string> = {
  // Sous `lg` (téléphone) : 44 px de haut minimum, cible tactile oblige.
  sm: 'h-11 px-3.5 text-[14px] lg:h-8 lg:px-3 lg:text-[13px]',
  md: 'h-11 px-4 text-[15px] lg:h-10 lg:text-[14px]',
};

export function Button({
  variant = 'secondary',
  size = 'md',
  loading = false,
  icon: Icon,
  className = '',
  children,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  icon?: React.ElementType;
}) {
  return (
    <button
      {...props}
      disabled={props.disabled || loading}
      className={`${BUTTON_BASE} ${BUTTON_VARIANT[variant]} ${BUTTON_SIZE[size]} ${className}`}
    >
      {loading ? <Loader2 size={15} className="animate-spin" /> : Icon ? <Icon size={15} /> : null}
      {children}
    </button>
  );
}

export function LinkButton({
  href,
  variant = 'secondary',
  size = 'md',
  icon: Icon,
  className = '',
  children,
  ...props
}: React.ComponentProps<typeof Link> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: React.ElementType;
}) {
  return (
    <Link
      href={href}
      {...props}
      className={`${BUTTON_BASE} ${BUTTON_VARIANT[variant]} ${BUTTON_SIZE[size]} ${className}`}
    >
      {Icon && <Icon size={15} />}
      {children}
    </Link>
  );
}

// ── En-tête de page ────────────────────────────────────────────────────────

export function PageHeader({
  title,
  description,
  actions,
  breadcrumb,
}: {
  title: string;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  breadcrumb?: { label: string; href?: string }[];
}) {
  return (
    // Sous `lg`, l'en-tête mobile affiche déjà le titre : le <h1> reste pour les
    // lecteurs d'écran mais n'est plus répété à l'écran.
    <header className={description || actions || (breadcrumb && breadcrumb.length > 0) ? 'mb-6 lg:mb-8' : 'lg:mb-8'}>
      {breadcrumb && breadcrumb.length > 0 && (
        <nav aria-label="Fil d'Ariane" className="mb-2 flex items-center gap-1.5 text-[13px] font-medium text-stone-500">
          {breadcrumb.map((crumb, i) => (
            <React.Fragment key={`${crumb.label}-${i}`}>
              {i > 0 && <ChevronRight size={13} className="text-stone-400" />}
              {crumb.href ? (
                <Link href={crumb.href} className="hover:text-stone-900 transition-colors">
                  {crumb.label}
                </Link>
              ) : (
                <span className="text-stone-800 font-semibold">{crumb.label}</span>
              )}
            </React.Fragment>
          ))}
        </nav>
      )}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 max-w-3xl">
          <h1 className="sr-only text-[26px] lg:text-[30px] font-bold tracking-tight text-stone-950 leading-tight lg:not-sr-only">{title}</h1>
          {description && <p className="mt-1.5 text-[14.5px] leading-relaxed text-stone-600">{description}</p>}
        </div>
        {actions && <div className="flex shrink-0 flex-wrap items-center gap-2.5">{actions}</div>}
      </div>
    </header>
  );
}

// ── Carte ──────────────────────────────────────────────────────────────────

export function Card({
  children,
  className = '',
  as: Tag = 'section',
  ...props
}: React.HTMLAttributes<HTMLElement> & { as?: React.ElementType }) {
  return (
    <Tag
      {...props}
      className={`rounded-2xl bg-white border border-stone-200/80 shadow-[0_1px_3px_rgba(28,25,23,0.04)] ${className}`}
    >
      {children}
    </Tag>
  );
}

export function CardHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: React.ReactNode;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3 px-5 pt-5 sm:px-6 sm:pt-6">
      <div className="min-w-0">
        <h2 className="text-[17px] font-bold text-stone-950 tracking-tight leading-snug">{title}</h2>
        {description && <p className="mt-1 text-[13.5px] leading-relaxed text-stone-600">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
    </div>
  );
}

export function CardBody({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return <div className={`px-5 py-5 sm:px-6 sm:py-6 ${className}`}>{children}</div>;
}

/** Pied de carte : c'est là, et nulle part ailleurs, que se valide un bloc. */
export function CardFooter({
  children,
  hint,
}: {
  children: React.ReactNode;
  hint?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-stone-100 bg-stone-50/60 px-5 py-3.5 sm:px-6 sm:py-4 rounded-b-2xl">
      <div className="min-w-0 text-[13px] text-stone-600">{hint}</div>
      <div className="flex shrink-0 items-center gap-2">{children}</div>
    </div>
  );
}

// ── Champs ─────────────────────────────────────────────────────────────────

export const inputClass =
  'rounded-lg border border-stone-300 bg-white px-3.5 text-[16px] lg:text-[14px] text-stone-900 placeholder:text-stone-500 ' +
  'transition-colors duration-150 focus:border-accent focus:outline-none focus:ring-3 focus:ring-accent/15 ' +
  'disabled:bg-stone-50 disabled:text-stone-500';

// 44 px sous `lg` (cible tactile), 40 px sur ordinateur.
export const inputHeight = 'h-11 lg:h-10';

/**
 * Largeur pleine par défaut, sauf si l'appelant en impose une.
 *
 * `w-full` inscrit en dur dans la classe de base ne peut pas être surchargé :
 * Tailwind range les utilitaires de largeur dans son propre ordre, pas dans
 * celui de la chaîne, donc un `w-auto` ajouté après restait sans effet — d'où
 * des sélecteurs de filtre qui prenaient toute la ligne au lieu de se ranger
 * côte à côte.
 */
function withWidth(className: string): string {
  return /(^|\s)(w-|min-w-|max-w-|flex-1|basis-)/.test(className) ? className : `w-full ${className}`;
}

export function Field({
  label,
  hint,
  error,
  htmlFor,
  required,
  children,
  className = '',
}: {
  label?: string;
  hint?: React.ReactNode;
  error?: string;
  htmlFor?: string;
  required?: boolean;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`space-y-1.5 ${className}`}>
      {label && (
        <label htmlFor={htmlFor} className="block text-[14px] font-semibold text-stone-900">
          {label}
          {required && <span className="ml-0.5 text-red-600">*</span>}
        </label>
      )}
      {children}
      {hint && !error && <p className="text-[12.5px] leading-relaxed text-stone-600">{hint}</p>}
      {error && (
        <p className="flex items-start gap-1.5 text-[12.5px] font-medium text-red-600">
          <XCircle size={13} className="mt-0.5 shrink-0" /> {error}
        </p>
      )}
    </div>
  );
}

export function Input(props: React.InputHTMLAttributes<HTMLInputElement>) {
  const extra = props.className ?? '';
  return <input {...props} className={withWidth(`${inputClass} ${inputHeight} ${extra}`.trim())} />;
}

export function Textarea(props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const extra = props.className ?? '';
  return <textarea {...props} className={withWidth(`${inputClass} py-2.5 leading-relaxed ${extra}`.trim())} />;
}

export function Select(props: React.SelectHTMLAttributes<HTMLSelectElement>) {
  const extra = props.className ?? '';
  return <select {...props} className={withWidth(`${inputClass} ${inputHeight} pr-8 ${extra}`.trim())} />;
}

export function Toggle({
  checked,
  onChange,
  label,
  disabled,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors cursor-pointer
        before:absolute before:-inset-3 before:content-[''] lg:before:hidden
        focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 focus-visible:ring-offset-2
        disabled:opacity-45 disabled:pointer-events-none ${checked ? 'bg-accent' : 'bg-stone-300'}`}
    >
      <span
        className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
          checked ? 'translate-x-[1.15rem]' : 'translate-x-[0.185rem]'
        }`}
      />
    </button>
  );
}

/** Ligne « libellé + description + interrupteur », alignée partout pareil. */
export function ToggleRow({
  title,
  description,
  checked,
  onChange,
  disabled,
}: {
  title: string;
  description?: React.ReactNode;
  checked: boolean;
  onChange: (next: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <div className="flex items-start justify-between gap-6 py-3.5">
      <div className="min-w-0">
        <p className="text-[15px] font-semibold text-stone-900">{title}</p>
        {description && <p className="mt-0.5 text-[13px] leading-relaxed text-stone-600">{description}</p>}
      </div>
      <div className="pt-0.5">
        <Toggle checked={checked} onChange={onChange} label={title} disabled={disabled} />
      </div>
    </div>
  );
}

// ── Signalements ───────────────────────────────────────────────────────────

type Tone = 'info' | 'success' | 'warning' | 'danger';

const CALLOUT: Record<Tone, { box: string; icon: React.ElementType; iconClass: string }> = {
  // Aplats sans filet : la couleur suffit à dire le ton.
  info: { box: 'bg-stone-50 text-stone-800', icon: Info, iconClass: 'text-stone-600' },
  success: { box: 'bg-emerald-50 text-emerald-900', icon: Check, iconClass: 'text-emerald-700' },
  warning: { box: 'bg-warm-soft text-warm-ink', icon: AlertTriangle, iconClass: 'text-warm-strong' },
  danger: { box: 'bg-red-50 text-red-900', icon: XCircle, iconClass: 'text-red-600' },
};

export function Callout({
  tone = 'info',
  title,
  children,
  actions,
}: {
  tone?: Tone;
  title?: string;
  children?: React.ReactNode;
  actions?: React.ReactNode;
}) {
  const spec = CALLOUT[tone];
  const Icon = spec.icon;
  return (
    <div className={`flex items-start gap-3 rounded-lg px-4 py-3 text-[14px] leading-relaxed ${spec.box}`}>
      <Icon size={15} className={`mt-0.5 shrink-0 ${spec.iconClass}`} />
      <div className="min-w-0 flex-1">
        {title && <p className="font-semibold text-stone-900 mb-0.5">{title}</p>}
        {children}
      </div>
      {actions && <div className="shrink-0">{actions}</div>}
    </div>
  );
}

const BADGE: Record<Tone | 'neutral', string> = {
  neutral: 'bg-stone-100 text-stone-700 ring-stone-200/80',
  info: 'bg-accent-soft text-accent ring-accent/20',
  success: 'bg-emerald-50 text-emerald-800 ring-emerald-200/80',
  warning: 'bg-warm-soft text-warm-ink ring-warm/30',
  danger: 'bg-red-50 text-red-800 ring-red-200/80',
};

export function Badge({
  tone = 'neutral',
  children,
}: {
  tone?: Tone | 'neutral';
  children: React.ReactNode;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[12px] font-semibold tracking-tight ring-1 ring-inset ${BADGE[tone]}`}
    >
      <span className="size-1.5 rounded-full bg-current opacity-80" />
      {children}
    </span>
  );
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon?: React.ElementType;
  title: string;
  description?: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-stone-200 bg-stone-50/50 px-6 py-14 text-center">
      {Icon && (
        <span className="mb-4 grid size-12 place-items-center rounded-2xl bg-white border border-stone-200/80 shadow-xs text-stone-600">
          <Icon size={22} />
        </span>
      )}
      <p className="text-[15px] font-bold text-stone-900">{title}</p>
      {description && <p className="mt-1.5 max-w-md text-[13.5px] leading-relaxed text-stone-600">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

// ── Chiffres ───────────────────────────────────────────────────────────────

type MetricTone = 'default' | 'warm' | 'positive' | 'negative' | 'muted';

const METRIC_TONE: Record<MetricTone, string> = {
  default: 'text-stone-950',
  warm: 'text-warm-ink',
  positive: 'text-emerald-700',
  negative: 'text-red-700',
  muted: 'text-stone-500',
};

const METRIC_SIZE = {
  xl: 'text-[40px] sm:text-[52px] leading-none',
  lg: 'text-[28px] leading-tight',
  md: 'text-[20px] leading-tight',
} as const;

/**
 * Nombre qui monte jusqu'à sa valeur à l'affichage, puis glisse d'une valeur à
 * l'autre quand elle change (≈ 0,7 s, décélération). Les lecteurs d'écran
 * reçoivent directement la valeur finale ; `prefers-reduced-motion` coupe l'animation.
 */
export function AnimatedNumber({
  value,
  format = (n: number) => Math.round(n).toLocaleString('fr-CH'),
  duration = 700,
}: {
  value: number;
  format?: (n: number) => string;
  duration?: number;
}) {
  const [shown, setShown] = React.useState(0);
  // Valeur réellement affichée : une nouvelle cible repart d'ici, sans à-coup.
  const live = React.useRef(0);
  React.useEffect(() => {
    if (!Number.isFinite(value)) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce || live.current === value) {
      live.current = value;
      setShown(value);
      return;
    }
    const a = live.current;
    const start = performance.now();
    let raf = 0;
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / duration);
      const v = a + (value - a) * (1 - Math.pow(1 - p, 3));
      live.current = v;
      setShown(v);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, duration]);
  return (
    <>
      <span aria-hidden="true">{format(shown)}</span>
      <span className="sr-only">{format(value)}</span>
    </>
  );
}

/**
 * Un chiffre, sans carte autour : c'est la taille qui dit l'importance.
 * `xl` pour LE chiffre d'une page (un seul), `lg` pour ses voisins, `md` pour
 * le détail. À poser dans un `<dl>` (voir `MetricStrip`).
 */
export function Metric({
  label,
  value,
  hint,
  size = 'lg',
  tone = 'default',
  loading = false,
  className = '',
}: {
  label: React.ReactNode;
  value: React.ReactNode;
  hint?: React.ReactNode;
  size?: keyof typeof METRIC_SIZE;
  tone?: MetricTone;
  loading?: boolean;
  className?: string;
}) {
  return (
    <div className={`min-w-0 ${className}`}>
      <dt className="text-[14px] font-medium text-stone-600">{label}</dt>
      <dd className={`mt-1.5 font-semibold tracking-tight tabular-nums ${METRIC_SIZE[size]} ${METRIC_TONE[tone]}`}>
        {loading ? <span className="inline-block h-[0.9em] w-32 rounded-md bg-stone-100 animate-pulse align-middle" /> : value}
      </dd>
      {hint && <dd className="mt-1.5 text-[13.5px] leading-snug text-stone-600">{hint}</dd>}
    </div>
  );
}

/**
 * Une rangée de chiffres, sans cartes ni filets : l'espace suffit à les
 * séparer, et des chiffres voisins se lisent d'un regard. Sur téléphone, deux colonnes.
 */
export function MetricStrip({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <dl
      className={`grid grid-cols-2 gap-x-6 gap-y-6 sm:flex sm:flex-wrap sm:gap-x-14 ${className}`}
    >
      {children}
    </dl>
  );
}

/**
 * Barre de progression. `zone` dessine une fourchette cible (en % de `max`),
 * `marker` un repère (seuil). Safran par défaut : c'est une mesure, pas une action.
 */
export function ProgressBar({
  value,
  max = 100,
  tone = 'warm',
  size = 'md',
  zone,
  marker,
  label,
  onColor = false,
  className = '',
}: {
  value: number;
  max?: number;
  tone?: 'warm' | 'accent' | 'positive';
  /** Posée sur un aplat de couleur (vert des chiffres clés) : piste translucide, remplissage blanc. */
  onColor?: boolean;
  size?: 'sm' | 'md' | 'lg';
  zone?: [number, number];
  marker?: { at: number; label: string };
  label: string;
  className?: string;
}) {
  const pct = (v: number) => `${Math.max(0, Math.min(100, (v / max) * 100))}%`;
  const h = size === 'lg' ? 'h-3.5' : size === 'sm' ? 'h-1.5' : 'h-2.5';
  // La barre part de zéro à l'affichage : on voit le chemin parcouru, pas seulement le point d'arrivée.
  const [grown, setGrown] = React.useState(false);
  React.useEffect(() => {
    const id = requestAnimationFrame(() => setGrown(true));
    return () => cancelAnimationFrame(id);
  }, []);
  const fill = onColor ? 'bg-white' : tone === 'accent' ? 'bg-accent' : tone === 'positive' ? 'bg-emerald-600' : 'bg-warm';
  return (
    <div className={`relative ${className}`}>
      <div
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={max}
        aria-valuenow={Math.round(value)}
        className={`relative w-full overflow-hidden rounded-full ${onColor ? 'bg-white/20' : 'bg-stone-100'} ${h}`}
      >
        {zone && (
          <div className={`absolute inset-y-0 ${onColor ? 'bg-white/35' : 'bg-warm-muted/70'}`} style={{ left: pct(zone[0]), width: `calc(${pct(zone[1])} - ${pct(zone[0])})` }} />
        )}
        <div className={`relative h-full rounded-full transition-[width] duration-[900ms] ease-[cubic-bezier(.2,.8,.2,1)] ${fill}`} style={{ width: grown ? pct(value) : '0%' }} />
      </div>
      {marker && (
        <div className={`pointer-events-none absolute -top-1 -bottom-1 w-px ${onColor ? 'bg-white/60' : 'bg-stone-400'}`} style={{ left: pct(marker.at) }} aria-hidden="true">
          <span className={`absolute top-full mt-1.5 -translate-x-1/2 whitespace-nowrap text-[11.5px] font-medium ${onColor ? 'text-white/90' : 'text-stone-500'}`}>{marker.label}</span>
        </div>
      )}
    </div>
  );
}

/** Titre de section sans carte : titre, phrase d'aide, actions alignées à droite. */
export function SectionHeading({
  title,
  description,
  actions,
  id,
}: {
  title: string;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  id?: string;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
      <div className="min-w-0">
        <h2 id={id} className="text-[17px] font-semibold tracking-tight text-stone-950">{title}</h2>
        {description && <p className="mt-0.5 text-[14px] text-stone-600">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
    </div>
  );
}

/**
 * Sous-navigation entre pages sœurs (Prestations · Produits · Cabine) :
 * contrôle segmenté de liens. La page active suit l'URL.
 */
export function SubNav({
  items,
  label,
}: {
  items: { href: string; label: string; icon?: React.ElementType }[];
  label: string;
}) {
  const pathname = usePathname();
  return (
    <nav aria-label={label} className="max-w-full overflow-x-auto hide-scrollbar">
      <div className="inline-flex gap-1 rounded-xl bg-stone-100/90 border border-stone-200/70 p-1">
        {items.map((item) => {
          const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? 'page' : undefined}
              className={`flex h-11 lg:h-9 shrink-0 items-center gap-2 rounded-lg px-3.5 text-[13.5px] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 ${
                active ? 'bg-white font-semibold text-stone-950 shadow-[0_1px_2px_rgba(28,25,23,0.08)]' : 'font-medium text-stone-600 hover:text-stone-950'
              }`}
            >
              {item.icon && <item.icon size={15} aria-hidden="true" />}
              {item.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

// ── Onglets ────────────────────────────────────────────────────────────────

export interface TabItem {
  id: string;
  label: string;
  icon?: React.ElementType;
  description?: string;
}

/**
 * Onglets horizontaux, soulignés.
 *
 * Les anciennes pastilles en capitales étroites étaient à la fois peu
 * contrastées et impossibles à parcourir dès qu'elles passaient à la ligne.
 * Un soulignement lit mieux et supporte le défilement horizontal sur mobile.
 */
export function Tabs({
  items,
  active,
  onChange,
  label,
}: {
  items: TabItem[];
  active: string;
  onChange: (id: string) => void;
  label: string;
}) {
  return (
    <div className="max-w-full">
      <div role="tablist" aria-label={label} className="inline-flex flex-wrap gap-1 rounded-xl bg-stone-100/90 border border-stone-200/70 p-1">
        {items.map((item) => {
          const isActive = item.id === active;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onChange(item.id)}
              className={`flex items-center gap-2 rounded-lg px-3.5 h-11 lg:h-9 text-[13.5px] transition-all cursor-pointer
                focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 ${
                  isActive
                    ? 'bg-white text-stone-950 font-semibold shadow-[0_1px_2px_rgba(28,25,23,0.08)]'
                    : 'text-stone-600 font-medium hover:text-stone-950'
                }`}
            >
              {item.icon && <item.icon size={15} />}
              {item.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/**
 * Navigation de rubriques en colonne, pour les écrans à sections nombreuses.
 *
 * Huit onglets en ligne ne tiennent pas : ils passaient à la ligne et on ne
 * savait plus lequel était actif. En colonne, chaque rubrique garde son nom
 * complet et sa description courte.
 */
export function SideNav({
  items,
  active,
  onChange,
  label,
}: {
  items: TabItem[];
  active: string;
  onChange: (id: string) => void;
  label: string;
}) {
  return (
    <nav aria-label={label} className="lg:sticky lg:top-20">
      <div role="tablist" aria-label={label} className="grid grid-cols-2 gap-2 lg:flex lg:flex-col lg:gap-1">
        {items.map((item) => {
          const isActive = item.id === active;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onChange(item.id)}
              className={`group flex w-full items-start gap-3 rounded-lg px-3 py-3 lg:py-2.5 text-left transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 lg:min-w-0 ${
                isActive ? 'bg-accent-soft' : 'hover:bg-stone-100'
              }`}
            >
              {item.icon && (
                <item.icon
                  size={17}
                  strokeWidth={isActive ? 2.1 : 1.75}
                  className={`mt-0.5 shrink-0 ${isActive ? 'text-accent' : 'text-stone-700'}`}
                />
              )}
              <span className="min-w-0">
                <span className={`block text-[15px] ${isActive ? 'font-semibold text-accent' : 'font-medium text-stone-900'}`}>{item.label}</span>
                {item.description && (
                  <span className="mt-0.5 hidden text-[12.5px] leading-snug text-stone-600 lg:block">
                    {item.description}
                  </span>
                )}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}

// ── Divers ─────────────────────────────────────────────────────────────────

export function Spinner({ label = 'Chargement' }: { label?: string }) {
  return (
    <div className="flex items-center gap-2.5 py-8 text-sm text-stone-700">
      <Loader2 size={16} className="animate-spin text-stone-600" />
      {label}
    </div>
  );
}

/** Message de résultat d'un formulaire, toujours au même endroit et au même ton. */
export function FormMessage({ message }: { message: { type: 'success' | 'error'; text: string } | null }) {
  if (!message) return null;
  return (
    <p
      role="status"
      className={`flex items-center gap-1.5 text-[13px] font-medium ${
        message.type === 'success' ? 'text-emerald-700' : 'text-red-700'
      }`}
    >
      {message.type === 'success' ? <Check size={14} /> : <XCircle size={14} />}
      {message.text}
    </p>
  );
}

export function Kbd({ children }: { children: React.ReactNode }) {
  return (
    <kbd className="inline-flex items-center gap-0.5 rounded-md bg-stone-50 px-1.5 py-0.5 font-sans text-[11px] font-medium text-stone-600">
      {children}
    </kbd>
  );
}

export interface CommandItem {
  id: string;
  name: string;
  category: string;
  path: string;
  icon?: React.ElementType;
}

export function CommandMenu({
  isOpen,
  onClose,
  items,
}: {
  isOpen: boolean;
  onClose: () => void;
  items: CommandItem[];
}) {
  const [query, setQuery] = React.useState('');
  const inputRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 50);
      const handleKeyDown = (e: KeyboardEvent) => {
        if (e.key === 'Escape') onClose();
      };
      window.addEventListener('keydown', handleKeyDown);
      return () => window.removeEventListener('keydown', handleKeyDown);
    }
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const filtered = query.trim() === ''
    ? items.slice(0, 10)
    : items.filter(
        (i) =>
          i.name.toLowerCase().includes(query.toLowerCase()) ||
          i.category.toLowerCase().includes(query.toLowerCase())
      );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Rechercher dans l’administration"
      className="fixed inset-0 z-50 flex items-start justify-center px-4 pt-[max(1rem,env(safe-area-inset-top))] sm:pt-20 bg-stone-900/30 animate-fadein"
    >
      <div
        className="fixed inset-0"
        onClick={onClose}
      />
      <div className="relative w-full max-w-xl rounded-xl bg-white shadow-xl border border-stone-200 overflow-hidden z-10">
        {/* Input */}
        <div className="flex items-center gap-3 px-4 h-14 border-b border-stone-200">
          <Search size={18} className="text-stone-500 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            placeholder="Aller à…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="min-w-0 flex-1 bg-transparent text-[16px] sm:text-[15px] text-stone-900 placeholder:text-stone-500 focus:outline-none"
          />
          <span className="hidden sm:inline-flex"><Kbd>Échap</Kbd></span>
          <button
            type="button"
            onClick={onClose}
            className="-mr-2 h-11 shrink-0 cursor-pointer rounded-lg px-3 text-[15px] font-semibold text-accent sm:hidden"
          >
            Fermer
          </button>
        </div>

        {/* Results */}
        <div className="max-h-[calc(100dvh-9rem)] sm:max-h-80 overflow-y-auto overscroll-contain p-2 space-y-1">
          {filtered.length === 0 ? (
            <div className="py-8 text-center text-xs text-stone-500">
              Aucun résultat trouvé pour "{query}"
            </div>
          ) : (
            filtered.map((item) => (
              <Link
                key={item.id}
                href={item.path}
                onClick={onClose}
                className="group flex min-h-12 items-center justify-between px-3 py-2.5 rounded-xl hover:bg-stone-100 active:bg-stone-100 transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  {item.icon ? (
                    <span className="p-1.5 rounded-lg bg-stone-100 text-stone-700 group-hover:bg-accent group-hover:text-accent-fg transition-colors">
                      <item.icon size={15} />
                    </span>
                  ) : (
                    <Sparkles size={15} className="text-stone-500 shrink-0" />
                  )}
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-stone-900 truncate group-hover:text-stone-900">
                      {item.name}
                    </p>
                    <p className="text-[12px] text-stone-500">{item.category}</p>
                  </div>
                </div>
                <CornerDownLeft size={13} className="text-stone-400 opacity-0 group-hover:opacity-100 transition-opacity" />
              </Link>
            ))
          )}
        </div>

        <div className="hidden sm:flex px-4 py-2.5 bg-stone-50 border-t border-stone-200 items-center justify-between text-[11px] text-stone-500">
          <span><Kbd>⌘K</Kbd> ouvre la recherche partout</span>
          <span>Entrée pour ouvrir</span>
        </div>
      </div>
    </div>
  );
}

