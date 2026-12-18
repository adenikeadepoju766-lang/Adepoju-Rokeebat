export type UserRole = 'traveler' | 'indigene';
export type DisplayTheme = 'daylight' | 'high-contrast' | 'dark';
export type TownId = 'ilorin' | 'offa' | 'ibadan' | 'ogbomoso';
export type FareCondition = 'normal' | 'rush' | 'nightRain';
export type TransportMode = 'keke' | 'okada' | 'bus';

export interface OnboardingSlideData {
  id: string;
  stepLabel: string;
  title: string;
  subtitle: string;
  highlightNote: string;
  image: string;
  imageAlt: string;
  imageSizeKb: number;
  locationCaption: string;
  calloutBadge: string;
}

export interface LandmarkGuide {
  id: string;
  townId: TownId;
  townName: string;
  stateName: 'Kwara' | 'Oyo';
  neighborhood: string;
  name: string;
  junctionCue: string;
  dropOffCallout: string;
  image: string;
  imageAlt: string;
  imageSizeKb: number;
  verifiedBy: string;
  verifiedCount: number;
  updatedAgo: string;
  contributedByUserId?: string;
}

export interface FareRoute {
  id: string;
  townId: TownId;
  from: string;
  to: string;
  durationMins: number;
  modes: Record<
    TransportMode,
    {
      normal: number;
      rush: number;
      nightRain: number;
    }
  >;
  localTip: string;
  verifications: number;
  lastUpdatedBy?: string;
}

export interface FareRange {
  min: number;
  max: number;
}

export interface RouteLandmarkStep {
  id: string;
  stepNumber: number;
  label: string;
  landmarkName: string;
  whatToLookFor: string;
  actionCue: string;
  minsFromStart: number;
  image: string;
  imageAlt: string;
  imageSizeKb: number;
}

export interface LocalPulseTip {
  id: string;
  category: 'Safety' | 'Morning Traffic' | 'Boarding Tip' | 'Rain & Night';
  text: string;
  author: string;
  neighborhood: string;
}

export interface NavigationRoute {
  id: string;
  townId: TownId;
  townName: string;
  stateName: 'Kwara' | 'Oyo';
  routeCategory: string;
  routeTitle: string;
  origin: string;
  destinationLandmark: string;
  dropOffCue: string;
  driverCallout: string;
  durationMins: number;
  thumbnailImage: string;
  thumbnailAlt: string;
  thumbnailSizeKb: number;
  lastVerified: string;
  accurateCount: number;
  priceChangedCount: number;
  fareRanges: Record<TransportMode, Record<FareCondition, FareRange>>;
  unavailableModes?: TransportMode[];
  steps: RouteLandmarkStep[];
  localPulseTips: LocalPulseTip[];
  contributedByUserId?: string;
  contributedByName?: string;
}

export interface OfflinePack {
  id: string;
  townId: TownId;
  title: string;
  stateName: 'Kwara' | 'Oyo';
  landmarksCount: number;
  routesCount: number;
  sizeMb: string;
  sizeKb: number;
  languages: string;
}

export interface PriceFlagItem {
  id: string;
  routeId: string;
  routeTitle: string;
  townId: TownId;
  townName: string;
  vehicle: TransportMode;
  condition: FareCondition;
  note: string;
  reportedAt: string;
  reporterLabel: string;
  resolved: boolean;
}

export const INITIAL_PRICE_FLAGS: PriceFlagItem[] = [
  {
    id: 'flag-tanke-1',
    routeId: 'rt-ilorin-tanke-campus',
    routeTitle: 'Tanke Junction → Unilorin Main Gate',
    townId: 'ilorin',
    townName: 'Ilorin',
    vehicle: 'keke',
    condition: 'rush',
    note: 'Morning drivers at Tipper Garage asked ₦350–₦400 during 8 AM lecture rush.',
    reportedAt: '24m ago',
    reporterLabel: 'Traveler report',
    resolved: false,
  },
  {
    id: 'flag-bodija-2',
    routeId: 'rt-ibadan-gate-market',
    routeTitle: 'UI Main Gate → Bodija Market Entrance',
    townId: 'ibadan',
    townName: 'Ibadan',
    vehicle: 'okada',
    condition: 'nightRain',
    note: 'After evening rain, okada riders quoted ₦450–₦500 to Bodija corner.',
    reportedAt: '1h ago',
    reporterLabel: 'Traveler report',
    resolved: false,
  },
  {
    id: 'flag-challenge-3',
    routeId: 'rt-ibadan-challenge-ui',
    routeTitle: 'Challenge Roundabout → UI Main Gate',
    townId: 'ibadan',
    townName: 'Ibadan',
    vehicle: 'bus',
    condition: 'normal',
    note: 'Direct Micra fare felt closer to ₦350–₦400 today due to fuel queue.',
    reportedAt: '3h ago',
    reporterLabel: 'Commuter flag',
    resolved: false,
  },
  {
    id: 'flag-offa-4',
    routeId: 'rt-offa-garage-owode',
    routeTitle: 'Offa Motor Garage → Owode Market',
    townId: 'offa',
    townName: 'Offa',
    vehicle: 'keke',
    condition: 'normal',
    note: 'Market-day keke loaders charged ₦200 flat from the outer garage.',
    reportedAt: '4h ago',
    reporterLabel: 'Traveler report',
    resolved: false,
  },
  {
    id: 'flag-iworoad-5',
    routeId: 'rt-ibadan-ui-iworoad',
    routeTitle: 'UI First Gate → Iwo Road Bus Terminal',
    townId: 'ibadan',
    townName: 'Ibadan',
    vehicle: 'bus',
    condition: 'rush',
    note: 'Evening rush Micra from UI Gate to Iwo Road terminal reached ₦400–₦500.',
    reportedAt: '5h ago',
    reporterLabel: 'Commuter flag',
    resolved: false,
  },
];

export const ONBOARDING_SLIDES: OnboardingSlideData[] = [
  {
    id: 'see-before-you-go',
    stepLabel: '01 of 03',
    title: 'See Before You Go',
    subtitle:
      'Preview real photographs of gates, markets, and drop-off junctions uploaded by locals—so you recognize your stop before the driver passes it.',
    highlightNote: 'Real Kwara & Oyo landmark previews cached locally for low-data 2G/3G travel.',
    image: '/src/assets/images/places/unilorin_gate.jpg',
    imageAlt: 'University of Ilorin main entrance gate arch in Ilorin, Kwara State',
    imageSizeKb: 42,
    locationCaption: 'Unilorin Main Gate · Ilorin, Kwara',
    calloutBadge: 'Tell driver: "Unilorin Gate, O wa o!"',
  },
  {
    id: 'know-the-true-fare',
    stepLabel: '02 of 03',
    title: 'Know the True Fare',
    subtitle:
      'Check verified street prices for Okada, Keke, and Micra buses across Normal hours, Rush Hour, and Night or Rain—so you never get overcharged.',
    highlightNote: 'Community-checked ranges updated weekly by everyday Kwara and Oyo commuters.',
    image: '/src/assets/images/places/challenge_ibadan.jpg',
    imageAlt: 'Challenge Roundabout commercial transport corridor in Ibadan, Oyo State',
    imageSizeKb: 39,
    locationCaption: 'Challenge Roundabout · Ibadan, Oyo',
    calloutBadge: 'Fair Keke: ₦250 Normal · ₦350 Rush · ₦450 Night',
  },
  {
    id: 'ask-by-voice-offline',
    stepLabel: '03 of 03',
    title: 'Ask by Voice, Even Offline',
    subtitle:
      'Speak naturally in English, Yoruba, or Pidgin for quick route help. Download compact town packs once and navigate with zero mobile data.',
    highlightNote: 'Town packs fit in under 2 MB with real landmark photos, fare tables, and drop-off cues.',
    image: '/src/assets/images/places/cocoa_house_dugbe.jpg',
    imageAlt: 'Cocoa House landmark tower in Dugbe commercial district, Ibadan',
    imageSizeKb: 44,
    locationCaption: 'English · Yoruba · Pidgin · Offline Pack Ready',
    calloutBadge: '"Elo ni Micra lati UI Gate lo si Bodija?"',
  },
];

export const TOWNS: {id: TownId; name: string; state: 'Kwara' | 'Oyo'}[] = [
  {id: 'ilorin', name: 'Ilorin', state: 'Kwara'},
  {id: 'offa', name: 'Offa', state: 'Kwara'},
  {id: 'ibadan', name: 'Ibadan', state: 'Oyo'},
  {id: 'ogbomoso', name: 'Ogbomoso', state: 'Oyo'},
];

