import { useEffect } from 'react';
import { useMetaTrackingConfig } from '@/hooks/useMetaTrackingConfig';

const DEFAULT_SITE_URL = 'https://mcmartlimited.com';

interface PreloadImage {
  href: string;
  imageSrcSet?: string;
  /** Optional AVIF srcset. When provided, an additional <link> is emitted with type="image/avif". */
  avifSrcSet?: string;
  imageSizes?: string;
  type?: string;
}

interface SEOHeadProps {
  title: string;
  description?: string;
  canonicalPath?: string;
  ogImage?: string;
  ogType?: string;
  jsonLd?: Record<string, unknown> | Record<string, unknown>[];
  /** Preload an LCP image so it starts downloading alongside the HTML. */
  preloadImage?: PreloadImage;
}

const SEOHead = ({ title, description, canonicalPath = '/', ogImage, ogType = 'website', jsonLd, preloadImage }: SEOHeadProps) => {
  const { data: metaConfig } = useMetaTrackingConfig();
  const siteUrl = metaConfig?.site_url || DEFAULT_SITE_URL;
  useEffect(() => {
    // Title
    document.title = title;

    const setMeta = (attr: string, key: string, content: string) => {
      let el = document.querySelector(`meta[${attr}="${key}"]`) as HTMLMetaElement | null;
      if (!el) {
        el = document.createElement('meta');
        el.setAttribute(attr, key);
        document.head.appendChild(el);
      }
      el.setAttribute('content', content);
    };

    // Meta description
    if (description) {
      setMeta('name', 'description', description);
    }

    // Canonical
    const canonicalUrl = `${siteUrl}${canonicalPath}`;
    let link = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
    if (!link) {
      link = document.createElement('link');
      link.setAttribute('rel', 'canonical');
      document.head.appendChild(link);
    }
    link.setAttribute('href', canonicalUrl);

    // OG tags
    setMeta('property', 'og:title', title);
    if (description) setMeta('property', 'og:description', description);
    setMeta('property', 'og:url', canonicalUrl);
    setMeta('property', 'og:type', ogType);
    if (ogImage) setMeta('property', 'og:image', ogImage);

    // Twitter
    setMeta('name', 'twitter:title', title);
    if (description) setMeta('name', 'twitter:description', description);
    if (ogImage) setMeta('name', 'twitter:image', ogImage);

    // JSON-LD
    // Remove previous SEO JSON-LD scripts
    document.querySelectorAll('script[data-seo-jsonld]').forEach(el => el.remove());
    if (jsonLd) {
      const schemas = Array.isArray(jsonLd) ? jsonLd : [jsonLd];
      schemas.forEach(schema => {
        const script = document.createElement('script');
        script.type = 'application/ld+json';
        script.setAttribute('data-seo-jsonld', 'true');
        script.textContent = JSON.stringify(schema);
        document.head.appendChild(script);
      });
    }

    // LCP image preload
    document.querySelectorAll('link[data-seo-preload-image]').forEach(el => el.remove());
    if (preloadImage?.href) {
      // AVIF preload first — browsers that support it will pick this and skip the WebP one.
      if (preloadImage.avifSrcSet) {
        const avif = document.createElement('link');
        avif.setAttribute('rel', 'preload');
        avif.setAttribute('as', 'image');
        avif.setAttribute('imagesrcset', preloadImage.avifSrcSet);
        if (preloadImage.imageSizes) avif.setAttribute('imagesizes', preloadImage.imageSizes);
        avif.setAttribute('type', 'image/avif');
        avif.setAttribute('fetchpriority', 'high');
        avif.setAttribute('data-seo-preload-image', 'true');
        document.head.appendChild(avif);
      }
      const preload = document.createElement('link');
      preload.setAttribute('rel', 'preload');
      preload.setAttribute('as', 'image');
      preload.setAttribute('href', preloadImage.href);
      preload.setAttribute('data-seo-preload-image', 'true');
      if (preloadImage.imageSrcSet) preload.setAttribute('imagesrcset', preloadImage.imageSrcSet);
      if (preloadImage.imageSizes) preload.setAttribute('imagesizes', preloadImage.imageSizes);
      if (preloadImage.type) preload.setAttribute('type', preloadImage.type);
      preload.setAttribute('fetchpriority', 'high');
      document.head.appendChild(preload);
    }

    return () => {
      document.querySelectorAll('script[data-seo-jsonld]').forEach(el => el.remove());
      document.querySelectorAll('link[data-seo-preload-image]').forEach(el => el.remove());
    };
  }, [title, description, canonicalPath, ogImage, ogType, jsonLd, siteUrl, preloadImage]);

  return null;
};

export default SEOHead;
