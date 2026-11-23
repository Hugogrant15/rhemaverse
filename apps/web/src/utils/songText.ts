import { SongItem, SongSlide } from '../data/songsData';

/**
 * Song lyrics as the operator pastes them (e.g. from a lyrics page): headings such as "Verse 1",
 * "Pre-chorus", "Chorus", "Bridge", "Solo:" or "(x2)" label the parts in the app and never go on the
 * screens; the lyric lines become slides of up to three lines, in the order they were pasted. A blank
 * line always starts a new slide, so the operator can force a break.
 */

export const LINES_PER_SLIDE = 3;

const LABEL_WORDS = new Set([
  'verse', 'chorus', 'pre', 'post', 'prechorus', 'postchorus', 'bridge', 'intro', 'outro', 'interlude', 'refrain',
  'tag', 'hook', 'stanza', 'slide', 'vamp', 'ending', 'end', 'coda', 'solo', 'choir', 'leader', 'lead', 'all',
  'response', 'call', 'ad', 'lib', 'adlib', 'repeat', 'instrumental', 'part', 'and', 'men', 'women', 'ladies',
  'congregation', 'together', 'x'
]);
// Words that can't make a heading on their own ("and", "x", a number)
const FILLER = new Set(['and', 'x', 'together']);

/** True for a heading / stage direction ("Verse 1", "[Chorus]", "Pre-chorus", "Bridge Solo:", "(x2)") — never projected. */
export function isSectionLabel(line: string): boolean {
  const t = line.trim();
  if (!t || t.length > 40) return false;
  const tokens = t
    .toLowerCase()
    .replace(/[[\](){}:·•\-–—/&,.]+/g, ' ')
    .split(/\s+/)
    .filter(Boolean)
    // "x2", "2x", "3"
    .map((w) => (/^(?:x?\d+x?|\d+(?:st|nd|rd|th))$/.test(w) ? '#' : w));
  if (tokens.length === 0) return false;
  if (!tokens.every((w) => w === '#' || LABEL_WORDS.has(w))) return false;
  // A bare repeat mark like "(x2)" counts; otherwise at least one real heading word is needed
  return /x\s*\d|\d\s*x/i.test(t) || tokens.some((w) => w !== '#' && !FILLER.has(w));
}

/** "Pre-chorus:" → "PRE-CHORUS", "[Verse 1]" → "VERSE 1" */
function cleanLabel(line: string): string {
  return line.trim().replace(/^[[(]+|[\])]+$/g, '').replace(/\s*:+\s*$/, '').trim().toUpperCase();
}

