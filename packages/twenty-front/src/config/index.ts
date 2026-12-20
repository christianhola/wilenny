const isSameOrigin = (url: string): boolean => {
  try {
    return new URL(url).origin === window.location.origin;
  } catch {
    return true;
  }
};

const readEnvUrl = (): string | undefined => {
  try {
    const fromWindow = (window as any)?._env_?.REACT_APP_SERVER_BASE_URL;
    if (typeof fromWindow === 'string' && fromWindow.length > 0) {
      return isSameOrigin(fromWindow) ? fromWindow : undefined;
    }
  } catch {
    // ignore
  }

  try {
    const fromVite = import.meta.env?.REACT_APP_SERVER_BASE_URL;
    if (typeof fromVite === 'string' && fromVite.length > 0) {
      // Only honor the build-time value when it points at the same origin we
      // are actually served from. Otherwise (e.g. a preview deployment whose
      // build baked in the production domain) fall back to the current origin,
      // whose Vercel rewrites route to the matching backend.
      return isSameOrigin(fromVite) ? fromVite : undefined;
    }
  } catch {
    // ignore
  }

  return undefined;
};

export const REACT_APP_SERVER_BASE_URL =
  readEnvUrl() || window.location.origin;
