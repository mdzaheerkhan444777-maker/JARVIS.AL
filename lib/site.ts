const configuredSiteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();

export const SITE_URL = (configuredSiteUrl || "https://jarvis-al-two.vercel.app").replace(/\/+$/, "");
