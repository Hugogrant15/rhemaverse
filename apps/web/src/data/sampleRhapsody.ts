import { displayDateFor, splitIntoReadings } from '../utils/rhapsodyImport';

export interface RhapsodyArticle {
  id: string;
  date: string; // ISO date 'YYYY-MM-DD'
  displayDate: string; // e.g. "SUNDAY 11TH OCTOBER 2026"
  topic: string;
  themeVerse: {
    reference: string;
    text: string;
    translation?: string;
  };
  paragraphs: string[];
  confession: string; // Proclamation / Prayer read in unison
  isPrayer?: boolean; // prayer or confession
  furtherStudy: Array<{
    reference: string;
    text?: string;
  }>;
  oneYearPlan: string;
  twoYearPlan: string;
  author?: string;
}

export type RhapsodySlideType = 
  | 'title'
  | 'anchor'
  | 'body'
  | 'confession'
  | 'further_study'
  | 'reading_plan';

export interface RhapsodySlideItem {
  id: string;
  articleId: string;
  type: RhapsodySlideType;
  title: string;
  subtitle?: string;
  content: string;
  reference?: string;
  pageNumber?: number;
  totalPages?: number;
}

export const SAMPLE_RHAPSODY_ARTICLES: RhapsodyArticle[] = [
  {
    id: 'ror-2026-10-11',
    date: '2026-10-11',
    displayDate: 'OCTOBER 11TH 2026',
    topic: 'CHRIST IN YOU: THE HOPE OF GLORY',
    author: 'Pastor Chris Oyakhilome DSc. D.D.',
    themeVerse: {
      reference: 'Colossians 1:27 KJV',
      text: 'To whom God would make known what is the riches of the glory of this mystery among the Gentiles; which is Christ in you, the hope of glory:',
      translation: 'KJV'
    },
    paragraphs: [
      'The greatest mystery hidden from ages and generations has been unveiled to the Church. It is not that you are trying to reach God in heaven, but that Christ Jesus, in all His majesty, dominion, and victory, has made your heart His eternal home.',
      'When you received Christ, you did not merely accept a religion; you received divine life. The life of God was imparted to your spirit. This means weakness, sickness, poverty, and failure can no longer have dominion over you.',
      'Whatever glory means—beauty, honor, excellence, prosperity, and divine health—its guarantee and reality in your life is the indwelling presence of Christ. Hallelujah!'
    ],
    confession: 'Christ lives in me! I am not ordinary. Divinity is at work in every fiber of my being. The glory of God radiates in and through me today. I walk in perpetual victory, health, and dominion, in the Name of Jesus Christ. Amen!',
    isPrayer: false,
    furtherStudy: [
      {
        reference: '1 John 4:4 KJV',
        text: 'Ye are of God, little children, and have overcome them: because greater is he that is in you, than he that is in the world.'
      },
      {
        reference: 'Romans 8:10-11 KJV',
        text: 'And if Christ be in you, the body is dead because of sin; but the Spirit is life because of righteousness.'
      },
      {
        reference: 'Galatians 2:20 KJV',
        text: 'I am crucified with Christ: nevertheless I live; yet not I, but Christ liveth in me.'
      }
    ],
    oneYearPlan: '1 Thessalonians 4:1-18 & Isaiah 59-60',
    twoYearPlan: 'John 5:33-47 & 1 Kings 21'
  },
  {
    id: 'ror-2026-10-12',
    date: '2026-10-12',
    displayDate: 'OCTOBER 12TH 2026',
    topic: 'THE INHERITANCE OF THE SAINTS IN LIGHT',
    author: 'Pastor Chris Oyakhilome DSc. D.D.',
    themeVerse: {
      reference: 'Colossians 1:12 KJV',
      text: 'Giving thanks unto the Father, which hath made us meet to be partakers of the inheritance of the saints in light:',
      translation: 'KJV'
    },
    paragraphs: [
      'The Bible tells us that God has qualified us to share in the inheritance of the saints in the kingdom of light. You did not qualify yourself by human works; God qualified you through Christ Jesus.',
      'In this realm of light, darkness does not exist. Poverty has no place, sickness is a stranger, and fear has no ground. You walk in the fullness of God’s blessings every single day.'
    ],
    confession: 'I give thanks to the Father Who has qualified me to be a partaker of the inheritance of the saints in light! I walk in divine wisdom, supernatural wealth, and absolute safety, in Jesus’ Name. Amen.',
    isPrayer: false,
    furtherStudy: [
      {
        reference: 'Ephesians 1:11 KJV',
        text: 'In whom also we have obtained an inheritance, being predestinated according to the purpose of him who worketh all things after the counsel of his own will.'
      },
      {
        reference: 'Acts 20:32 KJV',
        text: 'And now, brethren, I commend you to God, and to the word of his grace, which is able to build you up, and to give you an inheritance among all them which are sanctified.'
      }
    ],
    oneYearPlan: '1 Thessalonians 5:1-28 & Isaiah 61-63',
    twoYearPlan: 'John 6:1-14 & 1 Kings 22'
  },
  {
    id: 'ror-2026-10-18',
    date: '2026-10-18',
    displayDate: 'OCTOBER 18TH 2026',
    topic: 'FAITH PROCLAMATIONS OF DOMINION',
    author: 'Pastor Chris Oyakhilome DSc. D.D.',
    themeVerse: {
      reference: 'Mark 11:23 KJV',
      text: 'For verily I say unto you, That whosoever shall say unto this mountain, Be thou removed, and be thou cast into the sea; and shall not doubt in his heart... he shall have whatsoever he saith.',
      translation: 'KJV'
    },
    paragraphs: [
      'Your mouth was given to you by God as a creative instrument of your destiny. Faith is not passive; faith speaks. The rhema of God in your mouth creates your world.',
      'Never speak fear, defeat, or lack. When challenges arise in your finances, health, or family, release the word of faith. Your words carry spiritual power to rearrange circumstances.'
    ],
    confession: 'Dear Father, thank You for the authority in Your Word. My tongue is as the pen of a ready writer, charting the course of my life in health, peace, prosperity, and endless victory, in Jesus’ Name. Amen!',
    isPrayer: true,
    furtherStudy: [
      {
        reference: 'Hebrews 11:3 KJV',
        text: 'Through faith we understand that the worlds were framed by the word of God, so that things which are seen were not made of things which do appear.'
      },
      {
        reference: 'Proverbs 18:21 KJV',
        text: 'Death and life are in the power of the tongue: and they that love it shall eat the fruit thereof.'
      }
    ],
    oneYearPlan: '2 Thessalonians 3:1-18 & Jeremiah 3-4',
    twoYearPlan: 'John 6:60-71 & 2 Kings 7'
  }
];

