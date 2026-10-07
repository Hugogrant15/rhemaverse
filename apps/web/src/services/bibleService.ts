
import { getBookNumber, isCanonicalBibleBook, normalizeBibleBook, CanonicalBibleBook } from '../data/bibleMetadata';

export interface VerseResult {
  book: string;
  chapter: number;
  verse: number;
  translation: string;
  text: string;
  source: 'cache' | 'offline_bundle' | 'cloud_api' | 'not_found';
  error?: string;
}

// Built-in foundational verse library for instant offline access
const OFFLINE_LIBRARY: Record<string, Record<string, string>> = {
  // Key format: "Book_Chapter_Verse"
  '1 Corinthians_2_16': {
    KJV: 'For who hath known the mind of the Lord, that he may instruct him? But we have the mind of Christ.',
    NIV: 'For, "Who has known the mind of the Lord so as to instruct him?" But we have the mind of Christ.',
    AMP: 'For WHO HAS KNOWN THE MIND AND PURPOSES OF THE LORD, SO AS TO INSTRUCT HIM? But we have the mind of Christ [to be guided by His thoughts and purpose].',
    NLT: 'For, "Who can know the LORD’s thoughts? Who can know enough to teach him?" But we understand these things, for we have the mind of Christ.',
    MSG: `Isaiah's question, "Is there anyone around who knows God's Spirit, anyone who knows what he is doing?" has been answered: Christ knows, and we have Christ's Spirit.`
  },
  '2 Corinthians_5_17': {
    KJV: 'Therefore if any man be in Christ, he is a new creature: old things are passed away; behold, all things are become new.',
    NIV: 'Therefore, if anyone is in Christ, the new creation has come: The old has gone, the new is here!',
    AMP: 'Therefore if anyone is in Christ [that is, grafted in, joined to Him by faith in Him as Savior], he is a new creature [reborn and renewed by the Holy Spirit]; the old things [the previous moral and spiritual condition] have passed away. Behold, new things have come [because spiritual awakening brings a new life].',
    NLT: 'This means that anyone who belongs to Christ has become a new person. The old life is gone; a new life has begun!',
    MSG: 'Now we look inside, and what we see is that anyone united with the Messiah gets a fresh start, is created new. The old life is gone; a new life emerges! Look at it!'
  },
  '2 Corinthians_1_4': {
    KJV: 'Who comforteth us in all our tribulation, that we may be able to comfort them which are in any trouble, by the comfort wherewith we ourselves are comforted of God.',
    NIV: 'who comforts us in all our troubles, so that we can comfort those in any trouble with the comfort we ourselves receive from God.',
    AMP: 'who comforts and encourages us in every trouble so that we will be able to comfort those who are in any kind of trouble or distress, with the comfort with which we ourselves are comforted by God.',
    NLT: 'He comforts us in all our troubles so that we can comfort others. When they are troubled, we will be able to give them the same comfort God has given us.',
    MSG: 'He comes alongside us when we go through hard times, and before you know it, he brings us alongside someone else who is going through hard times so that we can be there for that person just as God was there for us.'
  },
  '2 Corinthians_6_14': {
    KJV: 'Be ye not unequally yoked together with unbelievers: for what fellowship hath righteousness with unrighteousness? and what communion hath light with darkness?',
    NIV: 'Do not be yoked together with unbelievers. For what do righteousness and wickedness have in common? Or what fellowship can light have with darkness?',
    AMP: 'Do not be unequally bound together with unbelievers [do not make mismatched alliances with them, inconsistent with your faith]. For what partnership can righteousness have with lawlessness? Or what fellowship has light with darkness?',
    NLT: 'Don’t team up with those who are unbelievers. How can righteousness be a partner with wickedness? How can light live with darkness?',
    MSG: "Don't become partners with those who reject God. How can you make a partnership out of right and wrong? That's not partnership; that's war. Is light best friends with dark?"
  },
  'Joshua_24_15': {
    KJV: 'And if it seem evil unto you to serve the LORD, choose you this day whom ye will serve; whether the gods which your fathers served that were on the other side of the flood, or the gods of the Amorites, in whose land ye dwell: but as for me and my house, we will serve the LORD.',
    NIV: 'But if serving the LORD seems undesirable to you, then choose for yourselves this day whom you will serve, whether the gods your forefathers served beyond the River, or the gods of the Amorites, in whose land you are living. But as for me and my household, we will serve the LORD.',
    AMP: 'If it is unacceptable in your sight to serve the LORD, choose for yourselves this day whom you will serve: which of the gods which your fathers served that were on the other side of the River, or the gods of the Amorites in whose land you are dwelling; but as for me and my house, we will serve the LORD.',
    NLT: 'But if you refuse to serve the LORD, then choose today whom you will serve. Would you prefer the gods your ancestors served beyond the Euphrates? Or will it be the gods of the Amorites in whose land you now live? But as for me and my family, we will serve the LORD.',
    MSG: "If you decide that it's a bad thing to worship GOD, then choose a god you'd rather serve—and do it today. Choose one of the gods your ancestors worshiped on the other side of the Euphrates, or one of the gods of the Amorites in whose land you're now living. As for me and my family, we'll worship GOD."
  },
  'John_3_16': {
    KJV: 'For God so loved the world, that he gave his only begotten Son, that whosoever believeth in him should not perish, but have everlasting life.',
    NIV: 'For God so loved the world that he gave his one and only Son, that whoever believes in him shall not perish but have eternal life.',
    AMP: 'For God so greatly loved and dearly prized the world, that He even gave His [One and] only begotten Son, so that whoever believes and trusts in Him [as Savior and shall not perish, but have eternal life.',
    NLT: 'For this is how God loved the world: He gave his one and only Son, so that everyone who believes in him will not perish but have eternal life.',
    MSG: 'This is how much God loved the world: He gave his Son, his one and only Son. And this is why: so that no one need be destroyed; by believing in him, anyone can have a whole and lasting life.'
  },
  'Romans_8_28': {
    KJV: 'And we know that all things work together for good to them that love God, to them who are the called according to his purpose.',
    NIV: 'And we know that in all things God works for the good of those who love him, who have been called according to his purpose.',
    AMP: 'And we know [with great confidence] that God [who is deeply concerned about us] causes all things to work together [as a plan] for good for those who love God, to those who are called according to His plan and purpose.',
    NLT: 'And we know that God causes everything to work together for the good of those who love God and are called according to his purpose for them.',
    MSG: 'That’s why we can be so sure that every detail in our lives of love for God is worked into something good.'
  },
  'Philippians_4_13': {
    KJV: 'I can do all things through Christ which strengtheneth me.',
    NIV: 'I can do all this through him who gives me strength.',
    AMP: 'I can do all things [which He has called me to do] through Him who strengthens and empowers me [to fulfill His purpose—I am self-sufficient in Christ’s sufficiency; I am ready for anything and equal to anything through Him who infuses me with inner strength and peace.]',
    NLT: 'For I can do everything through Christ, who gives me strength.',
    MSG: 'Whatever I have, wherever I am, I can make it through anything in the One who makes me who I am.'
  },
  'Psalms_23_1': {
    KJV: 'The LORD is my shepherd; I shall not want.',
    NIV: 'The LORD is my shepherd, I lack nothing.',
    AMP: 'The LORD is my Shepherd [to feed, to guide and to shield me], I shall not want.',
    NLT: 'The LORD is my shepherd; I have all that I need.',
    MSG: 'GOD, my shepherd! I don’t need a thing.'
  }
};