export const TOWN_NEIGHBORHOODS: Record<TownId, string[]> = {
  ilorin: ['Tanke', 'Post Office', 'Oja Oba', 'Challenge', 'Fate / GRA', 'Taiwo Road', 'Maraba'],
  offa: ['Owode Market', 'Polytechnic Road', 'Olofa Way', 'Popo', 'Taiwo Road'],
  ibadan: ['UI / Agbowo', 'Bodija', 'Challenge', 'Ring Road', 'Mokola', 'Dugbe', 'Iwo Road', 'Mapo / Bere', 'Eleyele'],
  ogbomoso: ['LAUTECH Under-G', 'Takie Square', 'Oja Igbo', 'Sabo', 'Arowomole'],
};

export function mapCityToTownId(city: string): TownId {
  const lower = city.toLowerCase();
  if (lower.includes('offa')) return 'offa';
  if (lower.includes('ibadan')) return 'ibadan';
  if (lower.includes('ogbomoso')) return 'ogbomoso';
  return 'ilorin';
}

export function formatFareRange(range: FareRange): string {
  if (range.min === 0 && range.max === 0) return '';
  if (range.min === range.max) return `₦${range.min}`;
  return `₦${range.min}–₦${range.max}`;
}

export function isModeUnavailable(route: NavigationRoute, mode: TransportMode): boolean {
  if (route.unavailableModes?.includes(mode)) return true;
  const r = route.fareRanges[mode];
  return r.normal.min === 0 && r.normal.max === 0 && r.rush.min === 0 && r.nightRain.min === 0;
}

