interface GuideTerm {
  chapter: string;
  phrase: string;
  illustration: string;
  explanation: string;
}

export interface GuideSceneDirection {
  title: string;
  composition: 'branch' | 'compare' | 'level' | 'rise' | 'route' | 'split' | 'steady' | 'terrain' | 'track';
  scenes: { chapter: string; illustration: string; caption: string }[];
  illustrations: Record<string, string[][]>;
  terms: GuideTerm[];
}

const directions = import.meta.glob<{ interactive?: GuideSceneDirection }>('../../content/guias/direcciones/*.json', {
  eager: true,
  import: 'default',
});

export function guideVisuals(slug: string) {
  return directions[`../../content/guias/direcciones/${slug}.json`]?.interactive;
}

export function illustrateParagraph(paragraph: string, remainingTerms: GuideTerm[]) {
  const text = paragraph.toLocaleLowerCase('es');
  const matches = remainingTerms.flatMap(term => {
    const start = text.indexOf(term.phrase.toLocaleLowerCase('es'));
    return start >= 0 ? [{ start, term }] : [];
  }).sort((a, b) => a.start - b.start);
  let cursor = 0;
  const parts: { text: string; term?: GuideTerm }[] = [];

  for (const { start, term } of matches) {
    if (start < cursor) continue;
    parts.push({ text: paragraph.slice(cursor, start) });
    cursor = start + term.phrase.length;
    parts.push({ text: paragraph.slice(start, cursor), term });
    remainingTerms.splice(remainingTerms.indexOf(term), 1);
  }

  parts.push({ text: paragraph.slice(cursor) });
  return parts;
}
