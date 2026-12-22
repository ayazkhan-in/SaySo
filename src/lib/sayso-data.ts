export type VerticalKey = "cafe" | "salon" | "clinic" | "gym" | "retail";
export type StoryRatio = "9:16" | "4:5" | "1:1";
export type StoryTemplateKey = "day" | "month" | "recap" | "milestone" | "thanks";
export type AccentKey = "crimson" | "obsidian" | "emerald" | "cobalt";

export interface ThemeItem {
  id: string;
  label: string;
  pct: string;
  width: string;
  tone: "positive" | "negative";
}

export interface VerticalStoryCopy {
  day: { quote: string; author: string };
  month: { quote: string; author: string };
  recap: { quote: string; stars: string };
  milestone: { quote: string; author: string };
  thanks: { quote: string; author: string };
}

export interface VerticalPreview {
  key: VerticalKey;
  label: string;
  name: string;
  sub: string;
  badge: string;
  rating: string;
  ratingDelta: string;
  count: string;
  countDelta: string;
  positive: number;
  positiveLabel: string;
  positiveCount: string;
  fix: string;
  fixCount: string;
  totalChip: string;
  donutLabel: string;
  highlightChip: string;
  highlightTone: "brand" | "positive";
  author: string;
  quote: string;
  themes: ThemeItem[];
  stories: VerticalStoryCopy;
}