/** 18 Real Kwara & Oyo Traveler Routes with Real Landmark Photographs */
export const INITIAL_ROUTES: NavigationRoute[] = [
  // ================= ILORIN, KWARA STATE (5 ROUTES) =================
  {
    id: 'rt-ilorin-tanke-campus',
    townId: 'ilorin',
    townName: 'Ilorin',
    stateName: 'Kwara',
    routeCategory: 'Junction → Campus',
    routeTitle: 'Tanke Junction → Unilorin Main Gate',
    origin: 'Tanke Junction / Tipper Garage',
    destinationLandmark: 'University of Ilorin Main Gate',
    dropOffCue:
      'Alight right before the wide blue-and-white Unilorin entrance arch where campus shuttle buses queue.',
    driverCallout: 'Unilorin Main Gate — O wa o!',
    durationMins: 14,
    thumbnailImage: '/src/assets/images/places/unilorin_gate.jpg',
    thumbnailAlt: 'New University of Ilorin main entrance gate arch in Ilorin, Kwara State',
    thumbnailSizeKb: 42,
    lastVerified: '2h ago',
    accurateCount: 84,
    priceChangedCount: 2,
    unavailableModes: ['keke'],
    fareRanges: {
      keke: {
        normal: {min: 0, max: 0},
        rush: {min: 0, max: 0},
        nightRain: {min: 0, max: 0},
      },
      okada: {
        normal: {min: 500, max: 600},
        rush: {min: 800, max: 900},
        nightRain: {min: 1000, max: 1200},
      },
      bus: {
        normal: {min: 150, max: 200},
        rush: {min: 200, max: 250},
        nightRain: {min: 300, max: 350},
      },
    },
    steps: [
      {
        id: 'il-1-s1',
        stepNumber: 1,
        label: 'Boarding Bay',
        landmarkName: 'Tanke Tipper Garage Keke Stand',
        whatToLookFor: 'Green-and-yellow keke lining up beside the Tanke road shops heading up University Road.',
        actionCue: 'Ask "Unilorin Gate, ₦200?" before hopping in.',
        minsFromStart: 0,
        image: '/src/assets/images/places/ilorin_post_office.jpg',
        imageAlt: 'Ilorin urban roadside corridor approaching Tanke',
        imageSizeKb: 38,
      },
      {
        id: 'il-1-s2',
        stepNumber: 2,
        label: 'Exact Drop-Off',
        landmarkName: 'University of Ilorin Main Entrance Gate',
        whatToLookFor: 'The iconic wide Unilorin entrance gate complex with security lanes and shuttle bays.',
        actionCue: 'Say "Main Gate, O wa o!" and walk straight to the campus bus park.',
        minsFromStart: 14,
        image: '/src/assets/images/places/unilorin_gate.jpg',
        imageAlt: 'University of Ilorin entrance gate arch',
        imageSizeKb: 42,
      },
    ],
    localPulseTips: [
      {
        id: 'tip-il-1',
        category: 'Morning Traffic',
        text: 'Between 7:30 AM and 9:15 AM, Tanke Oke-Odo slows down. Shared campus buses are ₦50–₦100 cheaper than keke.',
        author: 'Sadiq A.',
        neighborhood: 'Tanke, Ilorin',
      },
    ],
  },
  {
    id: 'rt-ilorin-postoffice-mosque',
    townId: 'ilorin',
    townName: 'Ilorin',
    stateName: 'Kwara',
    routeCategory: 'Park → Market',
    routeTitle: 'General Post Office → Ilorin Central Mosque (Oja Oba)',
    origin: 'General Post Office, Murtala Way',
    destinationLandmark: 'Ilorin Central Mosque & Oja Oba Square',
    dropOffCue:
      'Stop right as the gleaming golden domes and tall minarets of the Central Mosque appear on your left before Oja Oba market.',
    driverCallout: 'Central Mosque / Oja Oba — O wa o!',
    durationMins: 16,
    thumbnailImage: '/src/assets/images/places/ilorin_central_mosque.jpg',
    thumbnailAlt: 'Ilorin Central Mosque golden domes and minarets at Oja Oba, Kwara State',
    thumbnailSizeKb: 37,
    lastVerified: '3h ago',
    accurateCount: 72,
    priceChangedCount: 1,
    fareRanges: {
      keke: {
        normal: {min: 200, max: 250},
        rush: {min: 250, max: 350},
        nightRain: {min: 350, max: 450},
      },
      okada: {
        normal: {min: 250, max: 300},
        rush: {min: 300, max: 400},
        nightRain: {min: 400, max: 500},
      },
      bus: {
        normal: {min: 150, max: 200},
        rush: {min: 200, max: 250},
        nightRain: {min: 250, max: 350},
      },
    },
    steps: [
      {
        id: 'il-2-s1',
        stepNumber: 1,
        label: 'Boarding Bay',
        landmarkName: 'General Post Office Murtala Way',
        whatToLookFor: 'The white-and-blue General Post Office building where Oja Oba keke and cabs pick up passengers.',
        actionCue: 'Board only from the main Post Office roadside lane heading toward Emir Road.',
        minsFromStart: 0,
        image: '/src/assets/images/places/ilorin_post_office.jpg',
        imageAlt: 'General Post Office building in Ilorin, Kwara State',
        imageSizeKb: 40,
      },
      {
        id: 'il-2-s2',
        stepNumber: 2,
        label: 'Exact Drop-Off',
        landmarkName: 'Ilorin Central Mosque Gate',
        whatToLookFor: 'Wide marble plaza and unmistakable golden domes right opposite the Oja Oba roundabout.',
        actionCue: 'Tell the rider "Oja Oba Mosque, drop me at the frontage."',
        minsFromStart: 16,
        image: '/src/assets/images/places/ilorin_central_mosque.jpg',
        imageAlt: 'Ilorin Central Mosque exterior',
        imageSizeKb: 37,
      },
    ],
    localPulseTips: [
      {
        id: 'tip-il-2',
        category: 'Boarding Tip',
        text: 'On Fridays between 12:30 PM and 2:30 PM, drivers drop one junction before the mosque due to Jumu’ah crowd.',
        author: 'Halimat Y.',
        neighborhood: 'Oja Oba, Ilorin',
      },
    ],
  },
  {
    id: 'rt-ilorin-challenge-postoffice',
    townId: 'ilorin',
    townName: 'Ilorin',
    stateName: 'Kwara',
    routeCategory: 'Junction → Commercial Hub',
    routeTitle: 'Challenge Bookshop → General Post Office Ilorin',
    origin: 'Challenge Junction, Ilorin',
    destinationLandmark: 'General Post Office (Murtala Mohammed Way)',
    dropOffCue:
      'Drop immediately past the Post Office overhead bridge right in front of the NIPOST main frontage.',
    driverCallout: 'Post Office frontage — O wa o!',
    durationMins: 10,
    thumbnailImage: '/src/assets/images/places/ilorin_post_office.jpg',
    thumbnailAlt: 'General Post Office Ilorin along Murtala Mohammed Way',
    thumbnailSizeKb: 40,
    lastVerified: 'Today',
    accurateCount: 64,
    priceChangedCount: 1,
    fareRanges: {
      keke: {
        normal: {min: 150, max: 200},
        rush: {min: 200, max: 250},
        nightRain: {min: 250, max: 350},
      },
      okada: {
        normal: {min: 200, max: 250},
        rush: {min: 250, max: 300},
        nightRain: {min: 300, max: 400},
      },
      bus: {
        normal: {min: 100, max: 150},
        rush: {min: 150, max: 200},
        nightRain: {min: 200, max: 250},
      },
    },
    steps: [
      {
        id: 'il-3-s1',
        stepNumber: 1,
        label: 'Exact Drop-Off',
        landmarkName: 'General Post Office Ilorin',
        whatToLookFor: 'Distinctive NIPOST complex at No. 1 Murtala Mohammed Way beside the banking strip.',
        actionCue: 'Say "Post Office, I dey drop!" right after descending the flyover.',
        minsFromStart: 10,
        image: '/src/assets/images/places/ilorin_post_office.jpg',
        imageAlt: 'General Post Office Ilorin facade',
        imageSizeKb: 40,
      },
    ],
    localPulseTips: [
      {
        id: 'tip-il-3',
        category: 'Safety',
        text: 'Post Office is the cleanest interchange to catch direct keke to Tanke, Fate Road, or Taiwo Road.',
        author: 'Tunde K.',
        neighborhood: 'Post Office, Ilorin',
      },
    ],
  },
  {
    id: 'rt-ilorin-gate-auditorium',
    townId: 'ilorin',
    townName: 'Ilorin',
    stateName: 'Kwara',
    routeCategory: 'Campus Shuttle',
    routeTitle: 'Unilorin Main Gate → Main Auditorium & Senate Park',
    origin: 'Unilorin Main Gate Park',
    destinationLandmark: 'University of Ilorin Main Auditorium',
    dropOffCue:
      'Stop at the main campus park roundabout facing the grand curved facade of the Main Auditorium.',
    driverCallout: 'School Park / Main Auditorium!',
    durationMins: 12,
    thumbnailImage: '/src/assets/images/places/unilorin_auditorium.jpg',
    thumbnailAlt: 'University of Ilorin Main Auditorium front view',
    thumbnailSizeKb: 39,
    lastVerified: '4h ago',
    accurateCount: 91,
    priceChangedCount: 0,
    fareRanges: {
      keke: {
        normal: {min: 150, max: 200},
        rush: {min: 200, max: 250},
        nightRain: {min: 250, max: 300},
      },
      okada: {
        normal: {min: 200, max: 250},
        rush: {min: 250, max: 300},
        nightRain: {min: 300, max: 400},
      },
      bus: {
        normal: {min: 100, max: 150},
        rush: {min: 150, max: 200},
        nightRain: {min: 200, max: 250},
      },
    },
    steps: [
      {
        id: 'il-4-s1',
        stepNumber: 1,
        label: 'Boarding Bay',
        landmarkName: 'Unilorin Main Gate Shuttle Queue',
        whatToLookFor: 'Official blue-and-white campus Korope/coaster buses parked just inside the entrance gate.',
        actionCue: 'Join the regulated student queue—fixed campus bus tariff applies.',
        minsFromStart: 0,
        image: '/src/assets/images/places/unilorin_gate.jpg',
        imageAlt: 'Unilorin entrance gate',
        imageSizeKb: 42,
      },
      {
        id: 'il-4-s2',
        stepNumber: 2,
        label: 'Exact Drop-Off',
        landmarkName: 'Unilorin Main Auditorium Frontage',
        whatToLookFor: 'Large cream-and-grey ceremonial hall right beside the main campus walkways.',
        actionCue: 'Alight at the Main Park terminal; Auditorium is a 2-minute straight walk.',
        minsFromStart: 12,
        image: '/src/assets/images/places/unilorin_auditorium.jpg',
        imageAlt: 'University of Ilorin Main Auditorium',
        imageSizeKb: 39,
      },
    ],
    localPulseTips: [
      {
        id: 'tip-il-4',
        category: 'Boarding Tip',
        text: 'Keep ₦100 and ₦200 notes handy; campus shuttle conductors rarely have change for ₦1,000 notes in the morning.',
        author: 'Zainab O.',
        neighborhood: 'Tanke, Ilorin',
      },
    ],
  },
  {
    id: 'rt-ilorin-tanke-stadium',
    townId: 'ilorin',
    townName: 'Ilorin',
    stateName: 'Kwara',
    routeCategory: 'Campus → Sports Complex',
    routeTitle: 'Unilorin Campus Mosque → Unilorin Main Stadium',
    origin: 'Unilorin Central Mosque, PS',
    destinationLandmark: 'Unilorin Main Stadium Wing',
    dropOffCue:
      'Alight right past the Campus Central Mosque terrace facing the high stadium floodlights and terraced stands.',
    driverCallout: 'Stadium junction — O wa o!',
    durationMins: 8,
    thumbnailImage: '/src/assets/images/places/unilorin_stadium.jpg',
    thumbnailAlt: 'University of Ilorin main stadium wing and stands',
    thumbnailSizeKb: 38,
    lastVerified: '1d ago',
    accurateCount: 43,
    priceChangedCount: 0,
    fareRanges: {
      keke: {
        normal: {min: 100, max: 150},
        rush: {min: 150, max: 200},
        nightRain: {min: 200, max: 250},
      },
      okada: {
        normal: {min: 150, max: 200},
        rush: {min: 200, max: 250},
        nightRain: {min: 250, max: 300},
      },
      bus: {
        normal: {min: 100, max: 150},
        rush: {min: 150, max: 200},
        nightRain: {min: 200, max: 250},
      },
    },
    steps: [
      {
        id: 'il-5-s1',
        stepNumber: 1,
        label: 'Mid-Route Landmark',
        landmarkName: 'Unilorin Campus Central Mosque',
        whatToLookFor: 'Distinctive modern campus mosque dome along the paved avenue.',
        actionCue: 'Prepare to drop 2 minutes after passing the mosque car park.',
        minsFromStart: 4,
        image: '/src/assets/images/places/unilorin_mosque.jpg',
        imageAlt: 'University of Ilorin Central Mosque front view',
        imageSizeKb: 36,
      },
      {
        id: 'il-5-s2',
        stepNumber: 2,
        label: 'Exact Drop-Off',
        landmarkName: 'Unilorin Main Stadium Gate',
        whatToLookFor: 'Elevated concrete stadium wing and sports complex perimeter fence.',
        actionCue: 'Tell the driver "Stadium gate, drop me here."',
        minsFromStart: 8,
        image: '/src/assets/images/places/unilorin_stadium.jpg',
        imageAlt: 'Unilorin stadium exterior stands',
        imageSizeKb: 38,
      },
    ],
    localPulseTips: [
      {
        id: 'tip-il-5',
        category: 'Rain & Night',
        text: 'Evening sports matches end around 6:30 PM; catch a campus cab back to Tanke before 7:15 PM.',
        author: 'Ibrahim S.',
        neighborhood: 'Tanke, Ilorin',
      },
    ],
  },

  // ================= IBADAN, OYO STATE (7 ROUTES) =================
  {
    id: 'rt-ibadan-gate-market',
    townId: 'ibadan',
    townName: 'Ibadan',
    stateName: 'Oyo',
    routeCategory: 'Gate → Market',
    routeTitle: 'UI Main Gate → Bodija Market Entrance',
    origin: 'University of Ibadan Main Gate',
    destinationLandmark: 'Bodija Market Main Entrance (Agbowo Axis)',
    dropOffCue:
      'Stop right after the Bodija railway crossing where market stalls and yellow Micra cabs branch right toward the produce sheds.',
    driverCallout: 'Bodija Market Junction — O wa o!',
    durationMins: 11,
    thumbnailImage: '/src/assets/images/places/bodija_agbowo.jpg',
    thumbnailAlt: 'Agbowo and Bodija Market district view in Ibadan, Oyo State',
    thumbnailSizeKb: 41,
    lastVerified: '45m ago',
    accurateCount: 118,
    priceChangedCount: 3,
    fareRanges: {
      keke: {
        normal: {min: 150, max: 200},
        rush: {min: 200, max: 250},
        nightRain: {min: 250, max: 350},
      },
      okada: {
        normal: {min: 200, max: 250},
        rush: {min: 250, max: 350},
        nightRain: {min: 350, max: 450},
      },
      bus: {
        normal: {min: 150, max: 200},
        rush: {min: 200, max: 250},
        nightRain: {min: 250, max: 300},
      },
    },
    steps: [
      {
        id: 'ib-1-s1',
        stepNumber: 1,
        label: 'Boarding Bay',
        landmarkName: 'UI Main Gate Agbowo Layby',
        whatToLookFor: 'Green-and-white University of Ibadan stone gate facing Agbowo shopping complex.',
        actionCue: 'Enter a shared Micra shouting "Bodija / Secretariat" — ₦150–₦200.',
        minsFromStart: 0,
        image: '/src/assets/images/places/ui_main_gate.jpg',
        imageAlt: 'University of Ibadan Main Gate in Agbowo',
        imageSizeKb: 37,
      },
      {
        id: 'ib-1-s2',
        stepNumber: 2,
        label: 'Exact Drop-Off',
        landmarkName: 'Bodija Market Entrance',
        whatToLookFor: 'Busy open-air produce stalls and timber market signboards on the right.',
        actionCue: 'Say "Bodija Market, O wa o!" before the pedestrian footbridge.',
        minsFromStart: 11,
        image: '/src/assets/images/places/bodija_agbowo.jpg',
        imageAlt: 'Bodija Market and Agbowo area in Ibadan',
        imageSizeKb: 41,
      },
    ],
    localPulseTips: [
      {
        id: 'tip-ib-1',
        category: 'Safety',
        text: 'Keep phones zipped at the Bodija market junction drop-off—it gets lively around 11 AM to 3 PM.',
        author: 'Toluwanimi O.',
        neighborhood: 'Bodija, Ibadan',
      },
    ],
  },
  {
    id: 'rt-ibadan-challenge-ui',
    townId: 'ibadan',
    townName: 'Ibadan',
    stateName: 'Oyo',
    routeCategory: 'Park → Campus',
    routeTitle: 'Challenge Roundabout → UI Main Gate',
    origin: 'Challenge Roundabout, Ibadan',
    destinationLandmark: 'University of Ibadan Main Gate (Agbowo)',
    dropOffCue:
      'Alight right at the UI Main Gate pedestrian zebra crossing opposite the Agbowo shopping arcades.',
    driverCallout: 'UI First Gate — O wa o!',
    durationMins: 32,
    thumbnailImage: '/src/assets/images/places/ui_main_gate.jpg',
    thumbnailAlt: 'University of Ibadan Main Gate in Agbowo, Ibadan',
    thumbnailSizeKb: 37,
    lastVerified: '1h ago',
    accurateCount: 142,
    priceChangedCount: 4,
    unavailableModes: ['keke'],
    fareRanges: {
      keke: {
        normal: {min: 0, max: 0},
        rush: {min: 0, max: 0},
        nightRain: {min: 0, max: 0},
      },
      okada: {
        normal: {min: 500, max: 600},
        rush: {min: 800, max: 900},
        nightRain: {min: 1000, max: 1200},
      },
      bus: {
        normal: {min: 300, max: 350},
        rush: {min: 350, max: 450},
        nightRain: {min: 450, max: 550},
      },
    },
    steps: [
      {
        id: 'ib-2-s1',
        stepNumber: 1,
        label: 'Boarding Bay',
        landmarkName: 'Challenge Roundabout Micra Strip',
        whatToLookFor: 'Yellow-and-maroon Oyo Micra taxis loading toward Mokola and UI.',
        actionCue: 'Confirm "Direct UI Gate?" — if splitting at Mokola, fare is ₦200 + ₦150.',
        minsFromStart: 0,
        image: '/src/assets/images/places/challenge_ibadan.jpg',
        imageAlt: 'Challenge Roundabout Ibadan',
        imageSizeKb: 39,
      },
      {
        id: 'ib-2-s2',
        stepNumber: 2,
        label: 'Exact Drop-Off',
        landmarkName: 'UI Main Gate Boulevard',
        whatToLookFor: 'Iconic University of Ibadan entrance gate pillars right on Oyo Road.',
        actionCue: 'Call out "UI First Gate, O wa o!" before passing the overhead walkway.',
        minsFromStart: 32,
        image: '/src/assets/images/places/ui_gate_alt.jpg',
        imageAlt: 'Main Gate University of Ibadan',
        imageSizeKb: 41,
      },
    ],
    localPulseTips: [
      {
        id: 'tip-ib-2',
        category: 'Morning Traffic',
        text: 'Between 4:30 PM and 6:30 PM, Mokola flyover builds up; taking a 2-leg Micra via Mokola saves 10 minutes.',
        author: 'Kunle B.',
        neighborhood: 'Challenge, Ibadan',
      },
    ],
  },
  {
    id: 'rt-ibadan-mokola-dugbe',
    townId: 'ibadan',
    townName: 'Ibadan',
    stateName: 'Oyo',
    routeCategory: 'Junction → CBD',
    routeTitle: 'Mokola Roundabout → Cocoa House (Dugbe)',
    origin: 'Mokola Flyover / Top Success Axis',
    destinationLandmark: 'Cocoa House Tower, Dugbe',
    dropOffCue:
      'Drop immediately where the 26-storey Cocoa House skyscraper rises directly ahead beside the Dugbe commercial banks.',
    driverCallout: 'Dugbe Cocoa House — O wa o!',
    durationMins: 14,
    thumbnailImage: '/src/assets/images/places/cocoa_house_dugbe.jpg',
    thumbnailAlt: 'Cocoa House skyscraper in Dugbe commercial district, Ibadan',
    thumbnailSizeKb: 44,
    lastVerified: '2h ago',
    accurateCount: 96,
    priceChangedCount: 2,
    fareRanges: {
      keke: {
        normal: {min: 150, max: 200},
        rush: {min: 200, max: 250},
        nightRain: {min: 250, max: 350},
      },
      okada: {
        normal: {min: 200, max: 300},
        rush: {min: 300, max: 350},
        nightRain: {min: 350, max: 450},
      },
      bus: {
        normal: {min: 150, max: 200},
        rush: {min: 200, max: 250},
        nightRain: {min: 250, max: 300},
      },
    },
    steps: [
      {
        id: 'ib-3-s1',
        stepNumber: 1,
        label: 'Boarding Bay',
        landmarkName: 'Mokola Commercial Strip',
        whatToLookFor: 'Busy multi-storey plazas and Top Success Mall right beside Mokola roundabout.',
        actionCue: 'Board a Micra heading down Queen Elizabeth / Adamasingba toward Dugbe.',
        minsFromStart: 0,
        image: '/src/assets/images/places/mokola_ibadan.jpg',
        imageAlt: 'Mokola commercial strip in Ibadan',
        imageSizeKb: 38,
      },
      {
        id: 'ib-3-s2',
        stepNumber: 2,
        label: 'Exact Drop-Off',
        landmarkName: 'Cocoa House Forecourt, Dugbe',
        whatToLookFor: 'Tallest landmark tower in Dugbe with the Heritage Mall right behind it.',
        actionCue: 'Tell the driver "Cocoa House gate, O wa o!"',
        minsFromStart: 14,
        image: '/src/assets/images/places/cocoa_house_dugbe.jpg',
        imageAlt: 'Cocoa House Ibadan tower',
        imageSizeKb: 44,
      },
    ],
    localPulseTips: [
      {
        id: 'tip-ib-3',
        category: 'Boarding Tip',
        text: 'Dugbe market streets close to Micras during peak midday deliveries—ask specifically for Cocoa House frontage.',
        author: 'Femi A.',
        neighborhood: 'Dugbe, Ibadan',
      },
    ],
  },
  {
    id: 'rt-ibadan-dugbe-mapo',
    townId: 'ibadan',
    townName: 'Ibadan',
    stateName: 'Oyo',
    routeCategory: 'Station → Historic Core',
    routeTitle: 'Dugbe Railway Station → Mapo Hall (Bere)',
    origin: 'Dugbe Railway Station',
    destinationLandmark: 'Mapo Hall Hilltop, Bere',
    dropOffCue:
      'Alight right at the Bere roundabout ascent facing the white colonial pillars and grand steps of Mapo Hall on the hill.',
    driverCallout: 'Mapo Hall / Bere — O wa o!',
    durationMins: 16,
    thumbnailImage: '/src/assets/images/places/mapo_hall.jpg',
    thumbnailAlt: 'Historic Mapo Hall colonial facade on Mapo Hill in Ibadan',
    thumbnailSizeKb: 40,
    lastVerified: '3h ago',
    accurateCount: 67,
    priceChangedCount: 1,
    fareRanges: {
      keke: {
        normal: {min: 200, max: 250},
        rush: {min: 250, max: 300},
        nightRain: {min: 300, max: 400},
      },
      okada: {
        normal: {min: 250, max: 300},
        rush: {min: 300, max: 400},
        nightRain: {min: 400, max: 500},
      },
      bus: {
        normal: {min: 150, max: 200},
        rush: {min: 200, max: 250},
        nightRain: {min: 250, max: 350},
      },
    },
    steps: [
      {
        id: 'ib-4-s1',
        stepNumber: 1,
        label: 'Boarding Bay',
        landmarkName: 'Dugbe Old Railway Station',
        whatToLookFor: 'Historic railway station entrance beside the Dugbe commercial roundabout.',
        actionCue: 'Hop into a Micra going through Ogunpa toward Bere & Mapo.',
        minsFromStart: 0,
        image: '/src/assets/images/places/dugbe_railway.jpg',
        imageAlt: 'Dugbe Railway Station in Ibadan',
        imageSizeKb: 37,
      },
      {
        id: 'ib-4-s2',
        stepNumber: 2,
        label: 'Exact Drop-Off',
        landmarkName: 'Mapo Hall Front Steps',
        whatToLookFor: 'Elevated white pillared city hall overlooking Bere roundabout.',
        actionCue: 'Say "Mapo Hall, drop me at the hill entrance."',
        minsFromStart: 16,
        image: '/src/assets/images/places/mapo_hall.jpg',
        imageAlt: 'Mapo Hall Ibadan front view',
        imageSizeKb: 40,
      },
    ],
    localPulseTips: [
      {
        id: 'tip-ib-4',
        category: 'Morning Traffic',
        text: 'Ogunpa cloth market traffic peaks around noon; okada cuts 10 minutes off the climb to Bere.',
        author: 'Bolanle D.',
        neighborhood: 'Mapo / Bere, Ibadan',
      },
    ],
  },
  {
    id: 'rt-ibadan-ui-iworoad',
    townId: 'ibadan',
    townName: 'Ibadan',
    stateName: 'Oyo',
    routeCategory: 'Campus → Interstate Hub',
    routeTitle: 'UI First Gate → Iwo Road Bus Terminal',
    origin: 'University of Ibadan Main Gate',
    destinationLandmark: 'Iwo Road Modern Bus Terminal',
    dropOffCue:
      'Stop right outside the new red-and-grey covered Iwo Road Bus Terminal bays before the Lagos-Ibadan Expressway interchange.',
    driverCallout: 'Iwo Road Terminal — O wa o!',
    durationMins: 24,
    thumbnailImage: '/src/assets/images/places/iwo_road_terminal.jpg',
    thumbnailAlt: 'Ibadan Iwo Road Bus Terminal modern covered transport hub',
    thumbnailSizeKb: 42,
    lastVerified: '1h ago',
    accurateCount: 109,
    priceChangedCount: 3,
    unavailableModes: ['keke'],
    fareRanges: {
      keke: {
        normal: {min: 0, max: 0},
        rush: {min: 0, max: 0},
        nightRain: {min: 0, max: 0},
      },
      okada: {
        normal: {min: 500, max: 600},
        rush: {min: 800, max: 900},
        nightRain: {min: 1000, max: 1200},
      },
      bus: {
        normal: {min: 250, max: 300},
        rush: {min: 350, max: 450},
        nightRain: {min: 450, max: 550},
      },
    },
    steps: [
      {
        id: 'ib-5-s1',
        stepNumber: 1,
        label: 'Boarding Bay',
        landmarkName: 'UI Gate Highway Layby',
        whatToLookFor: 'Direct Iwo Road Micras and minibuses picking up right beside the UI Main Gate.',
        actionCue: 'Confirm "Iwo Road Terminal direct?" before entering.',
        minsFromStart: 0,
        image: '/src/assets/images/places/ui_gate_alt.jpg',
        imageAlt: 'University of Ibadan main gate road',
        imageSizeKb: 41,
      },
      {
        id: 'ib-5-s2',
        stepNumber: 2,
        label: 'Exact Drop-Off',
        landmarkName: 'Iwo Road Bus Terminal Forecourt',
        whatToLookFor: 'Large modern roofed bus terminal gates beside the Iwo Road roundabout.',
        actionCue: 'Alight inside the pedestrian drop-off bay—never step off in the middle lane.',
        minsFromStart: 24,
        image: '/src/assets/images/places/iwo_road_terminal.jpg',
        imageAlt: 'Iwo Road Bus Terminal Ibadan',
        imageSizeKb: 42,
      },
    ],
    localPulseTips: [
      {
        id: 'tip-ib-5',
        category: 'Safety',
        text: 'Use the official Iwo Road Terminal ticket desks for interstate trips to Ilorin, Lagos, or Ife.',
        author: 'Segun M.',
        neighborhood: 'Iwo Road, Ibadan',
      },
    ],
  },
  {
    id: 'rt-ibadan-ringroad-challenge',
    townId: 'ibadan',
    townName: 'Ibadan',
    stateName: 'Oyo',
    routeCategory: 'Commercial Corridor',
    routeTitle: 'Ring Road Mobil → Challenge Roundabout',
    origin: 'Ring Road (Mobil / Palms Mall)',
    destinationLandmark: 'Challenge Roundabout & Motor Park',
    dropOffCue:
      'Drop immediately before the Challenge roundabout traffic light where Lagos/Ife cabs and keke line the curb.',
    driverCallout: 'Challenge Roundabout — O wa o!',
    durationMins: 12,
    thumbnailImage: '/src/assets/images/places/ring_road_ibadan.jpg',
    thumbnailAlt: 'Ring Road dual carriageway commercial corridor in Ibadan',
    thumbnailSizeKb: 38,
    lastVerified: '2h ago',
    accurateCount: 79,
    priceChangedCount: 1,
    fareRanges: {
      keke: {
        normal: {min: 150, max: 200},
        rush: {min: 200, max: 250},
        nightRain: {min: 250, max: 350},
      },
      okada: {
        normal: {min: 200, max: 250},
        rush: {min: 250, max: 350},
        nightRain: {min: 350, max: 450},
      },
      bus: {
        normal: {min: 100, max: 150},
        rush: {min: 150, max: 200},
        nightRain: {min: 200, max: 300},
      },
    },
    steps: [
      {
        id: 'ib-6-s1',
        stepNumber: 1,
        label: 'Boarding Bay',
        landmarkName: 'Ring Road Mobil Bus Stop',
        whatToLookFor: 'Wide dual carriageway along Ring Road lined with plazas and shopping centers.',
        actionCue: 'Flag any Micra shouting "Challenge!" — straight 10-minute ride.',
        minsFromStart: 0,
        image: '/src/assets/images/places/ring_road_ibadan.jpg',
        imageAlt: 'Ring Road Ibadan',
        imageSizeKb: 38,
      },
      {
        id: 'ib-6-s2',
        stepNumber: 2,
        label: 'Exact Drop-Off',
        landmarkName: 'Challenge Roundabout',
        whatToLookFor: 'Major roundabout junction with transport bays radiating toward Molete and Felele.',
        actionCue: 'Say "Challenge Roundabout, O wa o!" before the bend.',
        minsFromStart: 12,
        image: '/src/assets/images/places/challenge_ibadan.jpg',
        imageAlt: 'Challenge Roundabout in Ibadan',
        imageSizeKb: 39,
      },
    ],
    localPulseTips: [
      {
        id: 'tip-ib-6',
        category: 'Rain & Night',
        text: 'Ring Road stays well-lit late into the evening; shared Micras still run past 9 PM.',
        author: 'Adewale P.',
        neighborhood: 'Ring Road, Ibadan',
      },
    ],
  },
  {
    id: 'rt-ibadan-mokola-eleyele',
    townId: 'ibadan',
    townName: 'Ibadan',
    stateName: 'Oyo',
    routeCategory: 'Junction → Estate Axis',
    routeTitle: 'Mokola Roundabout → Eleyele Junction & Dam Road',
    origin: 'Mokola Roundabout, Ibadan',
    destinationLandmark: 'Eleyele Junction & Waterworks Approach',
    dropOffCue:
      'Alight right at the Eleyele roundabout overlooking the lush hill and river bridge before the Poly Ibadan back road.',
    driverCallout: 'Eleyele Roundabout — O wa o!',
    durationMins: 18,
    thumbnailImage: '/src/assets/images/places/eleyele_ibadan.jpg',
    thumbnailAlt: 'Eleyele hill and river landscape along the Eleyele corridor in Ibadan',
    thumbnailSizeKb: 41,
    lastVerified: '5h ago',
    accurateCount: 52,
    priceChangedCount: 1,
    fareRanges: {
      keke: {
        normal: {min: 200, max: 250},
        rush: {min: 250, max: 350},
        nightRain: {min: 350, max: 450},
      },
      okada: {
        normal: {min: 250, max: 350},
        rush: {min: 350, max: 450},
        nightRain: {min: 450, max: 550},
      },
      bus: {
        normal: {min: 150, max: 200},
        rush: {min: 200, max: 300},
        nightRain: {min: 300, max: 400},
      },
    },
    steps: [
      {
        id: 'ib-7-s1',
        stepNumber: 1,
        label: 'Boarding Bay',
        landmarkName: 'Mokola Eleyele Park Lane',
        whatToLookFor: 'Micra taxis queued on the left flank descending from Mokola Hill toward Sabo.',
        actionCue: 'Confirm "Eleyele Roundabout" so you do not stop short at Jericho.',
        minsFromStart: 0,
        image: '/src/assets/images/places/mokola_ibadan.jpg',
        imageAlt: 'Mokola Ibadan commercial street',
        imageSizeKb: 38,
      },
      {
        id: 'ib-7-s2',
        stepNumber: 2,
        label: 'Exact Drop-Off',
        landmarkName: 'Eleyele Roundabout & River View',
        whatToLookFor: 'Open vista toward Eleyele hill and waterworks bridge right beside the junction.',
        actionCue: 'Tell the driver "Eleyele roundabout, O wa o!"',
        minsFromStart: 18,
        image: '/src/assets/images/places/eleyele_ibadan.jpg',
        imageAlt: 'Eleyele hill and river in Ibadan',
        imageSizeKb: 41,
      },
    ],
    localPulseTips: [
      {
        id: 'tip-ib-7',
        category: 'Morning Traffic',
        text: 'From Eleyele roundabout, keke to Apete or Polytechnic North Campus is ₦150–₦200.',
        author: 'Chidinma E.',
        neighborhood: 'Eleyele, Ibadan',
      },
    ],
  },

  // ================= OFFA, KWARA STATE (3 ROUTES) =================
  {
    id: 'rt-offa-garage-owode',
    townId: 'offa',
    townName: 'Offa',
    stateName: 'Kwara',
    routeCategory: 'Garage → Market',
    routeTitle: 'Offa Motor Garage → Owode Market',
    origin: 'Offa Main Motor Garage',
    destinationLandmark: 'Owode Market Main Square',
    dropOffCue:
      'Stop right at the bustling Owode Market frontage where open stalls and cloth merchants border the central road.',
    driverCallout: 'Owode Market — O wa o!',
    durationMins: 10,
    thumbnailImage: '/src/assets/images/places/offa_owode_market.jpg',
    thumbnailAlt: 'Owode Market street view in Offa, Kwara State',
    thumbnailSizeKb: 40,
    lastVerified: '3h ago',
    accurateCount: 58,
    priceChangedCount: 1,
    fareRanges: {
      keke: {
        normal: {min: 150, max: 200},
        rush: {min: 200, max: 250},
        nightRain: {min: 250, max: 350},
      },
      okada: {
        normal: {min: 200, max: 250},
        rush: {min: 250, max: 300},
        nightRain: {min: 350, max: 400},
      },
      bus: {
        normal: {min: 150, max: 200},
        rush: {min: 200, max: 250},
        nightRain: {min: 250, max: 300},
      },
    },
    steps: [
      {
        id: 'of-1-s1',
        stepNumber: 1,
        label: 'Exact Drop-Off',
        landmarkName: 'Owode Market Central Entrance',
        whatToLookFor: 'Dense market stalls, colorful umbrellas, and bustling Offa traders on both flanks.',
        actionCue: 'Say "Owode Market frontage, O wa o!" before the narrow market lane.',
        minsFromStart: 10,
        image: '/src/assets/images/places/offa_owode_market.jpg',
        imageAlt: 'Owode Market in Offa, Kwara State',
        imageSizeKb: 40,
      },
    ],
    localPulseTips: [
      {
        id: 'tip-of-1',
        category: 'Boarding Tip',
        text: 'On Owode 5-day market days, riders charge ₦50 extra because of heavy foot traffic right by the square.',
        author: 'Rukayat M.',
        neighborhood: 'Owode Market, Offa',
      },
    ],
  },
  {
    id: 'rt-offa-owode-fedpoly',
    townId: 'offa',
    townName: 'Offa',
    stateName: 'Kwara',
    routeCategory: 'Market → Campus',
    routeTitle: 'Owode Market → Federal Polytechnic Offa Main Gate',
    origin: 'Owode Market Junction',
    destinationLandmark: 'Federal Polytechnic Offa Main Gate',
    dropOffCue:
      'Alight right in front of the bold Federal Polytechnic Offa entrance gate arch along Ojoku / Polytechnic Road.',
    driverCallout: 'FedPoly Permanent Site Gate — O wa o!',
    durationMins: 15,
    thumbnailImage: '/src/assets/images/places/offa_fedpoly_gate.jpg',
    thumbnailAlt: 'Federal Polytechnic Offa main entrance gate in Kwara State',
    thumbnailSizeKb: 42,
    lastVerified: '1h ago',
    accurateCount: 74,
    priceChangedCount: 1,
    fareRanges: {
      keke: {
        normal: {min: 200, max: 250},
        rush: {min: 250, max: 300},
        nightRain: {min: 350, max: 400},
      },
      okada: {
        normal: {min: 250, max: 300},
        rush: {min: 300, max: 350},
        nightRain: {min: 400, max: 500},
      },
      bus: {
        normal: {min: 150, max: 200},
        rush: {min: 200, max: 250},
        nightRain: {min: 300, max: 350},
      },
    },
    steps: [
      {
        id: 'of-2-s1',
        stepNumber: 1,
        label: 'Boarding Bay',
        landmarkName: 'Owode Polytechnic Stand',
        whatToLookFor: 'Shared keke and bikes loading students along Owode–Polytechnic road.',
        actionCue: 'Specify "Permanent Site Gate" vs "Mini Campus" before boarding.',
        minsFromStart: 0,
        image: '/src/assets/images/places/offa_owode_market.jpg',
        imageAlt: 'Owode Market road in Offa',
        imageSizeKb: 40,
      },
      {
        id: 'of-2-s2',
        stepNumber: 2,
        label: 'Exact Drop-Off',
        landmarkName: 'Federal Polytechnic Offa Entrance Gate',
        whatToLookFor: 'Wide painted campus gate structure with student walkways and security post.',
        actionCue: 'Say "FedPoly Gate, drop me right outside."',
        minsFromStart: 15,
        image: '/src/assets/images/places/offa_fedpoly_gate.jpg',
        imageAlt: 'Federal Polytechnic Offa main gate',
        imageSizeKb: 42,
      },
    ],
    localPulseTips: [
      {
        id: 'tip-of-2',
        category: 'Morning Traffic',
        text: 'Exam weeks draw extra students at Owode; shared keke fills in under 2 minutes.',
        author: 'Yusuf A.',
        neighborhood: 'Polytechnic Road, Offa',
      },
    ],
  },
  {
    id: 'rt-offa-odu-palace',
    townId: 'offa',
    townName: 'Offa',
    stateName: 'Kwara',
    routeCategory: 'Civic Hall → Palace',
    routeTitle: 'O.D.U. Hall → Olofa of Offa Palace',
    origin: 'Offa Descendants Union (O.D.U.) Hall',
    destinationLandmark: 'Olofa of Offa Royal Palace Gate',
    dropOffCue:
      'Stop right outside the sculpted royal gateway and cream perimeter wall of the Olofa’s Palace along Olofa Way.',
    driverCallout: 'Olofa Palace Gate — O wa o!',
    durationMins: 9,
    thumbnailImage: '/src/assets/images/places/offa_olofa_palace.jpg',
    thumbnailAlt: 'Olofa of Offa royal palace entrance in Offa, Kwara State',
    thumbnailSizeKb: 38,
    lastVerified: '6h ago',
    accurateCount: 39,
    priceChangedCount: 0,
    fareRanges: {
      keke: {
        normal: {min: 100, max: 150},
        rush: {min: 150, max: 200},
        nightRain: {min: 200, max: 300},
      },
      okada: {
        normal: {min: 150, max: 200},
        rush: {min: 200, max: 250},
        nightRain: {min: 250, max: 350},
      },
      bus: {
        normal: {min: 100, max: 150},
        rush: {min: 150, max: 200},
        nightRain: {min: 200, max: 250},
      },
    },
    steps: [
      {
        id: 'of-3-s1',
        stepNumber: 1,
        label: 'Boarding Bay',
        landmarkName: 'Offa Descendants Union (O.D.U.) Hall',
        whatToLookFor: 'Prominent civic community hall frontage in central Offa.',
        actionCue: 'Flag any okada or keke heading along Olofa Way.',
        minsFromStart: 0,
        image: '/src/assets/images/places/offa_odu_hall.jpg',
        imageAlt: 'Offa Descendants Union O.D.U Hall front view',
        imageSizeKb: 39,
      },
      {
        id: 'of-3-s2',
        stepNumber: 2,
        label: 'Exact Drop-Off',
        landmarkName: 'Olofa Palace Frontage',
        whatToLookFor: 'Traditional palace gate arch and wide ceremonial courtyard.',
        actionCue: 'Say "Palace gate, O wa o!"',
        minsFromStart: 9,
        image: '/src/assets/images/places/offa_olofa_palace.jpg',
        imageAlt: 'The Olofa Palace in Offa',
        imageSizeKb: 38,
      },
    ],
    localPulseTips: [
      {
        id: 'tip-of-3',
        category: 'Safety',
        text: 'Calm central avenue all day; walking from O.D.U. Hall to Olofa Palace is also safe in daylight.',
        author: 'Rukayat M.',
        neighborhood: 'Olofa Way, Offa',
      },
    ],
  },

  // ================= OGBOMOSO, OYO STATE (3 ROUTES) =================
  {
    id: 'rt-ogbomoso-takie-underg',
    townId: 'ogbomoso',
    townName: 'Ogbomoso',
    stateName: 'Oyo',
    routeCategory: 'Square → Campus',
    routeTitle: 'Takie Square → LAUTECH Main Gate',
    origin: 'Takie Square, Ogbomoso',
    destinationLandmark: 'LAUTECH Main Entrance Gate',
    dropOffCue:
      'Alight right before the wide brick-and-white LAUTECH Main Gate arch facing the student shuttle bay along Ogbomoso–Ilorin road.',
    driverCallout: 'LAUTECH Main Gate — O wa o!',
    durationMins: 12,
    thumbnailImage: '/src/assets/images/places/lautech_main_gate.jpg',
    thumbnailAlt: 'LAUTECH Main Gate entrance in Ogbomoso, Oyo State',
    thumbnailSizeKb: 37,
    lastVerified: '2h ago',
    accurateCount: 88,
    priceChangedCount: 2,
    fareRanges: {
      keke: {
        normal: {min: 150, max: 200},
        rush: {min: 200, max: 250},
        nightRain: {min: 300, max: 350},
      },
      okada: {
        normal: {min: 200, max: 250},
        rush: {min: 250, max: 300},
        nightRain: {min: 350, max: 450},
      },
      bus: {
        normal: {min: 150, max: 200},
        rush: {min: 200, max: 250},
        nightRain: {min: 250, max: 300},
      },
    },
    steps: [
      {
        id: 'og-1-s1',
        stepNumber: 1,
        label: 'Exact Drop-Off',
        landmarkName: 'LAUTECH Main Gate',
        whatToLookFor: 'Grand university gateway right off the main Ogbomoso expressway.',
        actionCue: 'Say "LAUTECH Main Gate, O wa o!" and confirm ₦200 normal rate.',
        minsFromStart: 12,
        image: '/src/assets/images/places/lautech_main_gate.jpg',
        imageAlt: 'LAUTECH Main Gate Ogbomoso',
        imageSizeKb: 37,
      },
    ],
    localPulseTips: [
      {
        id: 'tip-og-1',
        category: 'Boarding Tip',
        text: 'Shared bikes from Takie drop at Main Gate for ₦200; going deep inside Under-G hostel lanes adds ₦50.',
        author: 'Damilare F.',
        neighborhood: 'LAUTECH Under-G, Ogbomoso',
      },
    ],
  },
  {
    id: 'rt-ogbomoso-gate-underg',
    townId: 'ogbomoso',
    townName: 'Ogbomoso',
    stateName: 'Oyo',
    routeCategory: 'Campus → Hostels',
    routeTitle: 'LAUTECH Main Gate → Second Entrance (Under-G)',
    origin: 'LAUTECH Main Gate',
    destinationLandmark: 'LAUTECH Second Entrance (Under-G Wing)',
    dropOffCue:
      'Stop right at the LAUTECH Second Gate security arch where Under-G food stalls and hostel streets branch outward.',
    driverCallout: 'Second Gate / Under-G — O wa o!',
    durationMins: 8,
    thumbnailImage: '/src/assets/images/places/lautech_second_gate.jpg',
    thumbnailAlt: 'Second Entrance of LAUTECH facing Under-G in Ogbomoso',
    thumbnailSizeKb: 39,
    lastVerified: '3h ago',
    accurateCount: 61,
    priceChangedCount: 1,
    fareRanges: {
      keke: {
        normal: {min: 150, max: 200},
        rush: {min: 200, max: 250},
        nightRain: {min: 250, max: 350},
      },
      okada: {
        normal: {min: 150, max: 200},
        rush: {min: 200, max: 250},
        nightRain: {min: 300, max: 350},
      },
      bus: {
        normal: {min: 100, max: 150},
        rush: {min: 150, max: 200},
        nightRain: {min: 200, max: 250},
      },
    },
    steps: [
      {
        id: 'og-2-s1',
        stepNumber: 1,
        label: 'Boarding Bay',
        landmarkName: 'LAUTECH Main Gate Bike Stand',
        whatToLookFor: 'Campus keke and okada riders stationed right beside the main gate walkway.',
        actionCue: 'Ask for "Second Gate / Under-G" — ₦150–₦200.',
        minsFromStart: 0,
        image: '/src/assets/images/places/lautech_main_gate.jpg',
        imageAlt: 'LAUTECH Main Gate',
        imageSizeKb: 37,
      },
      {
        id: 'og-2-s2',
        stepNumber: 2,
        label: 'Exact Drop-Off',
        landmarkName: 'LAUTECH Second Entrance (East Wing)',
        whatToLookFor: 'Second campus gateway leading straight into the Under-G hostel district.',
        actionCue: 'Tell the rider "Second Gate, drop me by the arch."',
        minsFromStart: 8,
        image: '/src/assets/images/places/lautech_second_gate.jpg',
        imageAlt: 'Second Entrance of LAUTECH',
        imageSizeKb: 39,
      },
    ],
    localPulseTips: [
      {
        id: 'tip-og-2',
        category: 'Rain & Night',
        text: 'After 8:30 PM, prefer a shared keke at Main Gate over solo okada into inner Under-G streets.',
        author: 'Damilare F.',
        neighborhood: 'Under-G, Ogbomoso',
      },
    ],
  },
  {
    id: 'rt-ogbomoso-takie-palace',
    townId: 'ogbomoso',
    townName: 'Ogbomoso',
    stateName: 'Oyo',
    routeCategory: 'Town Center → Palace',
    routeTitle: 'Ogbomoso Central Church → Soun of Ogbomoso Palace',
    origin: 'Ogbomoso Central Baptist / Town Center',
    destinationLandmark: 'Soun of Ogbomoso Palace Square (Oja Igbo)',
    dropOffCue:
      'Alight right at the Oja Igbo palace frontage opposite the historic Soun of Ogbomoso royal archway.',
    driverCallout: 'Oja Igbo / Soun Palace — O wa o!',
    durationMins: 11,
    thumbnailImage: '/src/assets/images/places/ogbomoso_palace.jpg',
    thumbnailAlt: 'Soun of Ogbomoso Palace heritage frontage in Ogbomoso, Oyo State',
    thumbnailSizeKb: 32,
    lastVerified: '5h ago',
    accurateCount: 47,
    priceChangedCount: 0,
    fareRanges: {
      keke: {
        normal: {min: 150, max: 200},
        rush: {min: 200, max: 250},
        nightRain: {min: 250, max: 350},
      },
      okada: {
        normal: {min: 150, max: 200},
        rush: {min: 200, max: 300},
        nightRain: {min: 300, max: 400},
      },
      bus: {
        normal: {min: 100, max: 150},
        rush: {min: 150, max: 200},
        nightRain: {min: 200, max: 250},
      },
    },
    steps: [
      {
        id: 'og-3-s1',
        stepNumber: 1,
        label: 'Boarding Bay',
        landmarkName: 'Ogbomoso Central Church Junction',
        whatToLookFor: 'Historic landmark church tower along the central Ogbomoso town road.',
        actionCue: 'Flag an okada or keke heading toward Oja Igbo.',
        minsFromStart: 0,
        image: '/src/assets/images/places/ogbomoso_central_church.jpg',
        imageAlt: 'Central Church landmark in Ogbomoso',
        imageSizeKb: 38,
      },
      {
        id: 'og-3-s2',
        stepNumber: 2,
        label: 'Exact Drop-Off',
        landmarkName: 'Soun of Ogbomoso Palace',
        whatToLookFor: 'Historic royal palace entrance right beside Oja Igbo market square.',
        actionCue: 'Say "Soun Palace gate, O wa o!"',
        minsFromStart: 11,
        image: '/src/assets/images/places/ogbomoso_palace.jpg',
        imageAlt: 'Soun of Ogbomoso Palace',
        imageSizeKb: 32,
      },
    ],
    localPulseTips: [
      {
        id: 'tip-og-3',
        category: 'Boarding Tip',
        text: 'Oja Igbo is the central hub to connect outward to Sabo or Takie Square for ₦150.',
        author: 'Sola A.',
        neighborhood: 'Oja Igbo, Ogbomoso',
      },
    ],
  },
];

