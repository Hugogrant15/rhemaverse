
export interface SongSlide {
  id: string;
  section: string; // 'VERSE 1' | 'PRE CHORUS' | 'CHORUS' | 'VERSE 2'
  lines: string[];
}

export interface SongItem {
  id: string;
  title: string;
  artist: string;
  slides: SongSlide[];
  /** The lyrics exactly as typed or pasted, headings included (the slides are made from this) */
  lyrics?: string;
}

export const SAMPLE_SONGS: SongItem[] = [
  {
    id: 'god-of-our-salvation',
    title: 'God of Our Salvation (In Your Amazing Grace)',
    artist: 'LoveWorld Singers / Pastor Chris Live',
    slides: [
      // VERSE 1
      {
        id: 'v1-1',
        section: 'VERSE 1',
        lines: [
          'God of our salvation',
          'Perfection of divinity',
          "You've beautified our lives"
        ]
      },
      {
        id: 'v1-2',
        section: 'VERSE 1',
        lines: [
          'You called us out of darkness',
          'Into Your great light',
          'And made us kings and priests'
        ]
      },
      // PRE CHORUS
      {
        id: 'pc1-1',
        section: 'PRE CHORUS',
        lines: [
          'Lord, we see Your faithfulness',
          'In every way, Your grace has given us',
          'right standing with You'
        ]
      },
      {
        id: 'pc1-2',
        section: 'PRE CHORUS',
        lines: [
          'And You made us just like You',
          'Far above all authority',
          'Now and ever more'
        ]
      },
      // CHORUS
      {
        id: 'c1-1',
        section: 'CHORUS',
        lines: [
          'What a privilege',
          'To be seated with You',
          'Oh, Most High God'
        ]
      },
      {
        id: 'c1-2',
        section: 'CHORUS',
        lines: [
          'Far above principalities and powers',
          'We are enthroned with You, oh God'
        ]
      },
      {
        id: 'c1-3',
        section: 'CHORUS',
        lines: [
          'In Your amazing grace',
          'You reign through us',
          'You are righteous, oh Lord'
        ]
      },
      // VERSE 2
      {
        id: 'v2-1',
        section: 'VERSE 2',
        lines: [
          "You're the perfect light of truth",
          'For all humanity',
          'You are the light of our lives'
        ]
      },
      {
        id: 'v2-2',
        section: 'VERSE 2',
        lines: [
          'You made us for Your pleasure',
          "Life so divine, You've given us",
          'Oh faithful God'
        ]
      },
      // PRE CHORUS REPRISE
      {
        id: 'pc2-1',
        section: 'PRE CHORUS',
        lines: [
          'Lord, we see Your faithfulness',
          'In every way, Your grace has given us',
          'right standing with You'
        ]
      },
      {
        id: 'pc2-2',
        section: 'PRE CHORUS',
        lines: [
          'And You made us just like You',
          'Far above all authority',
          'Now and ever more'
        ]
      },
      // CHORUS REPRISE
      {
        id: 'c2-1',
        section: 'CHORUS',
        lines: [
          'What a privilege',
          'To be seated with You',
          'Oh, Most High God'
        ]
      },
      {
        id: 'c2-2',
        section: 'CHORUS',
        lines: [
          'Far above principalities and powers',
          'We are enthroned with You, oh God'
        ]
      },
      {
        id: 'c2-3',
        section: 'CHORUS',
        lines: [
          'In Your amazing grace',
          'You reign through us',
          'You are righteous, oh Lord'
        ]
      }
    ]
  },
  {
    id: 'way-maker',
    title: 'Way Maker',
    artist: 'Sinach / LoveWorld Music Ministry',
    slides: [
      {
        id: 'wm1',
        section: 'VERSE 1',
        lines: [
          'You are here, moving in our midst',
          'I worship You, I worship You',
          'You are here, working in this place'
        ]
      },
      {
        id: 'wm2',
        section: 'CHORUS',
        lines: [
          'Way maker, miracle worker',
          'Promise keeper, light in the darkness',
          'My God, that is who You are'
        ]
      },
      {
        id: 'wm3',
        section: 'BRIDGE',
        lines: [
          "Even when I don't see it, You're working",
          "Even when I don't feel it, You're working",
          'You never stop, You never stop working'
        ]
      }
    ]
  },
  {
    id: 'you-are-holy',
    title: 'Holy Are You Lord',
    artist: 'LoveWorld Singers',
    slides: [
      {
        id: 'h1',
        section: 'CHORUS',
        lines: [
          'Holy, holy are You Lord',
          'Creation bows before Your throne',
          'King of kings, Lord of lords'
        ]
      }
    ]
  }
];
