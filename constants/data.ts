export interface Offer {
  id: string;
  title: string;
  name: string;
  payout: string;
  badge: string;
  logo: string;
  steps: string[];
  link: string;
}

export interface Transaction {
  id: string;
  title: string;
  date: string;
  type: string;
  status: 'Paid' | 'Rejected' | 'Pending';
  logo: string;
}

export const MOCK_OFFERS: Offer[] = [
  {
    id: '1',
    badge: 'Offer 1',
    name: 'App20 Partner',
    title: 'NEW USERS ONLY(NOT REVIEW)',
    payout: '₹10',
    logo: 'trending-up',
    link: 'https://google.com',
    steps: [
      'Install the App',
      'Register with your phone number',
      'Come back to this App and upload the screenshot.',
      'Get paid in 24 hours'
    ]
  },
  {
    id: '2',
    badge: 'Offer 2',
    name: 'Fibe',
    title: 'Install and Rate',
    payout: '₹10',
    logo: 'star',
    link: 'https://fibe.in',
    steps: [
      'Install the Fibe App',
      'Post a comment on the Play Store as above',
      'Come back to this App and upload the screenshot.',
      'Get paid in 24 hours'
    ]
  }
];

export const MOCK_TRANSACTIONS: Transaction[] = [
  {
    id: 't1',
    title: 'Zupee New',
    date: '2026-05-07 at 19:14:16',
    type: 'One-time',
    status: 'Paid',
    logo: 'gamepad'
  },
  {
    id: 't2',
    title: 'Pepperfry',
    date: '2026-05-03 at 16:10:30',
    type: 'One-time',
    status: 'Paid',
    logo: 'weekend'
  },
  {
    id: 't3',
    title: 'Ring New',
    date: '2026-04-30 at 13:08:54',
    type: 'One-time',
    status: 'Paid',
    logo: 'ring-volume'
  },
  {
    id: 't4',
    title: 'Kissht New',
    date: '2026-04-24 at 21:14:46',
    type: 'One-time',
    status: 'Paid',
    logo: 'payment'
  }
];