export const INITIAL_LANDMARKS: LandmarkGuide[] = [
  {
    id: 'lm-unilorin-gate',
    townId: 'ilorin',
    townName: 'Ilorin',
    stateName: 'Kwara',
    neighborhood: 'Tanke',
    name: 'University of Ilorin Main Gate',
    junctionCue: 'Wide blue-and-white entrance arch right beside the campus shuttle park.',
    dropOffCallout: 'Say: "Unilorin Main Gate, O wa o!"',
    image: '/src/assets/images/places/unilorin_gate.jpg',
    imageAlt: 'University of Ilorin main entrance gate arch',
    imageSizeKb: 42,
    verifiedBy: 'Sadiq A. · Tanke, Ilorin',
    verifiedCount: 84,
    updatedAgo: 'Updated 2h ago',
  },
  {
    id: 'lm-ui-gate',
    townId: 'ibadan',
    townName: 'Ibadan',
    stateName: 'Oyo',
    neighborhood: 'UI / Agbowo',
    name: 'University of Ibadan Main Gate',
    junctionCue: 'Stone gate pillars and pedestrian crossing facing Agbowo shopping complex.',
    dropOffCallout: 'Say: "UI First Gate, O wa o!" before the pedestrian crossing.',
    image: '/src/assets/images/places/ui_main_gate.jpg',
    imageAlt: 'University of Ibadan main gate in Agbowo',
    imageSizeKb: 37,
    verifiedBy: 'Toluwanimi O. · Bodija, Ibadan',
    verifiedCount: 118,
    updatedAgo: 'Updated today',
  },
  {
    id: 'lm-cocoa-house',
    townId: 'ibadan',
    townName: 'Ibadan',
    stateName: 'Oyo',
    neighborhood: 'Dugbe',
    name: 'Cocoa House Tower, Dugbe',
    junctionCue: '26-storey skyscraper landmark rising above the Dugbe commercial banking strip.',
    dropOffCallout: 'Say: "Dugbe Cocoa House frontage, O wa o!"',
    image: '/src/assets/images/places/cocoa_house_dugbe.jpg',
    imageAlt: 'Cocoa House tower in Dugbe, Ibadan',
    imageSizeKb: 44,
    verifiedBy: 'Femi A. · Dugbe, Ibadan',
    verifiedCount: 96,
    updatedAgo: 'Updated 2h ago',
  },
  {
    id: 'lm-offa-owode',
    townId: 'offa',
    townName: 'Offa',
    stateName: 'Kwara',
    neighborhood: 'Owode Market',
    name: 'Owode Market Main Square',
    junctionCue: 'Busy open stalls and roadside cloth shops right along central Offa market lane.',
    dropOffCallout: 'Say: "Owode Market frontage, O wa o!"',
    image: '/src/assets/images/places/offa_owode_market.jpg',
    imageAlt: 'Owode Market in Offa, Kwara State',
    imageSizeKb: 40,
    verifiedBy: 'Rukayat M. · Owode, Offa',
    verifiedCount: 58,
    updatedAgo: 'Updated 3h ago',
  },
  {
    id: 'lm-lautech-gate',
    townId: 'ogbomoso',
    townName: 'Ogbomoso',
    stateName: 'Oyo',
    neighborhood: 'LAUTECH Under-G',
    name: 'LAUTECH Main Entrance Gate',
    junctionCue: 'Brick-and-white campus entrance arch facing the bike and keke loading bay.',
    dropOffCallout: 'Say: "LAUTECH Main Gate, O wa o!"',
    image: '/src/assets/images/places/lautech_main_gate.jpg',
    imageAlt: 'LAUTECH Main Gate in Ogbomoso',
    imageSizeKb: 37,
    verifiedBy: 'Damilare F. · Under-G, Ogbomoso',
    verifiedCount: 88,
    updatedAgo: 'Updated 2h ago',
  },
];

