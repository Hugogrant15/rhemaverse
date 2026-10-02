export interface BibleTopicVerse {
  book: string;
  chapter: number;
  verse: number;
  endVerse?: number;
  label: string; // e.g. "Malachi 3:10"
}

export interface BibleTopic {
  id: string;
  topic: string;
  category: 'Finances' | 'Spiritual Warfare' | 'Healing & Health' | 'Holy Spirit' | 'Faith & Prayer' | 'Peace & Comfort' | 'Family & Love' | 'Salvation & Grace' | 'Wisdom & Destiny';
  keywords: string[];
  primaryVerse: BibleTopicVerse;
  relatedVerses: BibleTopicVerse[];
  summary: string;
}

export const OPEN_BIBLE_TOPICS: BibleTopic[] = [
  // 1. FINANCES & GIVING
  {
    id: 'topic-tithing',
    topic: 'Tithing, Offering & Giving',
    category: 'Finances',
    keywords: ['tithe', 'tithing', 'offering', 'storehouse', 'firstfruits', 'giving', 'sow and reap', 'cheerful giver', 'bring ye all the tithes'],
    primaryVerse: { book: 'Malachi', chapter: 3, verse: 10, label: 'Malachi 3:10' },
    relatedVerses: [
      { book: 'Proverbs', chapter: 3, verse: 9, label: 'Proverbs 3:9-10' },
      { book: '2 Corinthians', chapter: 9, verse: 7, label: '2 Corinthians 9:7' },
      { book: 'Luke', chapter: 6, verse: 38, label: 'Luke 6:38' }
    ],
    summary: 'Honoring God with the firstfruits of wealth and experiencing windows of heaven open.'
  },
  {
    id: 'topic-prosperity-work',
    topic: 'Prosperity, Work & Diligence',
    category: 'Finances',
    keywords: ['prosperity', 'power to get wealth', 'prosper and be in health', 'blessing of the lord maketh rich', 'hand of the diligent', 'work of your hands'],
    primaryVerse: { book: 'Deuteronomy', chapter: 8, verse: 18, label: 'Deuteronomy 8:18' },
    relatedVerses: [
      { book: '3 John', chapter: 1, verse: 2, label: '3 John 1:2' },
      { book: 'Proverbs', chapter: 10, verse: 22, label: 'Proverbs 10:22' },
      { book: 'Psalms', chapter: 112, verse: 3, label: 'Psalms 112:3' }
    ],
    summary: 'God gives the power to get wealth to establish His covenant in the earth.'
  },
  {
    id: 'topic-debt-freedom',
    topic: 'Freedom from Debt & Financial Wisdom',
    category: 'Finances',
    keywords: ['debt', 'owe no man', 'borrower is servant to the lender', 'lender to many nations', 'financial wisdom'],
    primaryVerse: { book: 'Romans', chapter: 13, verse: 8, label: 'Romans 13:8' },
    relatedVerses: [
      { book: 'Proverbs', chapter: 22, verse: 7, label: 'Proverbs 22:7' },
      { book: 'Deuteronomy', chapter: 28, verse: 12, label: 'Deuteronomy 28:12' }
    ],
    summary: 'Wisdom for living unentangled by debt and walking in divine abundance.'
  },

  // 2. SPIRITUAL WARFARE & VICTORY
  {
    id: 'topic-spiritual-warfare',
    topic: 'Spiritual Warfare & Weapons of Victory',
    category: 'Spiritual Warfare',
    keywords: ['spiritual warfare', 'weapons of our warfare', 'pulling down of strongholds', 'wrestle not against flesh and blood', 'resist the devil', 'principalities and powers'],
    primaryVerse: { book: '2 Corinthians', chapter: 10, verse: 4, label: '2 Corinthians 10:4' },
    relatedVerses: [
      { book: 'Ephesians', chapter: 6, verse: 12, label: 'Ephesians 6:12' },
      { book: 'James', chapter: 4, verse: 7, label: 'James 4:7' },
      { book: '1 John', chapter: 4, verse: 4, label: '1 John 4:4' }
    ],
    summary: 'Spiritual weapons that are mighty through God to pull down every demonic stronghold.'
  },
  {
    id: 'topic-overcoming-fear',
    topic: 'Overcoming Fear & Walking in Boldness',
    category: 'Spiritual Warfare',
    keywords: ['fear not', 'spirit of fear', 'fear has torment', 'be strong and courageous', 'lord is my light and salvation whom shall i fear', 'fear of man'],
    primaryVerse: { book: '2 Timothy', chapter: 1, verse: 7, label: '2 Timothy 1:7' },
    relatedVerses: [
      { book: 'Isaiah', chapter: 41, verse: 10, label: 'Isaiah 41:10' },
      { book: 'Psalms', chapter: 27, verse: 1, label: 'Psalms 27:1' },
      { book: 'Joshua', chapter: 1, verse: 9, label: 'Joshua 1:9' }
    ],
    summary: 'God has not given us a spirit of fear, but of power, love, and a sound mind.'
  },
  {
    id: 'topic-deliverance',
    topic: 'Deliverance & Divine Protection',
    category: 'Spiritual Warfare',
    keywords: ['deliverance', 'delivered from the snare of the fowler', 'many are the afflictions of the righteous', 'delivered out of them all', 'upon mount zion shall be deliverance'],
    primaryVerse: { book: 'Psalms', chapter: 34, verse: 19, label: 'Psalms 34:19' },
    relatedVerses: [
      { book: 'Obadiah', chapter: 1, verse: 17, label: 'Obadiah 1:17' },
      { book: 'Colossians', chapter: 1, verse: 13, label: 'Colossians 1:13' },
      { book: 'Psalms', chapter: 91, verse: 3, label: 'Psalms 91:3' }
    ],
    summary: 'God delivers His people out of every affliction and transfers them into His kingdom.'
  },

  // 3. HEALING & HEALTH
  {
    id: 'topic-divine-healing',
    topic: 'Divine Healing & Wholeness',
    category: 'Healing & Health',
    keywords: ['healing', 'divine healing', 'by his stripes', 'healer', 'sick', 'cure', 'prayer of faith shall save the sick', 'sent his word and healed them'],
    primaryVerse: { book: 'Isaiah', chapter: 53, verse: 5, label: 'Isaiah 53:5' },
    relatedVerses: [
      { book: '1 Peter', chapter: 2, verse: 24, label: '1 Peter 2:24' },
      { book: 'Exodus', chapter: 15, verse: 26, label: 'Exodus 15:26' },
      { book: 'Psalms', chapter: 107, verse: 20, label: 'Psalms 107:20' },
      { book: 'James', chapter: 5, verse: 14, label: 'James 5:14-15' }
    ],
    summary: 'Christ took our infirmities upon the cross; health and healing belong to the believer.'
  },
  {
    id: 'topic-long-life',
    topic: 'Long Life, Vitality & Strength',
    category: 'Healing & Health',
    keywords: ['long life', 'with long life will i satisfy him', 'youth renewed like the eagle', 'strength renewed', 'health to all their flesh'],
    primaryVerse: { book: 'Psalms', chapter: 91, verse: 16, label: 'Psalms 91:16' },
    relatedVerses: [
      { book: 'Proverbs', chapter: 4, verse: 22, label: 'Proverbs 4:22' },
      { book: 'Isaiah', chapter: 40, verse: 31, label: 'Isaiah 40:31' },
      { book: 'Psalms', chapter: 103, verse: 5, label: 'Psalms 103:5' }
    ],
    summary: 'God promises satisfaction with long life, renewed youth, and vitality.'
  },

  // 4. HOLY SPIRIT & POWER
  {
    id: 'topic-holy-spirit-power',
    topic: 'The Holy Spirit, Power & Anointing',
    category: 'Holy Spirit',
    keywords: ['holy spirit', 'holy ghost', 'power from on high', 'anointing', 'anointing breaks the yoke', 'spirit of the lord is upon me', 'receive power after that the holy ghost'],
    primaryVerse: { book: 'Acts', chapter: 1, verse: 8, label: 'Acts 1:8' },
    relatedVerses: [
      { book: 'Luke', chapter: 4, verse: 18, label: 'Luke 4:18' },
      { book: 'Isaiah', chapter: 10, verse: 27, label: 'Isaiah 10:27' },
      { book: '1 John', chapter: 2, verse: 27, label: '1 John 2:27' }
    ],
    summary: 'Receiving supernatural power and holy boldness through the indwelling and baptism of the Holy Spirit.'
  },
  {
    id: 'topic-praying-in-tongues',
    topic: 'Praying in Tongues & Spiritual Gifts',
    category: 'Holy Spirit',
    keywords: ['tongues', 'speaking with tongues', 'praying in the spirit', 'unknown tongue', 'edifieth himself', 'spiritual gifts'],
    primaryVerse: { book: '1 Corinthians', chapter: 14, verse: 2, label: '1 Corinthians 14:2' },
    relatedVerses: [
      { book: '1 Corinthians', chapter: 14, verse: 4, label: '1 Corinthians 14:4' },
      { book: 'Jude', chapter: 1, verse: 20, label: 'Jude 1:20' },
      { book: '1 Corinthians', chapter: 12, verse: 7, label: '1 Corinthians 12:7-11' }
    ],
    summary: 'Building oneself up on the most holy faith by praying in the Holy Ghost.'
  },
  {
    id: 'topic-walking-in-spirit',
    topic: 'Walking in the Spirit & Godly Living',
    category: 'Holy Spirit',
    keywords: ['walk in the spirit', 'led by the spirit', 'not fulfill the lust of the flesh', 'carnally minded', 'spiritually minded is life and peace'],
    primaryVerse: { book: 'Galatians', chapter: 5, verse: 16, label: 'Galatians 5:16' },
    relatedVerses: [
      { book: 'Romans', chapter: 8, verse: 14, label: 'Romans 8:14' },
      { book: 'Galatians', chapter: 5, verse: 25, label: 'Galatians 5:25' }
    ],
    summary: 'Living and walking in alignment with the Spirit of God to bear eternal fruit.'
  },

  // 5. FAITH & PRAYER
  {
    id: 'topic-faith',
    topic: 'Living Faith & Believing God',
    category: 'Faith & Prayer',
    keywords: ['faith', 'have faith in god', 'walk by faith not by sight', 'faith cometh by hearing', 'shield of faith', 'without faith impossible to please god', 'faith as a grain of mustard seed'],
    primaryVerse: { book: 'Hebrews', chapter: 11, verse: 1, label: 'Hebrews 11:1' },
    relatedVerses: [
      { book: 'Romans', chapter: 10, verse: 17, label: 'Romans 10:17' },
      { book: 'Mark', chapter: 11, verse: 22, label: 'Mark 11:22-24' },
      { book: '2 Corinthians', chapter: 5, verse: 7, label: '2 Corinthians 5:7' }
    ],
    summary: 'The substance of things hoped for and evidence of unseen spiritual reality.'
  },
  {
    id: 'topic-prayer-answers',
    topic: 'Effective Prayer & Answered Petitions',
    category: 'Faith & Prayer',
    keywords: ['prayer', 'ask and it shall be given', 'call upon me and i will answer', 'pray without ceasing', 'effectual fervent prayer of a righteous man'],
    primaryVerse: { book: 'Jeremiah', chapter: 33, verse: 3, label: 'Jeremiah 33:3' },
    relatedVerses: [
      { book: 'Matthew', chapter: 7, verse: 7, label: 'Matthew 7:7' },
      { book: 'James', chapter: 5, verse: 16, label: 'James 5:16' },
      { book: '1 Thessalonians', chapter: 5, verse: 17, label: '1 Thessalonians 5:17' }
    ],
    summary: 'Approaching God in confidence that He hears and answers our earnest cries.'
  },
  {
    id: 'topic-fasting-prayer',
    topic: 'Fasting & Consecration',
    category: 'Faith & Prayer',
    keywords: ['fasting', 'fast', 'fast that i have chosen', 'loose the bands of wickedness', 'afflict your souls', 'when ye fast be not as the hypocrites'],
    primaryVerse: { book: 'Isaiah', chapter: 58, verse: 6, label: 'Isaiah 58:6' },
    relatedVerses: [
      { book: 'Matthew', chapter: 6, verse: 16, label: 'Matthew 6:16-18' },
      { book: 'Ezra', chapter: 8, verse: 23, label: 'Ezra 8:23' }
    ],
    summary: 'Consecrating body and soul to break heavy burdens and let the oppressed go free.'
  },
  {
    id: 'topic-waiting-on-god',
    topic: 'Waiting on the Lord & Patience',
    category: 'Faith & Prayer',
    keywords: ['wait on the lord', 'they that wait upon the lord', 'renew their strength', 'mount up with wings as eagles', 'patience in tribulation'],
    primaryVerse: { book: 'Isaiah', chapter: 40, verse: 31, label: 'Isaiah 40:31' },
    relatedVerses: [
      { book: 'Psalms', chapter: 27, verse: 14, label: 'Psalms 27:14' },
      { book: 'Lamentations', chapter: 3, verse: 25, label: 'Lamentations 3:25' }
    ],
    summary: 'Trusting God\'s perfect timing with quiet expectation and renewed strength.'
  },

  // 6. PEACE & COMFORT
  {
    id: 'topic-anxiety-worry',
    topic: 'Overcoming Anxiety, Worry & Depression',
    category: 'Peace & Comfort',
    keywords: ['anxiety', 'anxious', 'worry', 'depressed', 'depression', 'be careful for nothing', 'casting all your care', 'take no thought for tomorrow', 'troubled heart'],
    primaryVerse: { book: 'Philippians', chapter: 4, verse: 6, label: 'Philippians 4:6-7' },
    relatedVerses: [
      { book: '1 Peter', chapter: 5, verse: 7, label: '1 Peter 5:7' },
      { book: 'Matthew', chapter: 6, verse: 34, label: 'Matthew 6:34' },
      { book: 'Psalms', chapter: 34, verse: 18, label: 'Psalms 34:18' }
    ],
    summary: 'Casting every heavy burden upon God through thanksgiving, replacing panic with divine peace.'
  },
  {
    id: 'topic-peace-god',
    topic: 'The Supernatural Peace of God',
    category: 'Peace & Comfort',
    keywords: ['peace', 'peace i leave with you', 'my peace i give unto you', 'perfect peace', 'whose mind is stayed on thee', 'peace that passes all understanding'],
    primaryVerse: { book: 'John', chapter: 14, verse: 27, label: 'John 14:27' },
    relatedVerses: [
      { book: 'Isaiah', chapter: 26, verse: 3, label: 'Isaiah 26:3' },
      { book: 'Colossians', chapter: 3, verse: 15, label: 'Colossians 3:15' }
    ],
    summary: 'A calm, unshakeable tranquility anchored in the presence of Jesus Christ.'
  },
  {
    id: 'topic-joy-mourning',
    topic: 'Joy in Place of Mourning',
    category: 'Peace & Comfort',
    keywords: ['joy of the lord is your strength', 'joy', 'weeping may endure for a night', 'joy cometh in the morning', 'oil of joy for mourning', 'garment of praise'],
    primaryVerse: { book: 'Psalms', chapter: 30, verse: 5, label: 'Psalms 30:5' },
    relatedVerses: [
      { book: 'Nehemiah', chapter: 8, verse: 10, label: 'Nehemiah 8:10' },
      { book: 'Isaiah', chapter: 61, verse: 3, label: 'Isaiah 61:3' },
      { book: 'Psalms', chapter: 16, verse: 11, label: 'Psalms 16:11' }
    ],
    summary: 'Sorrow is temporary; God replaces grief with the triumphant joy of the morning.'
  },

  // 7. FAMILY & LOVE
  {
    id: 'topic-marriage',
    topic: 'Marriage, Covenant & Fidelity',
    category: 'Family & Love',
    keywords: ['marriage', 'husband', 'wife', 'two shall become one flesh', 'husbands love your wives', 'marriage is honorable in all', 'what god hath joined together'],
    primaryVerse: { book: 'Ephesians', chapter: 5, verse: 25, label: 'Ephesians 5:25' },
    relatedVerses: [
      { book: 'Genesis', chapter: 2, verse: 24, label: 'Genesis 2:24' },
      { book: 'Hebrews', chapter: 13, verse: 4, label: 'Hebrews 13:4' },
      { book: 'Ecclesiastes', chapter: 4, verse: 12, label: 'Ecclesiastes 4:12' }
    ],
    summary: 'A holy covenant mirroring Christ’s sacrificial devotion and unconditional love for the Church.'
  },
  {
    id: 'topic-children-parenting',
    topic: 'Children, Parenting & Heritage',
    category: 'Family & Love',
    keywords: ['children', 'train up a child', 'heritage of the lord', 'arrows in the hand of a mighty man', 'children obey your parents', 'nurture and admonition'],
    primaryVerse: { book: 'Proverbs', chapter: 22, verse: 6, label: 'Proverbs 22:6' },
    relatedVerses: [
      { book: 'Psalms', chapter: 127, verse: 3, label: 'Psalms 127:3' },
      { book: 'Ephesians', chapter: 6, verse: 4, label: 'Ephesians 6:4' }
    ],
    summary: 'Raising sons and daughters in the nurture and wisdom of the Lord as a living heritage.'
  },
  {
    id: 'topic-forgiveness',
    topic: 'Forgiveness & Releasing Bitterness',
    category: 'Family & Love',
    keywords: ['forgiveness', 'forgive', 'forgive one another', 'if ye forgive men their trespasses', 'root of bitterness', 'tenderhearted forgiving one another'],
    primaryVerse: { book: 'Ephesians', chapter: 4, verse: 32, label: 'Ephesians 4:32' },
    relatedVerses: [
      { book: 'Matthew', chapter: 6, verse: 14, label: 'Matthew 6:14-15' },
      { book: 'Colossians', chapter: 3, verse: 13, label: 'Colossians 3:13' },
      { book: '1 John', chapter: 1, verse: 9, label: '1 John 1:9' }
    ],
    summary: 'Freely forgiving others as Christ forgave us, breaking the snare of resentment.'
  },

  // 8. SALVATION & GRACE
  {
    id: 'topic-salvation',
    topic: 'Salvation, Repentance & Grace',
    category: 'Salvation & Grace',
    keywords: ['salvation', 'saved', 'confess with thy mouth', 'believe in thine heart', 'by grace are ye saved through faith', 'repent', 'no other name under heaven'],
    primaryVerse: { book: 'Romans', chapter: 10, verse: 9, label: 'Romans 10:9-10' },
    relatedVerses: [
      { book: 'John', chapter: 3, verse: 16, label: 'John 3:16' },
      { book: 'Ephesians', chapter: 2, verse: 8, label: 'Ephesians 2:8-9' },
      { book: 'Acts', chapter: 4, verse: 12, label: 'Acts 4:12' }
    ],
    summary: 'The free gift of eternal life obtained by grace through faith in the resurrected Christ.'
  },
  {
    id: 'topic-throne-of-grace',
    topic: 'The Throne of Grace & Divine Mercy',
    category: 'Salvation & Grace',
    keywords: ['throne of grace', 'obtain mercy', 'find grace to help in time of need', 'mercies are new every morning', 'great is thy faithfulness'],
    primaryVerse: { book: 'Hebrews', chapter: 4, verse: 16, label: 'Hebrews 4:16' },
    relatedVerses: [
      { book: 'Lamentations', chapter: 3, verse: 22, label: 'Lamentations 3:22-23' },
      { book: 'Titus', chapter: 2, verse: 11, label: 'Titus 2:11' }
    ],
    summary: 'Approaching God’s throne boldly to receive timely help, compassion, and boundless grace.'
  },
  {
    id: 'topic-praise-thanksgiving',
    topic: 'Praise, Worship & Thanksgiving',
    category: 'Salvation & Grace',
    keywords: ['praise', 'thanksgiving', 'enter into his gates with thanksgiving', 'in his courts with praise', 'let everything that hath breath praise the lord', 'worship in spirit and in truth'],
    primaryVerse: { book: 'Psalms', chapter: 100, verse: 4, label: 'Psalms 100:4' },
    relatedVerses: [
      { book: 'Psalms', chapter: 150, verse: 6, label: 'Psalms 150:6' },
      { book: 'John', chapter: 4, verse: 24, label: 'John 4:24' },
      { book: '1 Thessalonians', chapter: 5, verse: 18, label: '1 Thessalonians 5:18' }
    ],
    summary: 'Entering God’s presence with exuberant praise and offering continuous sacrifices of thanksgiving.'
  },

  // 9. WISDOM & DESTINY
  {
    id: 'topic-divine-destiny',
    topic: 'Godly Purpose, Destiny & Future',
    category: 'Wisdom & Destiny',
    keywords: ['thoughts i think toward you', 'plans to prosper you', 'expected end', 'future and a hope', 'all things work together for good', 'predestined', 'called according to his purpose'],
    primaryVerse: { book: 'Jeremiah', chapter: 29, verse: 11, label: 'Jeremiah 29:11' },
    relatedVerses: [
      { book: 'Romans', chapter: 8, verse: 28, label: 'Romans 8:28' },
      { book: 'Ephesians', chapter: 2, verse: 10, label: 'Ephesians 2:10' },
      { book: 'Proverbs', chapter: 19, verse: 21, label: 'Proverbs 19:21' }
    ],
    summary: 'God has authored intentional plans of peace, divine elevation, and an expected glorious end.'
  },
  {
    id: 'topic-divine-wisdom',
    topic: 'Wisdom, Guidance & Direction',
    category: 'Wisdom & Destiny',
    keywords: ['wisdom is the principal thing', 'trust in the lord with all thine heart', 'lean not unto thine own understanding', 'acknowledge him and he shall direct thy paths', 'lamp unto my feet', 'light unto my path'],
    primaryVerse: { book: 'Proverbs', chapter: 3, verse: 5, label: 'Proverbs 3:5-6' },
    relatedVerses: [
      { book: 'James', chapter: 1, verse: 5, label: 'James 1:5' },
      { book: 'Psalms', chapter: 119, verse: 105, label: 'Psalms 119:105' },
      { book: 'Proverbs', chapter: 4, verse: 7, label: 'Proverbs 4:7' }
    ],
    summary: 'Seeking heavenly insight and allowing the Word of God to illuminate every life step.'
  },
  {
    id: 'topic-humility-elevation',
    topic: 'Humility, Servanthood & Honor',
    category: 'Wisdom & Destiny',
    keywords: ['humble yourselves in the sight of the lord', 'he shall lift you up', 'god resisteth the proud', 'giveth grace unto the humble', 'he that humbleth himself shall be exalted'],
    primaryVerse: { book: 'James', chapter: 4, verse: 10, label: 'James 4:10' },
    relatedVerses: [
      { book: '1 Peter', chapter: 5, verse: 6, label: '1 Peter 5:6' },
      { book: 'Proverbs', chapter: 18, verse: 12, label: 'Proverbs 18:12' },
      { book: 'Philippians', chapter: 2, verse: 5, label: 'Philippians 2:5-8' }
    ],
    summary: 'Before honor is humility; submitting self beneath God\'s mighty hand brings divine promotion.'
  }
];

