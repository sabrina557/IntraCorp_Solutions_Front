import api from "../../api/axios";

const resolveOrigin = () => {
  const baseURL = api?.defaults?.baseURL;
  if (baseURL) {
    try {
      return new URL(baseURL).origin;
    } catch (_error) {
      // fall through to window origin
    }
  }
  if (typeof window !== "undefined" && window.location?.origin) {
    return window.location.origin;
  }
  return "";
};

const assetOrigin = resolveOrigin();

export const resolveAssetUrl = (path) => {
  if (!path) return "";
  if (/^https?:\/\//i.test(path)) {
    return path;
  }
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return `${assetOrigin}${normalizedPath}`;
};
