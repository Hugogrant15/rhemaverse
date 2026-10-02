export interface ThematicScripture {
  id: string;
  topic: string;
  keywords: string[];
  primaryVerse: {
    book: string;
    chapter: number;
    verse: number;
    textSnippet: string;
  };
  relatedVerses?: Array<{
    book: string;
    chapter: number;
    verse: number;
  }>;
}

export const THEMATIC_SCRIPTURES: ThematicScripture[] = [
  {
    id: 'theme-jonah-fish',
    topic: 'Jonah & The Great Fish',
    keywords: ['jonah', 'fish', 'whale', 'belly of the fish', 'swallowed by', 'three days and three nights in the belly'],
    primaryVerse: {
      book: 'Jonah',
      chapter: 1,
      verse: 17,
      textSnippet: 'Now the LORD had prepared a great fish to swallow up Jonah. And Jonah was in the belly of the fish three days and three nights.'
    },
    relatedVerses: [
      { book: 'Jonah', chapter: 2, verse: 1 },
      { book: 'Matthew', chapter: 12, verse: 40 }
    ]
  },
  {
    id: 'theme-creation',
    topic: 'Creation of Heavens & Earth',
    keywords: ['in the beginning', 'created the heaven', 'created the earth', 'let there be light', 'spirit moved upon the face', 'creation of the world'],
    primaryVerse: {
      book: 'Genesis',
      chapter: 1,
      verse: 1,
      textSnippet: 'In the beginning God created the heaven and the earth.'
    },
    relatedVerses: [
      { book: 'Genesis', chapter: 1, verse: 3 },
      { book: 'John', chapter: 1, verse: 1 },
      { book: 'Colossians', chapter: 1, verse: 16 }
    ]
  },
  {
    id: 'theme-armor-god',
    topic: 'Whole Armor of God',
    keywords: ['armor of god', 'armour of god', 'shield of faith', 'helmet of salvation', 'breastplate of righteousness', 'sword of the spirit', 'belt of truth'],
    primaryVerse: {
      book: 'Ephesians',
      chapter: 6,
      verse: 11,
      textSnippet: 'Put on the whole armour of God, that ye may be able to stand against the wiles of the devil.'
    },
    relatedVerses: [
      { book: 'Ephesians', chapter: 6, verse: 14 },
      { book: 'Ephesians', chapter: 6, verse: 16 }
    ]
  },
  {
    id: 'theme-shepherd-psalm',
    topic: 'The Lord is My Shepherd',
    keywords: ['lord is my shepherd', 'green pastures', 'still waters', 'valley of the shadow of death', 'my cup runneth over', 'goodness and mercy'],
    primaryVerse: {
      book: 'Psalms',
      chapter: 23,
      verse: 1,
      textSnippet: 'The LORD is my shepherd; I shall not want.'
    },
    relatedVerses: [
      { book: 'Psalms', chapter: 23, verse: 4 },
      { book: 'Psalms', chapter: 23, verse: 6 }
    ]
  },
  {
    id: 'theme-healing-stripes',
    topic: 'Healing by His Stripes',
    keywords: ['by his stripes', 'by whose stripes', 'wounded for our transgressions', 'bruised for our iniquities', 'chastisement of our peace'],
    primaryVerse: {
      book: 'Isaiah',
      chapter: 53,
      verse: 5,
      textSnippet: 'But he was wounded for our transgressions, he was bruised for our iniquities: the chastisement of our peace was upon him; and with his stripes we are healed.'
    },
    relatedVerses: [
      { book: '1 Peter', chapter: 2, verse: 24 }
    ]
  },
  {
    id: 'theme-more-conquerors',
    topic: 'More Than Conquerors',
    keywords: ['more than conquerors', 'who shall separate us', 'neither death nor life', 'love of god which is in christ'],
    primaryVerse: {
      book: 'Romans',
      chapter: 8,
      verse: 37,
      textSnippet: 'Nay, in all these things we are more than conquerors through him that loved us.'
    }
  },
  {
    id: 'theme-can-do-all-things',
    topic: 'Strength in Christ',
    keywords: ['i can do all things', 'through christ who strengthens', 'through christ which strengtheneth me'],
    primaryVerse: {
      book: 'Philippians',
      chapter: 4,
      verse: 13,
      textSnippet: 'I can do all things through Christ which strengtheneth me.'
    }
  },
  {
    id: 'theme-faith-substance',
    topic: 'Faith Definition',
    keywords: ['faith is the substance', 'things hoped for', 'evidence of things not seen', 'without faith it is impossible'],
    primaryVerse: {
      book: 'Hebrews',
      chapter: 11,
      verse: 1,
      textSnippet: 'Now faith is the substance of things hoped for, the evidence of things not seen.'
    },
    relatedVerses: [
      { book: 'Hebrews', chapter: 11, verse: 6 }
    ]
  },
  {
    id: 'theme-fruit-spirit',
    topic: 'Fruit of the Spirit',
    keywords: ['fruit of the spirit', 'love joy peace', 'longsuffering gentleness', 'patience kindness goodness'],
    primaryVerse: {
      book: 'Galatians',
      chapter: 5,
      verse: 22,
      textSnippet: 'But the fruit of the Spirit is love, joy, peace, longsuffering, gentleness, goodness, faith.'
    }
  },
  {
    id: 'theme-god-so-loved',
    topic: 'For God So Loved The World',
    keywords: ['for god so loved the world', 'whosoever believeth', 'everlasting life', 'gave his only begotten'],
    primaryVerse: {
      book: 'John',
      chapter: 3,
      verse: 16,
      textSnippet: 'For God so loved the world, that he gave his only begotten Son, that whosoever believeth in him should not perish, but have everlasting life.'
    }
  },
  {
    id: 'theme-david-goliath',
    topic: 'David & Goliath',
    keywords: ['david and goliath', 'goliath', 'uncircumcised philistine', 'sling and stone', 'sword and spear', 'battle is the lords'],
    primaryVerse: {
      book: '1 Samuel',
      chapter: 17,
      verse: 45,
      textSnippet: 'Then said David to the Philistine, Thou comest to me with a sword, and with a spear, and with a shield: but I come to thee in the name of the LORD of hosts.'
    }
  },
  {
    id: 'theme-new-creation',
    topic: 'New Creation in Christ',
    keywords: ['new creation', 'new creature', 'old things are passed away', 'all things are become new', 'if any man be in christ'],
    primaryVerse: {
      book: '2 Corinthians',
      chapter: 5,
      verse: 17,
      textSnippet: 'Therefore if any man be in Christ, he is a new creature: old things are passed away; behold, all things are become new.'
    }
  },
  {
    id: 'theme-no-weapon',
    topic: 'No Weapon Formed Shall Prosper',
    keywords: ['no weapon formed against you', 'no weapon formed against thee', 'every tongue that shall rise'],
    primaryVerse: {
      book: 'Isaiah',
      chapter: 54,
      verse: 17,
      textSnippet: 'No weapon that is formed against thee shall prosper; and every tongue that shall rise against thee in judgment thou shalt condemn.'
    }
  },
  {
    id: 'theme-plans-prosper',
    topic: 'Plans to Prosper You',
    keywords: ['i know the thoughts', 'plans i have for you', 'thoughts of peace and not of evil', 'expected end', 'future and a hope'],
    primaryVerse: {
      book: 'Jeremiah',
      chapter: 29,
      verse: 11,
      textSnippet: 'For I know the thoughts that I think toward you, saith the LORD, thoughts of peace, and not of evil, to give you an expected end.'
    }
  },
  {
    id: 'theme-trust-lord',
    topic: 'Trust in the Lord with All Your Heart',
    keywords: ['trust in the lord with all your heart', 'lean not unto thine own understanding', 'in all thy ways acknowledge him'],
    primaryVerse: {
      book: 'Proverbs',
      chapter: 3,
      verse: 5,
      textSnippet: 'Trust in the LORD with all thine heart; and lean not unto thine own understanding.'
    }
  },
  {
    id: 'theme-be-still',
    topic: 'Be Still and Know That I Am God',
    keywords: ['be still and know', 'be still and know that i am god', 'exalted among the heathen'],
    primaryVerse: {
      book: 'Psalms',
      chapter: 46,
      verse: 10,
      textSnippet: 'Be still, and know that I am God: I will be exalted among the heathen, I will be exalted in the earth.'
    }
  },
  {
    id: 'theme-daniel-lions',
    topic: "Daniel in the Lions' Den",
    keywords: ['lions den', 'lions den', 'shut the lions mouths', 'angel shut the lions'],
    primaryVerse: {
      book: 'Daniel',
      chapter: 6,
      verse: 22,
      textSnippet: 'My God hath sent his angel, and hath shut the lions\' mouths, that they have not hurt me.'
    }
  },
  {
    id: 'theme-fiery-furnace',
    topic: 'Three Hebrew Boys / Fiery Furnace',
    keywords: ['shadrach', 'meshach', 'abednego', 'fiery furnace', 'fourth man in the fire', 'like the son of god'],
    primaryVerse: {
      book: 'Daniel',
      chapter: 3,
      verse: 25,
      textSnippet: 'He answered and said, Lo, I see four men loose, walking in the midst of the fire, and they have no hurt; and the form of the fourth is like the Son of God.'
    }
  },
  {
    id: 'theme-secret-place',
    topic: 'The Secret Place of the Most High',
    keywords: ['secret place of the most high', 'shadow of the almighty', 'thousand shall fall at thy side', 'no plague come nigh thy dwelling'],
    primaryVerse: {
      book: 'Psalms',
      chapter: 91,
      verse: 1,
      textSnippet: 'He that dwelleth in the secret place of the most High shall abide under the shadow of the Almighty.'
    }
  },
  {
    id: 'theme-great-commission',
    topic: 'The Great Commission',
    keywords: ['go ye into all the world', 'preach the gospel to every creature', 'make disciples of all nations', 'baptizing them in the name'],
    primaryVerse: {
      book: 'Mark',
      chapter: 16,
      verse: 15,
      textSnippet: 'And he said unto them, Go ye into all the world, and preach the gospel to every creature.'
    },
    relatedVerses: [
      { book: 'Matthew', chapter: 28, verse: 19 }
    ]
  },
  {
    id: 'theme-david-goliath',
    topic: 'David and Goliath',
    keywords: ['david and goliath', 'goliath', 'slingshot', 'five smooth stones', 'uncircumcised philistine', 'thou comest to me with a sword'],
    primaryVerse: {
      book: '1 Samuel',
      chapter: 17,
      verse: 45,
      textSnippet: 'Then said David to the Philistine, Thou comest to me with a sword, and with a spear, and with a shield: but I come to thee in the name of the LORD of hosts.'
    }
  },
  {
    id: 'theme-noahs-ark',
    topic: "Noah's Ark & The Flood",
    keywords: ['noah and the ark', "noah's ark", 'gopher wood', 'the great flood', 'two by two into the ark', 'olive leaf in her mouth'],
    primaryVerse: {
      book: 'Genesis',
      chapter: 7,
      verse: 1,
      textSnippet: 'And the LORD said unto Noah, Come thou and all thy house into the ark; for thee have I seen righteous before me in this generation.'
    }
  },
  {
    id: 'theme-red-sea',
    topic: 'Parting of the Red Sea',
    keywords: ['parting of the red sea', 'red sea', 'divide the sea', 'walked upon dry ground through the midst of the sea', 'chariots of pharaoh'],
    primaryVerse: {
      book: 'Exodus',
      chapter: 14,
      verse: 21,
      textSnippet: 'And Moses stretched out his hand over the sea; and the LORD caused the sea to go back by a strong east wind all that night, and made the sea dry land, and the waters were divided.'
    }
  },
  {
    id: 'theme-ten-commandments',
    topic: 'The Ten Commandments',
    keywords: ['ten commandments', 'mount sinai', 'tables of stone', 'thou shalt have no other gods', 'written with the finger of god'],
    primaryVerse: {
      book: 'Exodus',
      chapter: 20,
      verse: 3,
      textSnippet: 'Thou shalt have no other gods before me.'
    }
  },
  {
    id: 'theme-beatitudes',
    topic: 'The Beatitudes / Sermon on the Mount',
    keywords: ['beatitudes', 'sermon on the mount', 'blessed are the poor in spirit', 'blessed are the meek', 'blessed are the peacemakers'],
    primaryVerse: {
      book: 'Matthew',
      chapter: 5,
      verse: 3,
      textSnippet: 'Blessed are the poor in spirit: for theirs is the kingdom of heaven.'
    }
  },
  {
    id: 'theme-prodigal-son',
    topic: 'The Prodigal Son',
    keywords: ['prodigal son', 'lost son', 'riotous living', 'fatted calf', 'for this my son was dead', 'wasted his substance'],
    primaryVerse: {
      book: 'Luke',
      chapter: 15,
      verse: 24,
      textSnippet: 'For this my son was dead, and is alive again; he was lost, and is found. And they began to be merry.'
    }
  },
  {
    id: 'theme-good-samaritan',
    topic: 'The Good Samaritan',
    keywords: ['good samaritan', 'fell among thieves', 'who is my neighbour', 'bound up his wounds', 'poured in oil and wine'],
    primaryVerse: {
      book: 'Luke',
      chapter: 10,
      verse: 33,
      textSnippet: 'But a certain Samaritan, as he journeyed, came where he was: and when he saw him, he had compassion on him.'
    }
  },
  {
    id: 'theme-fruit-spirit',
    topic: 'The Fruit of the Spirit',
    keywords: ['fruit of the spirit', 'love joy peace longsuffering', 'gentleness goodness faith meekness temperance'],
    primaryVerse: {
      book: 'Galatians',
      chapter: 5,
      verse: 22,
      textSnippet: 'But the fruit of the Spirit is love, joy, peace, longsuffering, gentleness, goodness, faith, Meekness, temperance: against such there is no law.'
    }
  },
  {
    id: 'theme-love-chapter',
    topic: 'The Love Chapter (Charity)',
    keywords: ['charity never faileth', 'love is patient love is kind', 'charity suffereth long', 'though i speak with the tongues of men', 'greatest of these is charity'],
    primaryVerse: {
      book: '1 Corinthians',
      chapter: 13,
      verse: 4,
      textSnippet: 'Charity suffereth long, and is kind; charity envieth not; charity vaunteth not itself, is not puffed up.'
    }
  },
  {
    id: 'theme-faith-hall',
    topic: 'Faith Hall of Fame',
    keywords: ['now faith is the substance', 'evidence of things not seen', 'without faith it is impossible to please god', 'faith of abraham'],
    primaryVerse: {
      book: 'Hebrews',
      chapter: 11,
      verse: 1,
      textSnippet: 'Now faith is the substance of things hoped for, the evidence of things not seen.'
    }
  },
  {
    id: 'theme-pentecost',
    topic: 'The Day of Pentecost',
    keywords: ['day of pentecost', 'rushing mighty wind', 'cloven tongues like as of fire', 'filled with the holy ghost', 'spoke with other tongues'],
    primaryVerse: {
      book: 'Acts',
      chapter: 2,
      verse: 4,
      textSnippet: 'And they were all filled with the Holy Ghost, and began to speak with other tongues, as the Spirit gave them utterance.'
    }
  },
  {
    id: 'theme-lords-prayer',
    topic: "The Lord's Prayer",
    keywords: ['our father which art in heaven', "the lord's prayer", 'hallowed be thy name', 'thy kingdom come thy will be done', 'give us this day our daily bread'],
    primaryVerse: {
      book: 'Matthew',
      chapter: 6,
      verse: 9,
      textSnippet: 'After this manner therefore pray ye: Our Father which art in heaven, Hallowed be thy name.'
    }
  },
  {
    id: 'theme-fig-tree',
    topic: 'Jesus & The Fig Tree',
    keywords: ['fig tree', 'cursed the fig tree', 'barren fig tree', 'withered away', 'nothing on it but leaves', 'parable of the fig tree'],
    primaryVerse: {
      book: 'Matthew',
      chapter: 21,
      verse: 19,
      textSnippet: 'And when he saw a fig tree in the way, he came to it, and found nothing thereon, but leaves only, and said unto it, Let no fruit grow on thee henceforward for ever. And presently the fig tree withered away.'
    },
    relatedVerses: [
      { book: 'Mark', chapter: 11, verse: 21 },
      { book: 'Luke', chapter: 13, verse: 6 }
    ]
  },
  {
    id: 'theme-tree-rivers',
    topic: 'Tree Planted by the Rivers of Water',
    keywords: ['tree planted by the rivers', 'tree planted by the water', 'rivers of water', 'leaf shall not wither', 'fruit in his season', 'tree planted by rivers of water'],
    primaryVerse: {
      book: 'Psalms',
      chapter: 1,
      verse: 3,
      textSnippet: 'And he shall be like a tree planted by the rivers of water, that bringeth forth his fruit in his season; his leaf also shall not wither; and whatsoever he doeth shall prosper.'
    },
    relatedVerses: [
      { book: 'Jeremiah', chapter: 17, verse: 8 }
    ]
  },
  {
    id: 'theme-born-again',
    topic: 'Being Born Again / The New Birth',
    keywords: ['born again', 'except a man be born again', 'nicodemus', 'born of water and of the spirit', 'new birth', 'kingdom of god except a man be born'],
    primaryVerse: {
      book: 'John',
      chapter: 3,
      verse: 3,
      textSnippet: 'Jesus answered and said unto him, Verily, verily, I say unto thee, Except a man be born again, he cannot see the kingdom of God.'
    },
    relatedVerses: [
      { book: 'John', chapter: 3, verse: 5 },
      { book: '1 Peter', chapter: 1, verse: 23 },
      { book: '2 Corinthians', chapter: 5, verse: 17 }
    ]
  },
  {
    id: 'theme-seed-abraham',
    topic: 'The Seed of Abraham',
    keywords: ['seed of abraham', "abraham's seed", 'heirs according to the promise', 'blessing of abraham', 'if ye be christ then are ye abraham'],
    primaryVerse: {
      book: 'Galatians',
      chapter: 3,
      verse: 29,
      textSnippet: "And if ye be Christ's, then are ye Abraham's seed, and heirs according to the promise."
    },
    relatedVerses: [
      { book: 'Genesis', chapter: 22, verse: 18 },
      { book: 'Galatians', chapter: 3, verse: 16 }
    ]
  },
  {
    id: 'theme-story-isaac',
    topic: 'The Story of Isaac / Sacrifice & Sowing',
    keywords: ['story of isaac', 'offering of isaac', 'sacrifice of isaac', 'thine only son isaac', 'isaac sowed in that land', 'hundredfold in the same year', 'god will provide himself a lamb', 'ram in the thicket'],
    primaryVerse: {
      book: 'Genesis',
      chapter: 22,
      verse: 2,
      textSnippet: 'And he said, Take now thy son, thine only son Isaac, whom thou lovest, and get thee into the land of Moriah; and offer him there for a burnt offering upon one of the mountains which I will tell thee of.'
    },
    relatedVerses: [
      { book: 'Genesis', chapter: 22, verse: 14 },
      { book: 'Genesis', chapter: 26, verse: 12 }
    ]
  },
  {
    id: 'theme-benefits-righteousness',
    topic: 'Benefits & Blessings of Righteousness',
    keywords: ['benefits of righteousness', 'blessings of righteousness', 'bless the righteous', 'compass him as with a shield', 'eyes of the lord are upon the righteous', 'righteous shall flourish', 'righteousness exalteth'],
    primaryVerse: {
      book: 'Psalms',
      chapter: 5,
      verse: 12,
      textSnippet: 'For thou, LORD, wilt bless the righteous; with favour wilt thou compass him as with a shield.'
    },
    relatedVerses: [
      { book: 'Psalms', chapter: 34, verse: 15 },
      { book: 'Proverbs', chapter: 10, verse: 6 },
      { book: 'Proverbs', chapter: 11, verse: 18 }
    ]
  }
];

export function detectThematicScripture(text: string): ThematicScripture | null {
  const lower = text.toLowerCase();
  for (const theme of THEMATIC_SCRIPTURES) {
    for (const keyword of theme.keywords) {
      if (lower.includes(keyword)) {
        return theme;
      }
    }
  }
  return null;
}