// Local storage persistent cache key (v3 ensures previous dirty Strong's cache is invalidated)
const CACHE_KEY_PREFIX = 'rv_bible_cache_v3_';

function cleanScriptureText(text: string): string {
  return text
    // 1. Strip Strong's Concordance tags and numbers completely (<S>2376</S>)
    .replace(/<S>[^<]*<\/S>/gi, '')
    // 2. Strip footnote superscripts, notes, cross-references (<sup>I saw: Cald...</sup>)
    .replace(/<sup\b[^>]*>.*?<\/sup>/gi, '')
    .replace(/<sub\b[^>]*>.*?<\/sub>/gi, '')
    .replace(/<note\b[^>]*>.*?<\/note>/gi, '')
    .replace(/<f\b[^>]*>.*?<\/f>/gi, '')
    // 3. Remove raw leftover Strong's numbers attached to words (e.g. visions2376 -> visions)
    .replace(/([a-zA-Z]+)\d{3,5}\b/g, '$1')
    .replace(/\b\d{3,5}\b/g, '')
    // 4. Clean linebreaks and HTML tags
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<[^>]+>/g, '')
    // 5. HTML entities
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    // 6. Fix punctuation spacing and whitespace
    .replace(/\s+([,.;:!?])/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

// Memory cache for complete 31,102-verse offline KJV Bible
let fullOfflineBible: Record<string, Record<string, string[]>> | null = null;
let loadPromise: Promise<Record<string, Record<string, string[]>> | null> | null = null;

export async function getOfflineKjvChapter(book: string, chapter: number): Promise<Array<{ verse: number; text: string }> | null> {
  const normBook = normalizeBibleBook(book);
  if (!normBook) return null;

  if (!fullOfflineBible) {
    if (!loadPromise) {
      loadPromise = (async () => {
        try {
          const res = await fetch('/bibles/kjv.json');
          if (res.ok) {
            fullOfflineBible = await res.json();
            return fullOfflineBible;
          }
        } catch (err) {
          console.warn('Failed to load /bibles/kjv.json:', err);
        }
        return null;
      })();
    }
    await loadPromise;
  }

  let bookData = fullOfflineBible?.[normBook];
  if (!bookData) {
    const matchedKey = Object.keys(fullOfflineBible || {}).find(k => k.toLowerCase() === normBook.toLowerCase());
    if (matchedKey) bookData = fullOfflineBible?.[matchedKey];
  }

  if (bookData && bookData[String(chapter)]) {
    const verses = bookData[String(chapter)];
    return verses.map((text, idx) => ({
      verse: idx + 1,
      text: cleanScriptureText(text)
    }));
  }
  return null;
}

export async function getOfflineKjvVerse(book: string, chapter: number, verse: number): Promise<string | null> {
  const normBook = normalizeBibleBook(book);
  if (!normBook) return null;

  if (!fullOfflineBible) {
    if (!loadPromise) {
      loadPromise = (async () => {
        try {
          const res = await fetch('/bibles/kjv.json');
          if (res.ok) {
            fullOfflineBible = await res.json();
            return fullOfflineBible;
          }
        } catch (err) {
          console.warn('Failed to load /bibles/kjv.json:', err);
        }
        return null;
      })();
    }
    await loadPromise;
  }

  let bookData = fullOfflineBible?.[normBook];
  if (!bookData) {
    const matchedKey = Object.keys(fullOfflineBible || {}).find(k => k.toLowerCase() === normBook.toLowerCase());
    if (matchedKey) bookData = fullOfflineBible?.[matchedKey];
  }

  if (bookData && bookData[String(chapter)]) {
    const verses = bookData[String(chapter)];
    if (verse >= 1 && verse <= verses.length) {
      return verses[verse - 1];
    }
  }
  return null;
}

export async function fetchScripturePassage(
  book: string,
  chapter: number,
  verse: number,
  translation: string = 'KJV'
): Promise<VerseResult> {
  const normTrans = translation.toUpperCase();
  const canonicalBook = normalizeBibleBook(book);
  if (!canonicalBook) {
    return {
      book,
      chapter,
      verse,
      translation: normTrans,
      text: '',
      source: 'not_found',
      error: `"${book}" is not a recognized Bible book.`
    };
  }

  if (chapter <= 0 || verse <= 0) {
    return {
      book: canonicalBook,
      chapter,
      verse,
      translation: normTrans,
      text: '',
      source: 'not_found',
      error: `Invalid citation: ${canonicalBook} ${chapter}:${verse}`
    };
  }

  // Pre-flight validation: check if verse exceeds maximum verses in chapter
  const offlineChapter = await getOfflineKjvChapter(canonicalBook, chapter);
  if (offlineChapter && offlineChapter.length > 0 && verse > offlineChapter.length) {
    return {
      book: canonicalBook,
      chapter,
      verse,
      translation: normTrans,
      text: '',
      source: 'not_found',
      error: `Verse ${verse} not found in ${canonicalBook} Chapter ${chapter} (Chapter has only ${offlineChapter.length} verses).`
    };
  }

  const verseKey = `${canonicalBook}_${chapter}_${verse}`;
  const storageKey = `${CACHE_KEY_PREFIX}${verseKey}_${normTrans}`;

  // 1. Check Permanent Local Storage Cache
  try {
    const cached = localStorage.getItem(storageKey);
    if (cached) {
      return {
        book: canonicalBook,
        chapter,
        verse,
        translation: normTrans,
        text: cached,
        source: 'cache'
      };
    }
  } catch {}

  // 2. Direct Offline KJV Match (Instant 0.001s, 0 network)
  if (normTrans === 'KJV') {
    const offlineText = await getOfflineKjvVerse(book, chapter, verse);
    if (offlineText) {
      try {
        localStorage.setItem(storageKey, offlineText);
      } catch {}
      return {
        book,
        chapter,
        verse,
        translation: 'KJV',
        text: offlineText,
        source: 'offline_bundle'
      };
    }
  }

  // 3. Check Built-in Offline Library for custom verses
  if (OFFLINE_LIBRARY[verseKey] && OFFLINE_LIBRARY[verseKey][normTrans]) {
    const text = OFFLINE_LIBRARY[verseKey][normTrans];
    try {
      localStorage.setItem(storageKey, text);
    } catch {}
    return {
      book,
      chapter,
      verse,
      translation: normTrans,
      text,
      source: 'offline_bundle'
    };
  }

  // 4. Primary Cloud Fetch: bolls.life (Coverage for NIV, MSG, AMP, NLT, ESV, NKJV)
  if (typeof navigator !== 'undefined' && navigator.onLine) {
    try {
      const bookNumber = getBookNumber(canonicalBook);
      if (bookNumber) {
        const bollsTrans = ['KJV', 'NIV', 'MSG', 'AMP', 'NLT', 'ESV', 'NKJV'].includes(normTrans)
          ? normTrans
          : 'KJV';

        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 4000);

        const res = await fetch(`https://bolls.life/get-verse/${bollsTrans}/${bookNumber}/${chapter}/${verse}/`, {
          signal: controller.signal
        });
        clearTimeout(timeoutId);

        if (res.status === 404) {
          const offlineCanonical = await getOfflineKjvVerse(canonicalBook, chapter, verse);
          if (offlineCanonical) {
            return {
              book: canonicalBook,
              chapter,
              verse,
              translation: 'KJV',
              text: offlineCanonical,
              source: 'offline_bundle'
            };
          }
          return {
            book: canonicalBook,
            chapter,
            verse,
            translation: normTrans,
            text: '',
            source: 'not_found',
            error: `Verse ${verse} not found in ${canonicalBook} Chapter ${chapter}.`
          };
        }

        if (res.ok) {
          const data = await res.json();
          const rawText = data?.text ? cleanScriptureText(data.text) : '';
          if (rawText) {
            try {
              localStorage.setItem(storageKey, rawText);
            } catch {}
            return {
              book: canonicalBook,
              chapter,
              verse,
              translation: normTrans,
              text: rawText,
              source: 'cloud_api'
            };
          }
        }
      }
    } catch (err) {
      console.warn('Primary Bible API (bolls.life) failed or timed out:', err);
    }

    // 5. Secondary Cloud Fetch Fallback: bible-api.com
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 3500);

      const apiTranslation = normTrans === 'KJV' ? 'kjv' : 'web';
      const query = encodeURIComponent(`${canonicalBook} ${chapter}:${verse}`);
      const res = await fetch(`https://bible-api.com/${query}?translation=${apiTranslation}`, {
        signal: controller.signal
      });
      clearTimeout(timeoutId);

      if (res.status === 404) {
        const offlineCanonical = await getOfflineKjvVerse(canonicalBook, chapter, verse);
        if (offlineCanonical) {
          return {
            book: canonicalBook,
            chapter,
            verse,
            translation: 'KJV',
            text: offlineCanonical,
            source: 'offline_bundle'
          };
        }
        return {
          book: canonicalBook,
          chapter,
          verse,
          translation: normTrans,
          text: '',
          source: 'not_found',
          error: `Verse ${verse} not found in ${canonicalBook} Chapter ${chapter}.`
        };
      }

      if (res.ok) {
        const data = await res.json();
        const rawText = data.text ? cleanScriptureText(data.text) : '';
        if (rawText) {
          try {
            localStorage.setItem(storageKey, rawText);
          } catch {}
          return {
            book: canonicalBook,
            chapter,
            verse,
            translation: normTrans,
            text: rawText,
            source: 'cloud_api'
          };
        }
      }
    } catch (err) {
      console.warn('Secondary Bible API (bible-api.com) failed:', err);
    }
  }

  // 6. Fail-Safe Offline Canonical Fallback:
  // If offline or cloud failed, NEVER show an error to the congregation!
  // Serve the complete scripture text from the local 31,102-verse Bible.
  const offlineCanonical = await getOfflineKjvVerse(canonicalBook, chapter, verse);
  if (offlineCanonical) {
    return {
      book: canonicalBook,
      chapter,
      verse,
      translation: normTrans === 'KJV' ? 'KJV' : `${normTrans}`,
      text: offlineCanonical,
      source: 'offline_bundle'
    };
  }

  // 7. Non-existent verse notice: Return text as empty string so it NEVER projects error to screens
  return {
    book: canonicalBook,
    chapter,
    verse,
    translation: normTrans,
    text: '',
    source: 'not_found',
    error: `Verse ${verse} not found in ${canonicalBook} Chapter ${chapter}.`
  };
}

