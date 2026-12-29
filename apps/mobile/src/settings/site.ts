const SITE = "https://heycapy.xyz";

// "app" leaves out the site's links to other pages: the stores don't allow a page opened from here
// to lead to buying credits
export const sitePage = (path: string): string => `${SITE}/${path}?app`;

export const LEGAL_PAGES = ["privacy", "terms"] as const;