/**
 * Searches the topical dictionary for exact or fuzzy keyword matches in a transcript or query.
 */
export function findTopicalMatch(rawText: string): BibleTopic | null {
  const lower = rawText.toLowerCase().trim();
  if (!lower) return null;

  // 1. Direct Topic Title Match
  for (const item of OPEN_BIBLE_TOPICS) {
    if (lower.includes(item.topic.toLowerCase())) {
      return item;
    }
  }

  // 2. Keyword Match (scoring by longest keyword match for precision)
  let bestMatch: { topic: BibleTopic; score: number } | null = null;

  for (const item of OPEN_BIBLE_TOPICS) {
    for (const keyword of item.keywords) {
      if (lower.includes(keyword.toLowerCase())) {
        const score = keyword.length;
        if (!bestMatch || score > bestMatch.score) {
          bestMatch = { topic: item, score };
        }
      }
    }
  }

  return bestMatch ? bestMatch.topic : null;
}

/**
 * Searches for all topics matching a user-typed query.
 */
export function searchTopicalTopics(query: string, limit = 5): BibleTopic[] {
  const q = query.toLowerCase().trim();
  if (!q) return OPEN_BIBLE_TOPICS.slice(0, limit);

  const matched = OPEN_BIBLE_TOPICS.filter((item) => {
    return (
      item.topic.toLowerCase().includes(q) ||
      item.category.toLowerCase().includes(q) ||
      item.summary.toLowerCase().includes(q) ||
      item.keywords.some((k) => k.toLowerCase().includes(q))
    );
  });

  return matched.slice(0, limit);
}