export const INITIAL_FARES: FareRoute[] = [
  {
    id: 'fare-ilorin-1',
    townId: 'ilorin',
    from: 'Post Office',
    to: 'Ilorin Central Mosque',
    durationMins: 16,
    modes: {
      keke: {normal: 200, rush: 300, nightRain: 400},
      okada: {normal: 250, rush: 350, nightRain: 450},
      bus: {normal: 150, rush: 200, nightRain: 300},
    },
    localTip: 'Board inside the designated Post Office park bay to avoid paying double for short hops.',
    verifications: 72,
  },
  {
    id: 'fare-ilorin-2',
    townId: 'ilorin',
    from: 'Tanke Tipper Garage',
    to: 'Unilorin Main Gate',
    durationMins: 14,
    modes: {
      keke: {normal: 200, rush: 300, nightRain: 400},
      okada: {normal: 250, rush: 350, nightRain: 450},
      bus: {normal: 150, rush: 200, nightRain: 300},
    },
    localTip: 'School-run buses leave every 3 minutes from 7:00 AM; confirm price before sitting.',
    verifications: 89,
  },
  {
    id: 'fare-offa-1',
    townId: 'offa',
    from: 'Offa Garage',
    to: 'Owode Market',
    durationMins: 10,
    modes: {
      keke: {normal: 150, rush: 200, nightRain: 300},
      okada: {normal: 200, rush: 250, nightRain: 350},
      bus: {normal: 150, rush: 200, nightRain: 250},
    },
    localTip: 'Market days (every 5th day) add ₦50 on okada because of foot traffic near the main square.',
    verifications: 58,
  },
  {
    id: 'fare-ibadan-1',
    townId: 'ibadan',
    from: 'Challenge Roundabout',
    to: 'UI Main Gate',
    durationMins: 32,
    modes: {
      keke: {normal: 350, rush: 450, nightRain: 600},
      okada: {normal: 500, rush: 650, nightRain: 800},
      bus: {normal: 300, rush: 400, nightRain: 500},
    },
    localTip: 'Take a direct Micra to Mokola then UI if direct Challenge–UI cabs are queuing.',
    verifications: 142,
  },
  {
    id: 'fare-ogbomoso-1',
    townId: 'ogbomoso',
    from: 'Takie Square',
    to: 'LAUTECH Main Gate',
    durationMins: 12,
    modes: {
      keke: {normal: 150, rush: 250, nightRain: 350},
      okada: {normal: 200, rush: 300, nightRain: 400},
      bus: {normal: 150, rush: 200, nightRain: 300},
    },
    localTip: 'Shared okada riders drop right at the first gate; solo drop into Under-G is ₦50 extra.',
    verifications: 88,
  },
];

