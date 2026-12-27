export const origin = "https://partners.finsocap.com";
export const routes: Record<string, [string, string]> = {
  "/login": [
    "Finsocap Partner Login | Partner Portal",
    "Sign in to your Finsocap Partner Portal to manage service requests, track applications and access your partner account.",
  ],
  "/register": [
    "Become a Finsocap Partner | Register Online",
    "Join the Finsocap partner network and offer financial, taxation, business registration and compliance services to your customers.",
  ],
};
export function metadata(path: string) {
  if (!routes[path])
    return '<title data-seo>Finsocap Partner Portal</title><meta data-seo name="robots" content="noindex, nofollow">';
  const [title, description] = routes[path],
    url = origin + path,
    image = origin + "/images" + path + ".png";
  const tags = {
    description: description,
    robots: "index, follow, max-image-preview:large",
    "og:title": title,
    "og:site_name": "Finsocap",
    "og:locale": "en_IN",
    "og:type": "website",
    "og:url": url,
    "og:description": description,
    "og:image": image,
    "og:image:width": "1200",
    "og:image:height": "630",
    "og:image:alt": title,
    "twitter:card": "summary_large_image",
    "twitter:title": title,
    "twitter:description": description,
    "twitter:image": image,
    "twitter:image:alt": title,
  };
  const schema = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    url,
    name: title,
    description,
    inLanguage: "en-IN",
    publisher: {
      "@type": "Organization",
      "@id": "https://www.finsocap.com/#organization",
      name: "Finsocap",
      url: "https://www.finsocap.com/",
    },
  };
  return (
    "<title data-seo>" +
    title +
    '</title><link data-seo rel="canonical" href="' +
    url +
    '">' +
    Object.entries(tags)
      .map(
        ([key, v]) =>
          "<meta data-seo " +
          (key.startsWith("og:") ? "property" : "name") +
          '="' +
          key +
          '" content="' +
          v +
          '">',
      )
      .join("") +
    '<script data-seo type="application/ld+json">' +
    JSON.stringify(schema) +
    "</script>"
  );
}
