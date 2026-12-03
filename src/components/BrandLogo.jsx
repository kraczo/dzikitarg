export default function BrandLogo({ footer = false, className = '' }) {
  const logo = (
    <img
      className={`market-brand-logo ${className}`.trim()}
      src="/brand/dzikitarg/logo.webp?v=dt-2"
      alt="dzikitarg.pl"
      width="600"
      height="319"
      loading={footer ? 'lazy' : undefined}
    />
  );

  if (!footer) return logo;

  return (
    <picture className="brand-footer-picture">
      <source media="(min-width: 951px)" srcSet="/brand/dzikitarg/logo-art.webp?v=dt-3" width="768" height="427" />
      {logo}
    </picture>
  );
}
