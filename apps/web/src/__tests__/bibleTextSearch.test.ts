import { describe, it, expect } from 'vitest';
import { buildBibleSearchIndex, matchSpokenQuote, searchBibleIndex } from '../utils/bibleTextSearch';

const MINI_KJV = {
  '2 Timothy': {
    '1': [
      'Paul, an apostle of Jesus Christ by the will of God, according to the promise of life which is in Christ Jesus,',
      'To Timothy, my dearly beloved son: Grace, mercy, and peace, from God the Father and Christ Jesus our Lord.',
      'I thank God, whom I serve from my forefathers with pure conscience, that without ceasing I have remembrance of thee in my prayers night and day;',
      'Greatly desiring to see thee, being mindful of thy tears, that I may be filled with joy;',
      'When I call to remembrance the unfeigned faith that is in thee, which dwelt first in thy grandmother Lois, and thy mother Eunice; and I am persuaded that in thee also.',
      'Wherefore I put thee in remembrance that thou stir up the gift of God, which is in thee by the putting on of my hands.',
      'For God hath not given us the spirit of fear; but of power, and of love, and of a sound mind.'
    ]
  },
  Romans: {
    '8': [
      'There is therefore now no condemnation to them which are in Christ Jesus, who walk not after the flesh, but after the Spirit.',
      'And we know that all things work together for good to them that love God, to them who are the called according to his purpose.'
    ]
  },
  Psalms: {
    '23': [
      'The LORD is my shepherd; I shall not want.',
      'He maketh me to lie down in green pastures: he leadeth me beside the still waters.'
    ]
  },
  Philippians: {
    '4': [
      'I can do all things through Christ which strengtheneth me.'
    ]
  }
};

describe('bibleTextSearch (offline phrase search & voice quote-by-memory)', () => {
  const index = buildBibleSearchIndex('KJV', MINI_KJV);

  it('finds verses by exact phrase offline', () => {
    const hits = searchBibleIndex(index, 'spirit of fear');
    expect(hits.length).toBeGreaterThan(0);
    expect(hits[0].book).toBe('2 Timothy');
    expect(hits[0].chapter).toBe(1);
    expect(hits[0].verse).toBe(7);
  });

  it('matches modern English phrasing against archaic KJV text', () => {
    const hits = searchBibleIndex(index, 'God has not given us the spirit of fear');
    expect(hits[0]?.book).toBe('2 Timothy');
    expect(hits[0]?.verse).toBe(7);

    const hits2 = searchBibleIndex(index, 'through Christ which strengthens me');
    expect(hits2[0]?.book).toBe('Philippians');
    expect(hits2[0]?.chapter).toBe(4);
  });

  it('matches spoken quotes from memory inside a longer sermon sentence', () => {
    const quote = matchSpokenQuote(
      index,
      'Listen church, remember that God has not given us the spirit of fear but of power and of love'
    );
    expect(quote).not.toBeNull();
    expect(quote?.book).toBe('2 Timothy');
    expect(quote?.chapter).toBe(1);
    expect(quote?.verse).toBe(7);
  });

  it('matches Psalm 23:2 even when spoken in modern English ("makes me lie down in green pastures")', () => {
    const quote = matchSpokenQuote(
      index,
      'He makes me to lie down in green pastures he leads me beside the still waters'
    );
    expect(quote).not.toBeNull();
    expect(quote?.book).toBe('Psalms');
    expect(quote?.chapter).toBe(23);
    expect(quote?.verse).toBe(2);
  });

  it('does NOT trigger false positives on everyday preaching sentences', () => {
    const quote = matchSpokenQuote(
      index,
      'Welcome everyone to Central Church this Sunday morning, please greet your neighbor and take your seat'
    );
    expect(quote).toBeNull();
  });
});
