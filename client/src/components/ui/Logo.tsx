/** The supplied logo with only its background removed: emblem and name together, in the original colours and proportions. */
export const Logo = ({ alt = 'Sagar Kunj Infra Private Limited', sizes, eager }: { alt?: string; sizes: string; eager?: boolean }) => (
  <img className="logo" src="/logo/logo.webp" srcSet="/logo/logo-320.webp 320w, /logo/logo.webp 652w" sizes={sizes} alt={alt} width={652} height={554} fetchPriority={eager ? 'high' : 'auto'} loading={eager ? 'eager' : 'lazy'} />
);
