/**
 * Paths that only scanners ask for: dotfiles (/.env, /.git/config), server scripts (*.php),
 * config files (*.yml, *.toml) and WordPress endpoints. The site has none of these, so the
 * Worker answers 404 before starting Next.js, which would spend about 300 ms of CPU time
 * rendering the not-found page for each one.
 *
 * Keep it narrow: a false match hides a real page. /.well-known/ stays open.
 */
const DOT_SEGMENT = /(?:^|\/)\.(?!well-known(?:\/|$))/;
const SCRIPT_OR_CONFIG = /\.(?:php\d?|aspx?|jsp|cgi|env|ya?ml|toml|ini|sql|bak|old|swp|log)$/i;
const KNOWN_TARGETS = /(?:^|\/)(?:wp-[a-z-]+|wordpress|xmlrpc|cgi-bin|phpmyadmin)(?:[./]|$)/i;

export function isProbePath(pathname: string): boolean {
  let path = pathname;
  try {
    path = decodeURIComponent(pathname);
  } catch {
    // A malformed escape: judge the raw path.
  }
  return DOT_SEGMENT.test(path) || SCRIPT_OR_CONFIG.test(path) || KNOWN_TARGETS.test(path);
}
