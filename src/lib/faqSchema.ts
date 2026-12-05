export interface FaqItem {
  question: string;
  answer: string;
}

const decode = (s: string) =>
  s
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&#x27;/g, "'");

const toText = (html: string) =>
  decode(html.replace(/<[^>]+>/g, ' '))
    .replace(/\s+/g, ' ')
    .trim();

/**
 * Finds a heading like "FAQs about ..." in a blog post's HTML and returns every
 * question heading below it (a deeper heading ending in "?") with the first
 * paragraph that follows as the answer. Returns [] when the post has no FAQ section.
 */
export function extractFaqs(html: string): FaqItem[] {
  const headingRe = /<h([1-6])[^>]*>([\s\S]*?)<\/h\1>/gi;
  const heads = Array.from(html.matchAll(headingRe)).map((m) => {
    const start = m.index ?? 0;
    return { level: Number(m[1]), text: toText(m[2]), start, end: start + m[0].length };
  });

  const faqIdx = heads.findIndex((h) => /^(faqs?\b|frequently asked questions)/i.test(h.text));
  if (faqIdx === -1) return [];

  const faqLevel = heads[faqIdx].level;
  const items: FaqItem[] = [];

  for (let i = faqIdx + 1; i < heads.length; i++) {
    const h = heads[i];
    if (h.level <= faqLevel) break;
    const segmentEnd = i + 1 < heads.length ? heads[i + 1].start : html.length;
    const paragraph = html.slice(h.end, segmentEnd).match(/<p[^>]*>([\s\S]*?)<\/p>/i);
    const answer = paragraph ? toText(paragraph[1]) : '';
    if (answer && /\?$/.test(h.text)) items.push({ question: h.text, answer });
  }

  return items;
}

export function faqJsonLd(items: FaqItem[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map((q) => ({
      '@type': 'Question',
      name: q.question,
      acceptedAnswer: { '@type': 'Answer', text: q.answer },
    })),
  };
}
