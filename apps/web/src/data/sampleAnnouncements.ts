export interface AnnouncementItem {
  id: string;
  category?: string;
  title?: string;
  subtitle?: string;
  dateTime?: string;
  venue?: string;
  details?: string[];
  ctaOrContact?: string;
  body?: string; // Single flowing broadcast sentence
  /** White-and-gold tab label on top of the Announcement Plate (default "CHURCH ANNOUNCEMENT") */
  badgeLabel?: string;
  /** 'plate' (default CC1 broadcast plate) or 'band' (full-width strap) */
  style?: 'plate' | 'band';
  givingDetails?: {
    bankName: string;
    accountNumber: string;
    accountName: string;
    currency?: string;
  }[];
  active: boolean;
  order: number;
}

export const SAMPLE_ANNOUNCEMENTS: AnnouncementItem[] = [
  {
    id: 'ann-0',
    category: 'FOUNDATION SCHOOL',
    title: 'THE 3RD QUARTER FOUNDATION SCHOOL GRADUATION CEREMONY',
    body: 'comes up on Sunday the 11th of October in all our Group churches.',
    dateTime: 'Sunday the 11th of October',
    venue: 'All our Group churches',
    details: [
      'Formal graduation and certificate awards for all Foundation School students',
      'Ministration and prayer of impartation with Pastor'
    ],
    ctaOrContact: 'All graduating students and group church pastors should take note',
    active: true,
    order: 0
  },
  {
    id: 'ann-1',
    category: 'SERVICE',
    title: 'MIDWEEK COMMUNION SERVICE',
    subtitle: 'Word, Fellowship & Sacred Communion',
    body: 'takes place this Wednesday at 6:00 PM in the Main Auditorium and live online across all channels.',
    dateTime: 'WEDNESDAY 26TH OCTOBER 2026, 6:00PM (GMT+1)',
    venue: 'Main Auditorium & Live Online Stream',
    details: [
      'Communion elements will be served in all sanctuaries',
      'Special prophetic prayers and ministry of the Word with Pastor',
      'Free bus shuttle available across all designated pickup routes'
    ],
    ctaOrContact: 'Come fasting from 6:00 AM · Invite your loved ones and colleagues',
    active: true,
    order: 1
  },
  {
    id: 'ann-2',
    category: 'SPECIAL EVENT',
    title: 'GLOBAL DAY OF PRAYER WITH PASTOR CHRIS',
    subtitle: '24 Hours of Continuous Global Intercession',
    dateTime: 'Friday 28th – Saturday 29th · Live 24-Hour Broadcast',
    venue: 'All LoveWorld Networks & Virtual Prayer Stations',
    details: [
      '24 Hours of unstoppable prayer and global impact',
      'Profound revelation of God\'s Word and answers to prayer',
      'Participate with your cell groups, family members, and church zone'
    ],
    ctaOrContact: 'Tune in on LoveWorldSAT, LoveWorld UK, or online via live stream',
    active: true,
    order: 2
  },
  {
    id: 'ann-3',
    category: 'SPECIAL EVENT',
    title: 'HEALING STREAMS LIVE SERVICES',
    subtitle: 'Divine Health, Miracles & Restoration',
    dateTime: 'Registration Ongoing · Daily 2:00 PM',
    venue: 'www.healingstreams.tv & Physical Healing Centers',
    details: [
      'Experience the miraculous power of God in an atmosphere of faith',
      'Confirm and set up your physical or virtual healing center today',
      'Sponsor healing centers and translate stream feeds to local dialects'
    ],
    ctaOrContact: 'Register the sick now at www.healingstreams.tv or see the Healing School desk',
    active: true,
    order: 3
  },
  {
    id: 'ann-4',
    category: 'PARTNERSHIP & GIVING',
    title: 'TITHES, OFFERINGS & KINGDOM SEEDS',
    subtitle: 'Honoring the Lord with the Firstfruits of All Increase',
    dateTime: 'Electronic Giving Channels (24/7)',
    venue: 'Direct Bank Transfer & Online Portals',
    details: [
      'Honor the Lord with your substance and the firstfruits of your increase',
      'Partnership Arms: Rhapsody of Realities, Healing School, LoveWorld TV, InnerCity Mission'
    ],
    givingDetails: [
      {
        bankName: 'Zenith Bank',
        accountNumber: '1012345678',
        accountName: 'Christ Embassy Church',
        currency: 'NGN'
      },
      {
        bankName: 'GTBank (Guaranty Trust)',
        accountNumber: '0123456789',
        accountName: 'Christ Embassy Church',
        currency: 'NGN'
      },
      {
        bankName: 'Stanbic IBTC (Domiciliary)',
        accountNumber: '0098765432',
        accountName: 'Christ Embassy Global Missions',
        currency: 'USD / Multi-Currency'
      }
    ],
    ctaOrContact: 'Kindly state your Name & Giving Purpose (e.g. Tithe / Partnership)',
    active: true,
    order: 4
  },
  {
    id: 'ann-5',
    category: 'FOUNDATION SCHOOL',
    title: 'FOUNDATION SCHOOL COMMENCEMENT',
    subtitle: 'Rooted & Grounded in the Truths of the New Creation',
    dateTime: 'Every Sunday Immediately After 2nd Service',
    venue: 'Training Hall B · Level 2 Ministry Center',
    details: [
      'Essential curriculum on the Christian Walk, Holy Spirit, and Soul Winning',
      'Mandatory foundation for all new converts, first-timers, and intending workers',
      'Graduation ceremony, formal convocation, and certificates upon completion'
    ],
    ctaOrContact: 'Register today at the Foundation School Desk in the church foyer',
    active: true,
    order: 5
  },
  {
    id: 'ann-6',
    category: 'CELL MINISTRY',
    title: 'WEEKLY CELL FELLOWSHIP MEETINGS',
    subtitle: 'Fellowship, Growth & Community in Your Neighborhood',
    dateTime: 'Saturdays · 5:00 PM Sharp',
    venue: 'Various Home Centers & Virtual Cells Across the City',
    details: [
      'In-depth review of the Sunday sermon message and Rhapsody of Realities',
      'Intimate caring, prayer support, and evangelism outreach in your locality',
      'Locate and join the cell group closest to your residence or workplace'
    ],
    ctaOrContact: 'Contact your PCF Leader or visit the Cell Ministry Information Desk',
    active: true,
    order: 6
  }
];