export const OFFLINE_PACKS: OfflinePack[] = [
  {
    id: 'pack-ilorin',
    townId: 'ilorin',
    title: 'Ilorin Core, Tanke & Unilorin Axis',
    stateName: 'Kwara',
    landmarksCount: 28,
    routesCount: 5,
    sizeMb: '1.4 MB',
    sizeKb: 1430,
    languages: 'English · Yoruba · Pidgin',
  },
  {
    id: 'pack-offa',
    townId: 'offa',
    title: 'Offa Owode, Palace & FedPoly Corridor',
    stateName: 'Kwara',
    landmarksCount: 16,
    routesCount: 3,
    sizeMb: '0.9 MB',
    sizeKb: 920,
    languages: 'English · Yoruba',
  },
  {
    id: 'pack-ibadan',
    townId: 'ibadan',
    title: 'Ibadan UI, Bodija, Dugbe & Iwo Road',
    stateName: 'Oyo',
    landmarksCount: 44,
    routesCount: 7,
    sizeMb: '1.9 MB',
    sizeKb: 1945,
    languages: 'English · Yoruba · Pidgin',
  },
  {
    id: 'pack-ogbomoso',
    townId: 'ogbomoso',
    title: 'Ogbomoso Takie, LAUTECH & Oja Igbo',
    stateName: 'Oyo',
    landmarksCount: 18,
    routesCount: 3,
    sizeMb: '1.1 MB',
    sizeKb: 1126,
    languages: 'English · Yoruba · Pidgin',
  },
];

