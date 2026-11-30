/* ==========================================================================
   AUTO AUCTION — REGIONS, INITIAL LOTS & STORAGE CONSTANTS (DEMO)
   ========================================================================== */

const STORAGE_KEYS = {
  STATE: 'auto_auction_uz_state_v1'
};

const UZ_REGIONS = {
  '01': 'Toshkent shahri',
  '10': 'Toshkent viloyati',
  '20': 'Sirdaryo viloyati',
  '25': 'Jizzax viloyati',
  '30': 'Samarqand viloyati',
  '40': 'Farg‘ona viloyati',
  '50': 'Namangan viloyati',
  '60': 'Andijon viloyati',
  '70': 'Qashqadaryo viloyati',
  '75': 'Surxondaryo viloyati',
  '80': 'Buxoro viloyati',
  '85': 'Navoiy viloyati',
  '90': 'Xorazm viloyati',
  '95': 'Qoraqalpog‘iston Resp.'
};

// Avtomobil raqamlarida keng qo‘llaniladigan lotin harflari
const PLATE_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'K', 'L', 'M', 'N', 'O', 'P', 'R', 'S', 'T', 'U', 'V', 'X', 'Y', 'Z'];

const INITIAL_LOTS = [
  {
    id: 'lot-1',
    region: '01',
    l1: 'A',
    digits: '777',
    l23: 'AA',
    startPrice: 70000000,
    currentPrice: 85000000,
    stepPrice: 2000000,
    status: 'ACTIVE',
    remainingSeconds: 5400,
    bidsCount: 14,
    bids: [
      { bidder: 'Botir T. (Demo)', amount: 85000000, time: '14:12', simulated: true },
      { bidder: 'Dilshod K. (Demo)', amount: 82000000, time: '14:05', simulated: true },
      { bidder: 'Sardor M. (Demo)', amount: 78000000, time: '13:51', simulated: true }
    ]
  },
  {
    id: 'lot-2',
    region: '01',
    l1: 'B',
    digits: '001',
    l23: 'BB',
    startPrice: 95000000,
    currentPrice: 112000000,
    stepPrice: 3000000,
    status: 'ACTIVE',
    remainingSeconds: 7850,
    bidsCount: 19,
    bids: [
      { bidder: 'Javohir R. (Demo)', amount: 112000000, time: '14:18', simulated: true },
      { bidder: 'Kamola S. (Demo)', amount: 106000000, time: '14:01', simulated: true }
    ]
  },
  {
    id: 'lot-3',
    region: '01',
    l1: 'C',
    digits: '555',
    l23: 'CC',
    startPrice: 42000000,
    currentPrice: 49500000,
    stepPrice: 1500000,
    status: 'ACTIVE',
    remainingSeconds: 3620,
    bidsCount: 9,
    bids: [
      { bidder: 'Ulug‘bek A. (Demo)', amount: 49500000, time: '14:10', simulated: true }
    ]
  },
  {
    id: 'lot-4',
    region: '60',
    l1: 'A',
    digits: '888',
    l23: 'AA',
    startPrice: 52000000,
    currentPrice: 64000000,
    stepPrice: 2000000,
    status: 'ACTIVE',
    remainingSeconds: 6120,
    bidsCount: 11,
    bids: [
      { bidder: 'Rustamjon H. (Demo)', amount: 64000000, time: '14:15', simulated: true }
    ]
  },
  {
    id: 'lot-5',
    region: '10',
    l1: 'D',
    digits: '111',
    l23: 'DD',
    startPrice: 35000000,
    currentPrice: 41000000,
    stepPrice: 1000000,
    status: 'ACTIVE',
    remainingSeconds: 4480,
    bidsCount: 7,
    bids: [
      { bidder: 'Oybek N. (Demo)', amount: 41000000, time: '13:58', simulated: true }
    ]
  },
  {
    id: 'lot-6',
    region: '30',
    l1: 'M',
    digits: '777',
    l23: 'MM',
    startPrice: 48000000,
    currentPrice: 56000000,
    stepPrice: 1500000,
    status: 'ACTIVE',
    remainingSeconds: 9200,
    bidsCount: 12,
    bids: [
      { bidder: 'Azizbek Q. (Demo)', amount: 56000000, time: '14:08', simulated: true }
    ]
  },
  {
    id: 'lot-7',
    region: '40',
    l1: 'F',
    digits: '999',
    l23: 'FF',
    startPrice: 38000000,
    currentPrice: 43500000,
    stepPrice: 1500000,
    status: 'ENDED',
    remainingSeconds: 0,
    bidsCount: 15,
    bids: [
      { bidder: 'Farrux Y. (Demo)', amount: 43500000, time: 'Kecha', simulated: true }
    ]
  },
  {
    id: 'lot-8',
    region: '80',
    l1: 'B',
    digits: '700',
    l23: 'BA',
    startPrice: 14000000,
    currentPrice: 16500000,
    stepPrice: 500000,
    status: 'ACTIVE',
    remainingSeconds: 10800,
    bidsCount: 5,
    bids: [
      { bidder: 'Sanjar B. (Demo)', amount: 16500000, time: '13:40', simulated: true }
    ]
  },
  {
    id: 'lot-9',
    region: '50',
    l1: 'N',
    digits: '333',
    l23: 'NN',
    startPrice: 22000000,
    currentPrice: 26000000,
    stepPrice: 1000000,
    status: 'ENDED',
    remainingSeconds: 0,
    bidsCount: 8,
    bids: [
      { bidder: 'Murodjon E. (Demo)', amount: 26000000, time: '2 kun oldin', simulated: true }
    ]
  }
];

function createDefaultState() {
  return {
    lots: structuredClone(INITIAL_LOTS),
    selectedLotId: 'lot-1',
    currentUser: null,
    registeredUsers: [
      {
        id: 'usr-demo-1',
        fullName: 'Alisher Valiyev (Demo)',
        phone: '+998 90 123 45 67',
        passwordHash: 'demo1234',
        region: '01'
      }
    ],
    savedPlates: ['01 | A 777 AA'],
    favorites: ['lot-1', 'lot-4'],
    userBids: [],
    payments: [],
    contactMessages: [],
    stats: {
      participants: 1842,
      completedDeals: 624
    }
  };
}