export async function fetchChapterVerses(
  book: string,
  chapter: number,
  translation: string = 'KJV'
): Promise<Array<{ verse: number; text: string }>> {
  const normTrans = translation.toUpperCase();
  const canonicalBook = normalizeBibleBook(book);
  if (!canonicalBook) {
    return [];
  }

  // 1. Direct Offline KJV Match (Instant 0ms, complete 100% of verses in chapter)
  if (normTrans === 'KJV') {
    const offlineChapter = await getOfflineKjvChapter(canonicalBook, chapter);
    if (offlineChapter && offlineChapter.length > 0) {
      return offlineChapter;
    }
  }

  // 2. Cloud API: bolls.life get-chapter endpoint (Coverage for NIV, MSG, AMP, NLT, ESV, NKJV)
  if (typeof navigator !== 'undefined' && navigator.onLine) {
    try {
      const bookNumber = getBookNumber(canonicalBook);
      if (bookNumber) {
        const bollsTrans = ['KJV', 'NIV', 'MSG', 'AMP', 'NLT', 'ESV', 'NKJV'].includes(normTrans)
          ? normTrans
          : 'KJV';

        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 6000);

        const res = await fetch(`https://bolls.life/get-chapter/${bollsTrans}/${bookNumber}/${chapter}/`, {
          signal: controller.signal
        });
        clearTimeout(timeoutId);

        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data) && data.length > 0) {
            const mapped = data.map((item: any) => {
              const cleaned = cleanScriptureText(item.text || '');
              const vNum = Number(item.verse);
              // Cache individual verse in localStorage for future single-verse lookup
              try {
                const storageKey = `${CACHE_KEY_PREFIX}${canonicalBook}_${chapter}_${vNum}_${normTrans}`;
                localStorage.setItem(storageKey, cleaned);
              } catch {}
              return {
                verse: vNum,
                text: cleaned
              };
            });
            return mapped;
          }
        }
      }
    } catch (err) {
      console.warn('Failed to fetch full chapter from bolls.life:', err);
    }
  }

  // 3. Fallback: Return complete offline KJV chapter so operator is NEVER left with an empty screen
  const fallbackKjv = await getOfflineKjvChapter(canonicalBook, chapter);
  if (fallbackKjv && fallbackKjv.length > 0) {
    return fallbackKjv;
  }

  return [];
}

export async function getChapterVersesCount(book: string, chapter: number): Promise<number> {
  const canonicalBook = normalizeBibleBook(book);
  if (!canonicalBook) return 0;
  const offlineChapter = await getOfflineKjvChapter(canonicalBook, chapter);
  if (offlineChapter && offlineChapter.length > 0) {
    return offlineChapter.length;
  }
  return 0;
}

