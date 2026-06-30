const normalizeBaseUrl = (value) => String(value || "").replace(/\/$/, "");

export const getApiBaseUrl = () => {
  const envUrl =
    import.meta.env.VITE_API_URL ||
    import.meta.env.API_URL ||
    import.meta.env.VITE_API_BASE_URL;

  if (envUrl) {
    return normalizeBaseUrl(envUrl);
  }

  return "http://127.0.0.1:8000/api";
};

export const withSarprasPrefix = (path = "") => {
  const cleanPath = String(path || "").startsWith("/")
    ? String(path || "")
    : `/${path || ""}`;

  // Endpoint ini tetap memakai API utama, bukan /sarpras.
  const rootApiPaths = ["/auth", "/log", "/all-log", "/my-log", "/karyawan"];

  if (
    rootApiPaths.some(
      (prefix) => cleanPath === prefix || cleanPath.startsWith(`${prefix}/`)
    )
  ) {
    return cleanPath;
  }

  if (cleanPath === "/sarpras" || cleanPath.startsWith("/sarpras/")) {
    return cleanPath;
  }

  return `/sarpras${cleanPath}`;
};