/**
 * The devotional as the congregation reads it on the strip, in order: the title with the opening
 * scripture, then the message reading by reading (a paragraph too long for the strip becomes 2a, 2b…),
 * the prayer / confession, and further study with the reading plans.
 */
export function getRhapsodySlides(article: RhapsodyArticle): RhapsodySlideItem[] {
  const slides: RhapsodySlideItem[] = [];
  const formattedDate = displayDateFor(article.date) || article.displayDate;

  // Slide 1: Today's date + bold message topic for the day
  slides.push({
    id: `${article.id}-title`,
    articleId: article.id,
    type: 'title',
    title: article.topic,
    subtitle: formattedDate,
    content: article.topic
  });

  // Slide 2: Opening scripture (bold reference + bold verse)
  if (article.themeVerse.text || article.themeVerse.reference) {
    slides.push({
      id: `${article.id}-anchor`,
      articleId: article.id,
      type: 'anchor',
      title: article.topic,
      subtitle: formattedDate,
      content: article.themeVerse.text,
      reference: article.themeVerse.reference
    });
  }

  article.paragraphs.forEach((paragraph, p) => {
    const readings = splitIntoReadings(paragraph);
    readings.forEach((reading, r) => {
      slides.push({
        id: `${article.id}-body-${p + 1}${readings.length > 1 ? `-${r + 1}` : ''}`,
        articleId: article.id,
        type: 'body',
        title: article.topic,
        // "2" or "2a", "2b" — the paragraph on the page, and the part of it
        subtitle: `${p + 1}${readings.length > 1 ? String.fromCharCode(97 + r) : ''}`,
        content: reading,
        pageNumber: p + 1,
        totalPages: article.paragraphs.length
      });
    });
  });

  if (article.confession) {
    const label = article.isPrayer ? 'PRAYER' : 'CONFESSION';
    const readings = splitIntoReadings(article.confession);
    readings.forEach((reading, r) => {
      slides.push({
        id: `${article.id}-confession${readings.length > 1 ? `-${r + 1}` : ''}`,
        articleId: article.id,
        type: 'confession',
        title: readings.length > 1 ? `${label} (${r + 1}/${readings.length})` : label,
        content: reading
      });
    });
  }

  const plans = [
    article.oneYearPlan ? `1-YEAR: ${article.oneYearPlan}` : '',
    article.twoYearPlan ? `2-YEAR: ${article.twoYearPlan}` : ''
  ].filter(Boolean);
  if (article.furtherStudy?.length) {
    slides.push({
      id: `${article.id}-further-study`,
      articleId: article.id,
      type: 'further_study',
      title: 'FURTHER STUDY',
      content: article.furtherStudy.map((fs) => fs.reference).join(' · ')
    });
  }
  if (plans.length) {
    slides.push({
      id: `${article.id}-reading-plan`,
      articleId: article.id,
      type: 'reading_plan',
      title: 'BIBLE READING PLAN',
      content: plans.join(' · ')
    });
  }

  return slides;
}
