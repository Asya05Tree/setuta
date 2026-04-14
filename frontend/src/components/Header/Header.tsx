import { Link, useNavigate } from 'react-router-dom';
import styles from './Header.module.css';

// Breadcrumbs accept either `path` or the legacy `to` alias.
interface Crumb { label: string; path?: string; to?: string }
interface HeaderProps {
  title?: string;
  showBack?: boolean;
  breadcrumbs?: Crumb[];
}

export default function Header({ title, showBack = false, breadcrumbs }: HeaderProps) {
  const navigate = useNavigate();

  const normalized: { label: string; path?: string }[] = (breadcrumbs || []).map(
    (c) => ({ label: c.label, path: c.path ?? c.to })
  );
  const hasCrumbs = normalized.length > 0;
  const last = hasCrumbs ? normalized[normalized.length - 1] : null;
  const parents = hasCrumbs ? normalized.slice(0, -1) : [];
  const displayedTitle = title ?? (last ? last.label : undefined);

  // Arrow target: nearest parent crumb with a path, else browser back.
  const arrowTarget = [...parents].reverse().find((c) => c.path)?.path;

  const handleBack = () => {
    if (arrowTarget) navigate(arrowTarget);
    else navigate(-1);
  };

  const showArrow = showBack || parents.length > 0;

  return (
    <header className={styles.header}>
      <div className={styles.left}>
        {showArrow && (
          <button onClick={handleBack} className={styles.backButton} aria-label="Назад">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="m15 18-6-6 6-6"/>
            </svg>
          </button>
        )}

        <div className={styles.titleBlock}>
          {parents.length > 0 && (
            <nav className={styles.breadcrumbs}>
              {parents.map((crumb, index) => (
                <span key={index} className={styles.breadcrumbItem}>
                  {index > 0 && <span className={styles.separator}>/</span>}
                  {crumb.path ? (
                    <Link to={crumb.path}>{crumb.label}</Link>
                  ) : (
                    <span>{crumb.label}</span>
                  )}
                </span>
              ))}
            </nav>
          )}
          {displayedTitle && <h1 className={styles.title}>{displayedTitle}</h1>}
        </div>
      </div>

      <div className={styles.right}>
        <Link to="/search" className={styles.searchButton}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="11" cy="11" r="8"/>
            <path d="m21 21-4.35-4.35"/>
          </svg>
          <span>Пошук...</span>
        </Link>

        <button className={styles.iconButton}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/>
            <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>
          </svg>
        </button>

        <Link to="/settings" className={styles.iconButton}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/>
            <circle cx="12" cy="12" r="3"/>
          </svg>
        </Link>
      </div>
    </header>
  );
}