/** ChordPro chords ([G], [D/F#]) inside a line, and runs of spaces */
function cleanLyricLine(line: string): string {
  return line
    .replace(/\[[A-G][b#]?(?:m|maj|min|dim|aug|sus|add)?\d*(?:\/[A-G][b#]?)?\]/g, '')
    .replace(/[ \t]+/g, ' ')
    .trim();
}

export interface SongSection {
  /** "CHORUS", "BRIDGE · SOLO", or '' for lines before any heading */
  label: string;
  /** Lines split by blank lines — each group starts a fresh slide */
  groups: string[][];
}

export function parseSongSections(raw: string): SongSection[] {
  const sections: SongSection[] = [];
  let current: SongSection | null = null;
  let group: string[] = [];
  const flushGroup = () => {
    if (current && group.length) current.groups.push(group);
    group = [];
  };

  for (const rawLine of raw.replace(/\r\n?/g, '\n').split('\n')) {
    const line = cleanLyricLine(rawLine);
    if (!line) {
      flushGroup();
      continue;
    }
    if (isSectionLabel(line)) {
      const label = cleanLabel(line);
      // A heading straight after a heading ("Bridge" then "Solo:") describes the same part
      if (current && current.groups.length === 0 && group.length === 0) {
        current.label = current.label ? `${current.label} · ${label}` : label;
      } else {
        flushGroup();
        current = { label, groups: [] };
        sections.push(current);
      }
      continue;
    }
    if (!current) {
      current = { label: '', groups: [] };
      sections.push(current);
    }
    group.push(line);
  }
  flushGroup();
  return sections.filter((s) => s.groups.length > 0);
}

/** A lyric line this long wraps onto two rows on the strip; shorter lines stay on one row. */
export const WRAP_FROM_CHARS = 55;
const rowsOf = (line: string) => (line.length >= WRAP_FROM_CHARS ? 2 : 1);

/**
 * The slides, in pasted order: each group of lines shared out evenly into slides of up to three rows on
 * screen, so no line is left alone at the end (4 → 2+2, 5 → 3+2, 7 → 3+2+2). A very long line counts as
 * two rows, so no slide needs more than three — which would shrink the whole song, as it shares one size.
 */
export function lyricsToSlides(raw: string, rowsPerSlide = LINES_PER_SLIDE): SongSlide[] {
  const slides: SongSlide[] = [];
  for (const section of parseSongSections(raw)) {
    for (const lines of section.groups) {
      let rowsLeft = lines.reduce((n, l) => n + rowsOf(l), 0);
      let slidesLeft = Math.ceil(rowsLeft / rowsPerSlide);
      let i = 0;
      while (i < lines.length) {
        // Rows for this slide: an even share of what's left, never more than three
        const target = Math.min(rowsPerSlide, Math.ceil(rowsLeft / Math.max(1, slidesLeft)));
        const slideLines: string[] = [];
        let rows = 0;
        while (i < lines.length && (slideLines.length === 0 || rows + rowsOf(lines[i]) <= target)) {
          rows += rowsOf(lines[i]);
          slideLines.push(lines[i++]);
        }
        slides.push({ id: `s${slides.length + 1}`, section: section.label, lines: slideLines });
        rowsLeft -= rows;
        slidesLeft -= 1;
      }
    }
  }
  return slides;
}

/**
 * The lyrics text of a song for the editor: what was typed, or — for songs saved before the text was
 * kept — rebuilt from the slides in their order (a chorus sung twice stays twice, in place).
 */
export function songLyricsText(song: Pick<SongItem, 'lyrics' | 'slides'>): string {
  if (song.lyrics?.trim()) return song.lyrics;
  const blocks: string[] = [];
  let lastSection: string | null = null;
  for (const slide of song.slides) {
    const lines = slide.lines.filter((l) => !isSectionLabel(l));
    if (slide.section !== lastSection) {
      blocks.push([slide.section ? toHeading(slide.section) : '', ...lines].filter(Boolean).join('\n'));
      lastSection = slide.section;
    } else {
      blocks[blocks.length - 1] += `\n${lines.join('\n')}`;
    }
  }
  return blocks.join('\n\n');
}

function toHeading(label: string): string {
  return label.charAt(0) + label.slice(1).toLowerCase();
}

/** A song in its current shape: the typed lyrics kept, slides made from them three lines at a time. */
export function normalizeSong(song: SongItem): SongItem {
  const lyrics = songLyricsText(song);
  const slides = lyricsToSlides(lyrics);
  return { ...song, lyrics, slides: slides.length ? slides : song.slides };
}

/** The part a jump button names: "BRIDGE · SOLO" → "BRIDGE" */
export function sectionBase(label: string): string {
  return label.split(' · ')[0];
}

// ---------- search ----------

export function normalizeForSearch(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/['’`]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export interface SongMatch {
  song: SongItem;
  /** The lyric line that matched, when the title didn't */
  line?: string;
}

/**
 * Songs for the search box, best first: exact title, title starting with it, a title word starting
 * with it, title containing it — and, last, songs with a lyric line containing it.
 */
export function searchSongs(songs: SongItem[], query: string): SongMatch[] {
  const q = normalizeForSearch(query);
  const byTitle = (a: SongItem, b: SongItem) => a.title.localeCompare(b.title);
  if (!q) return [...songs].sort(byTitle).map((song) => ({ song }));

  const ranked: { rank: number; match: SongMatch }[] = [];
  for (const song of songs) {
    const title = normalizeForSearch(song.title);
    let rank = title === q ? 0 : title.startsWith(q) ? 1 : ` ${title}`.includes(` ${q}`) ? 2 : title.includes(q) ? 3 : -1;
    let line: string | undefined;
    if (rank < 0 && q.length >= 3) {
      line = song.slides.flatMap((s) => s.lines).find((l) => normalizeForSearch(l).includes(q));
      if (line) rank = 4;
    }
    if (rank >= 0) ranked.push({ rank, match: { song, line } });
  }
  return ranked.sort((a, b) => a.rank - b.rank || byTitle(a.match.song, b.match.song)).map((r) => r.match);
}

// ---------- files ----------

/** A song file's text → title + lyrics (ChordPro {title:} / {artist:} read, other directives dropped). */
export function songFromDocumentText(text: string, fileName: string): { title: string; artist: string; lyrics: string } {
  let title = '';
  let artist = '';
  const kept: string[] = [];
  for (const line of text.replace(/\r\n?/g, '\n').split('\n')) {
    const directive = line.trim().match(/^\{\s*([a-z_]+)\s*(?::\s*(.*?))?\s*\}$/i);
    if (!directive) {
      kept.push(cleanLyricLine(line));
      continue;
    }
    const [, name, value = ''] = directive;
    const key = name.toLowerCase();
    if (key === 't' || key === 'title') title = value;
    else if (key === 'st' || key === 'subtitle' || key === 'artist') artist ||= value;
    else if (key === 'soc' || key === 'start_of_chorus') kept.push('', 'Chorus');
    else if (key === 'sov' || key === 'start_of_verse') kept.push('', 'Verse');
    else if (key === 'sob' || key === 'start_of_bridge') kept.push('', 'Bridge');
    else if (key === 'eoc' || key === 'end_of_chorus' || key === 'eov' || key === 'end_of_verse' || key === 'eob' || key === 'end_of_bridge') kept.push('');
    else if ((key === 'c' || key === 'comment') && isSectionLabel(value)) kept.push('', value);
  }
  if (!title) {
    // "Title - Artist.pdf"
    const base = fileName.replace(/\.[^.]+$/, '').replace(/[_]+/g, ' ').trim();
    const [t, a] = base.split(' - ');
    title = t.trim();
    if (!artist && a) artist = a.trim();
  }
  return { title, artist, lyrics: kept.join('\n').replace(/\n{3,}/g, '\n\n').trim() };
}