export const SAMPLE_VOICE_PROMPTS = [
  {
    lang: 'English',
    prompt: 'How much is keke from Tanke Junction to Unilorin Main Gate during rush hour?',
    searchTerm: 'Tanke',
    reply:
      'From Tanke Junction to Unilorin Main Gate, fair keke fare is ₦200–₦250 normal and ₦300–₦350 during rush hour. Alight right before the wide blue-and-white Unilorin entrance arch.',
  },
  {
    lang: 'Yoruba',
    prompt: 'Elo ni Micra lati UI Main Gate lo si Bodija Market?',
    searchTerm: 'Bodija',
    reply:
      'Lati UI Main Gate lo si Bodija Market, owo Micra to tọ ni ₦150–₦200 ni igba deede, tabi ₦200–₦250 ni owo irole. Sọ pe "Bodija Market, o wa o!" ni ẹnu ọja Bodija.',
  },
  {
    lang: 'Pidgin',
    prompt: 'Wetin be true okada price for Offa Garage reach Owode Market?',
    searchTerm: 'Owode',
    reply:
      'From Offa Garage to Owode Market, true okada price na ₦200–₦250 normal time, ₦250–₦300 rush hour, or ₦350–₦400 if rain dey fall. Drop right at Owode Market square frontage.',
  },
];