export const VERTICALS: Record<VerticalKey, VerticalPreview> = {
  cafe: {
    key: "cafe",
    label: "Cafe",
    name: "Hearth & Crumb",
    sub: "Synced 12m ago · Google",
    badge: "Demo",
    rating: "4.8 ★",
    ratingDelta: "↑ 0.2",
    count: "142",
    countDelta: "↑ 14%",
    positive: 83,
    positiveLabel: "83%",
    positiveCount: "118",
    fix: "5.6%",
    fixCount: "8",
    totalChip: "142 total",
    donutLabel: "83%",
    highlightChip: "Highlight · 5★",
    highlightTone: "brand",
    author: "Maya K.",
    quote: "“Best cardamom bun in the neighborhood. Worth the morning walk every Saturday.”",
    themes: [
      { id: "croissants", label: "Warm croissants", pct: "26.8%", width: "68%", tone: "positive" },
      { id: "staff", label: "Friendly staff", pct: "16.9%", width: "44%", tone: "positive" },
      { id: "queue", label: "Saturday line wait", pct: "5.6%", width: "14%", tone: "negative" },
    ],
    stories: {
      day: {
        quote: "“Best cardamom bun in the neighborhood. Worth the morning walk!”",
        author: "— Maya K.",
      },
      month: {
        quote: "“Warm croissants straight from the oven and zero attitude.”",
        author: "— Samir P.",
      },
      recap: {
        quote: "142 verified Google reviews this month. Thank you for showing up.",
        stars: "4.8 ★",
      },
      milestone: {
        quote: "100+ five-star mornings shared with our neighborhood.",
        author: "— Google Milestone",
      },
      thanks: {
        quote: "“Friendly staff who remembered my order on day two.”",
        author: "— Elena T.",
      },
    },
  },
  salon: {
    key: "salon",
    label: "Salon",
    name: "Velvet Hair Studio",
    sub: "Synced 8m ago · Google",
    badge: "Demo",
    rating: "4.9 ★",
    ratingDelta: "↑ 0.1",
    count: "96",
    countDelta: "↑ 19%",
    positive: 91,
    positiveLabel: "91%",
    positiveCount: "87",
    fix: "3.1%",
    fixCount: "3",
    totalChip: "96 total",
    donutLabel: "91%",
    highlightChip: "Highlight · 5★",
    highlightTone: "brand",
    author: "Nadia P.",
    quote:
      "“First salon that actually listened to what I asked for. Left feeling completely refreshed.”",
    themes: [
      { id: "color", label: "Color accuracy", pct: "31.2%", width: "78%", tone: "positive" },
      { id: "care", label: "Stylist care", pct: "22.9%", width: "58%", tone: "positive" },
      { id: "booking", label: "Weekend booking", pct: "4.2%", width: "12%", tone: "negative" },
    ],
    stories: {
      day: {
        quote: "“First salon that actually listened to what I asked for. Left feeling refreshed.”",
        author: "— Nadia P.",
      },
      month: {
        quote: "“Natural balayage that still looks effortless two months later.”",
        author: "— Priya M.",
      },
      recap: {
        quote: "96 verified Google reviews and a 4.9★ rating. Thank you for trusting our chair.",
        stars: "4.9 ★",
      },
      milestone: {
        quote: "85+ five-star transformations shared with our clients.",
        author: "— Google Milestone",
      },
      thanks: {
        quote: "“Zero rush and super thoughtful styling advice I can do at home.”",
        author: "— Jenna R.",
      },
    },
  },
  clinic: {
    key: "clinic",
    label: "Clinic",
    name: "Juniper Dental",
    sub: "Synced 4m ago · Google",
    badge: "Low-vol",
    rating: "5.0 ★",
    ratingDelta: "New",
    count: "6",
    countDelta: "Early",
    positive: 100,
    positiveLabel: "100%",
    positiveCount: "6/10",
    fix: "0%",
    fixCount: "0",
    totalChip: "6 of 10",
    donutLabel: "6/10",
    highlightChip: "Health details scrubbed",
    highlightTone: "positive",
    author: "Hannah L.",
    quote: "“Calmest studio I have ever visited. Everything was explained clearly before we started.”",
    themes: [
      {
        id: "unlock",
        label: "Themes unlock at 10 reviews",
        pct: "6/10",
        width: "60%",
        tone: "positive",
      },
      {
        id: "privacy",
        label: "Health details scrubbed",
        pct: "Auto",
        width: "100%",
        tone: "positive",
      },
    ],
    stories: {
      day: {
        quote: "“Calmest studio I have ever visited. Everything was explained clearly.”",
        author: "— Hannah L.",
      },
      month: {
        quote: "“Gentle team, clear walk-through, and zero waiting room stress.”",
        author: "— Omar N.",
      },
      recap: {
        quote: "5.0★ across our first 6 verified Google reviews. Grateful for every patient.",
        stars: "5.0 ★",
      },
      milestone: {
        quote: "Health details scrubbed automatically before any Story export.",
        author: "— Privacy Safe",
      },
      thanks: {
        quote: "“Felt completely at ease from the moment I walked through the door.”",
        author: "— Tess B.",
      },
    },
  },
  gym: {
    key: "gym",
    label: "Gym",
    name: "Ironwood Fitness",
    sub: "Synced 18m ago · Google",
    badge: "Demo",
    rating: "4.7 ★",
    ratingDelta: "↑ 0.3",
    count: "184",
    countDelta: "↑ 11%",
    positive: 86,
    positiveLabel: "86%",
    positiveCount: "158",
    fix: "6.5%",
    fixCount: "12",
    totalChip: "184 total",
    donutLabel: "86%",
    highlightChip: "Highlight · 5★",
    highlightTone: "brand",
    author: "Rohan S.",
    quote: "“Spotless floors, great coaches, and zero ego during the 6am strength class.”",
    themes: [
      { id: "coaches", label: "Coaching quality", pct: "29.4%", width: "74%", tone: "positive" },
      { id: "clean", label: "Clean equipment", pct: "19.0%", width: "50%", tone: "positive" },
      { id: "crowding", label: "Evening crowding", pct: "6.5%", width: "17%", tone: "negative" },
    ],
    stories: {
      day: {
        quote: "“Spotless floors, great coaches, and zero ego during the 6am class.”",
        author: "— Rohan S.",
      },
      month: {
        quote: "“Best community energy in the city. Actually look forward to Mondays.”",
        author: "— Talia G.",
      },
      recap: {
        quote: "184 verified Google reviews and up 0.3★ over six months. Keep showing up.",
        stars: "4.7 ★",
      },
      milestone: {
        quote: "150+ five-star workouts logged by our community.",
        author: "— Google Milestone",
      },
      thanks: {
        quote: "“Coaches remember everyone’s goals and celebrate every small PR.”",
        author: "— Marcus D.",
      },
    },
  },
  retail: {
    key: "retail",
    label: "Retail",
    name: "Cedar & Page Books",
    sub: "Synced 6m ago · Google",
    badge: "Demo",
    rating: "4.9 ★",
    ratingDelta: "↑ 0.2",
    count: "118",
    countDelta: "↑ 16%",
    positive: 89,
    positiveLabel: "89%",
    positiveCount: "105",
    fix: "2.5%",
    fixCount: "3",
    totalChip: "118 total",
    donutLabel: "89%",
    highlightChip: "Highlight · 5★",
    highlightTone: "brand",
    author: "Claire D.",
    quote: "“Every hand-written staff pick I have taken home has been an instant favorite.”",
    themes: [
      { id: "picks", label: "Staff picks", pct: "33.1%", width: "80%", tone: "positive" },
      { id: "wrap", label: "Gift wrapping", pct: "18.6%", width: "48%", tone: "positive" },
      { id: "checkout", label: "Checkout speed", pct: "2.5%", width: "9%", tone: "negative" },
    ],
    stories: {
      day: {
        quote: "“Every hand-written staff pick I have taken home has been a favorite.”",
        author: "— Claire D.",
      },
      month: {
        quote: "“The kind of neighborhood shop that makes you put your phone away.”",
        author: "— Arjun V.",
      },
      recap: {
        quote: "118 verified Google reviews and a 4.9★ rating. Thank you for shopping local.",
        stars: "4.9 ★",
      },
      milestone: {
        quote: "100+ five-star visits celebrating independent books and local makers.",
        author: "— Google Milestone",
      },
      thanks: {
        quote: "“Complimentary kraft gift wrap saved me before a birthday dinner.”",
        author: "— Nora K.",
      },
    },
  },
};

