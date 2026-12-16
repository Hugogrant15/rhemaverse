export interface PrayerPointItem {
  id: string;
  /** Optional header label above the prayer point (default "OPENING PRAYER") */
  label?: string;
  /** Main bold prayer point headline (e.g. "PRAYER FOR OUR MAN OF GOD, PASTOR CHRIS") */
  text: string;
  /** Optional supporting scripture reference or sub-point */
  reference?: string;
}

export const SAMPLE_PRAYER_POINTS: PrayerPointItem[] = [
  {
    id: 'pray-1',
    label: 'OPENING PRAYER',
    text: 'PRAYER FOR OUR MAN OF GOD, PASTOR CHRIS',
    reference: 'Ephesians 6:19-20 · Boldness, utterance, and the unhindered spread of the Gospel worldwide'
  },
  {
    id: 'pray-2',
    label: 'OPENING PRAYER',
    text: 'PRAYER FOR TODAY’S SERVICE & THE MINISTRY OF THE WORD',
    reference: 'Acts 19:20 · That the Word of God grows mightily and prevails in every heart'
  },
  {
    id: 'pray-3',
    label: 'OPENING PRAYER',
    text: 'PRAYER FOR ALL FIRST TIMERS & NEW CONVERTS',
    reference: 'Colossians 1:9-10 · Grounded in the Word, walking worthy of the Lord'
  },
  {
    id: 'pray-4',
    label: 'OPENING PRAYER',
    text: 'PRAYER FOR OUR NATION & LEADERS IN AUTHORITY',
    reference: '1 Timothy 2:1-4 · Peace, righteousness, and the free course of the Gospel'
  }
];
