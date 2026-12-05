export type SiteConfig = {
  author: string;
  title: string;
  description: string;
  lang: string;
  ogLocale: string;
  date: {
    locale: string | string[] | undefined;
    options: Intl.DateTimeFormatOptions;
  };
};

export type PaginationLink = {
  url: string;
  text?: string;
  srLabel?: string;
};

export type SiteMeta = {
  title: string;
  description?: string;
  ogImage?: string | undefined;
  ogImageAlt?: string | undefined;
  articleDate?: string | undefined;
  /** Last update, when the post has one; emitted as article:modified_time. */
  articleModified?: string | undefined;
  articleTags?: string[] | undefined;
  noindex?: boolean;
};