export const VERTICAL_LIST: VerticalPreview[] = [
  VERTICALS.cafe,
  VERTICALS.salon,
  VERTICALS.clinic,
  VERTICALS.gym,
  VERTICALS.retail,
];

export interface ReviewItem {
  id: string;
  initials: string;
  author: string;
  rating: string;
  sentiment: "loved" | "mixed" | "fix";
  badge: string;
  quote: string;
  avatarTone: "soft" | "amber";
}

export const DEMO_REVIEWS: ReviewItem[] = [
  {
    id: "r1",
    initials: "MK",
    author: "Maya K.",
    rating: "5★",
    sentiment: "loved",
    badge: "Positive",
    quote: "“Best cardamom bun in the neighborhood. Worth the morning walk every Saturday.”",
    avatarTone: "soft",
  },
  {
    id: "r2",
    initials: "DR",
    author: "David R.",
    rating: "2★",
    sentiment: "fix",
    badge: "Needs attention",
    quote: "“Pastries were great, but the Saturday line took 22 minutes.”",
    avatarTone: "soft",
  },
  {
    id: "r3",
    initials: "ET",
    author: "Elena T.",
    rating: "3★",
    sentiment: "mixed",
    badge: "Mixed",
    quote: "“Loved the oat latte and friendly barista, though sourdough sold out by 11am.”",
    avatarTone: "amber",
  },
];

export interface StoryTemplateMeta {
  key: StoryTemplateKey;
  label: string;
  tag: string;
  dark: boolean;
}

export const STORY_TEMPLATE_LIST: StoryTemplateMeta[] = [
  { key: "day", label: "Of the Day", tag: "Review of the Day", dark: false },
  { key: "month", label: "Of the Month", tag: "Review of the Month", dark: false },
  { key: "recap", label: "Dark Recap", tag: "Monthly Recap", dark: true },
  { key: "milestone", label: "5★ Milestone", tag: "5★ Milestone", dark: false },
  { key: "thanks", label: "Thank You", tag: "Thank You", dark: false },
];

export interface AccentTheme {
  key: AccentKey;
  label: string;
  main: string;
  depth: string;
  tint: string;
  ink: string;
}

export const ACCENT_THEMES: Record<AccentKey, AccentTheme> = {
  crimson: {
    key: "crimson",
    label: "Crimson red",
    main: "#D92632",
    depth: "#B81D27",
    tint: "#FDECEC",
    ink: "#A61B24",
  },
  obsidian: {
    key: "obsidian",
    label: "Obsidian black",
    main: "#111113",
    depth: "#000000",
    tint: "#ECEEF2",
    ink: "#111113",
  },
  emerald: {
    key: "emerald",
    label: "Emerald green",
    main: "#15803D",
    depth: "#166534",
    tint: "#DCFCE7",
    ink: "#15803D",
  },
  cobalt: {
    key: "cobalt",
    label: "Cobalt blue",
    main: "#1D4ED8",
    depth: "#1E40AF",
    tint: "#DBEAFE",
    ink: "#1D4ED8",
  },
};

export const ACCENT_LIST: AccentTheme[] = [
  ACCENT_THEMES.crimson,
  ACCENT_THEMES.obsidian,
  ACCENT_THEMES.emerald,
  ACCENT_THEMES.cobalt,
];

export interface ShopListing {
  name: string;
  address: string;
  rating: string;
  count: string;
  vertical: VerticalKey;
}

export const SAMPLE_LISTINGS: ShopListing[] = [
  {
    name: "Hearth & Crumb Bakery",
    address: "412 Maple St · Portland, OR",
    rating: "4.8 ★",
    count: "142",
    vertical: "cafe",
  },
  {
    name: "Velvet Hair Studio",
    address: "88 Alder Ave · Seattle, WA",
    rating: "4.9 ★",
    count: "96",
    vertical: "salon",
  },
  {
    name: "Juniper Dental Studio",
    address: "1205 Cedar Rd · Austin, TX",
    rating: "5.0 ★",
    count: "6",
    vertical: "clinic",
  },
  {
    name: "Ironwood Fitness",
    address: "29 Pine St · Denver, CO",
    rating: "4.7 ★",
    count: "184",
    vertical: "gym",
  },
  {
    name: "Cedar & Page Books",
    address: "504 Oak Blvd · Chicago, IL",
    rating: "4.9 ★",
    count: "118",
    vertical: "retail",
  },
];
