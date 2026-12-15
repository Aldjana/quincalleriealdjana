import logo from '../../../assets/logo-qg-services.webp';

interface BrandMarkProps {
  /** `dark` = texte clair, pour fonds sombres */
  tone?: 'dark' | 'light';
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showTagline?: boolean;
  /** Afficher uniquement le logo, sans le nom */
  logoOnly?: boolean;
}

const logoSizes = {
  sm: 'h-10 w-10',
  md: 'h-11 w-11 sm:h-12 sm:w-12',
  lg: 'h-16 w-16',
  xl: 'h-28 w-28',
};

const wordSizes = {
  sm: 'text-[15px]',
  md: 'text-[17px] sm:text-[19px]',
  lg: 'text-2xl',
  xl: 'text-3xl',
};

export const BrandLogo = ({ className = '' }: { className?: string }) => (
  <img
    src={logo}
    alt="QG Services — Aldjana Business, outillage"
    width={288}
    height={288}
    decoding="async"
    className={`shrink-0 rounded-full object-cover ring-1 ring-black/10 ${className}`}
  />
);

export const BrandMark = ({ tone = 'dark', size = 'md', showTagline = true, logoOnly = false }: BrandMarkProps) => {
  const textColor = tone === 'dark' ? 'text-white' : 'text-ink';
  const subColor = tone === 'dark' ? 'text-white/50' : 'text-slate-500';

  return (
    <span className="flex min-w-0 items-center gap-3">
      <BrandLogo className={`${logoSizes[size]} ${tone === 'dark' ? 'ring-white/15' : ''}`} />
      {!logoOnly && (
        <span className="min-w-0 leading-none">
          <span className={`block truncate font-mono text-[10px] font-medium tracking-[0.22em] uppercase ${subColor}`}>
            Quincaillerie
          </span>
          <span className={`display mt-1 block truncate ${wordSizes[size]} ${textColor}`}>
            ALDJANA<span className={tone === 'dark' ? 'text-brand-light' : 'text-brand'}>.</span>
          </span>
          {showTagline && (
            <span className={`mt-1 hidden truncate text-[11px] font-medium lg:block ${subColor}`}>
              L'excellence depuis 2010
            </span>
          )}
        </span>
      )}
    </span>
  );
};
