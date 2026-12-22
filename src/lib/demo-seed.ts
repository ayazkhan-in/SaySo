import { verifyVerbatimQuotes } from "@/lib/privacy";
import type {
  Business,
  BusinessCategory,
  PlaceSuggestion,
  ReviewAspect,
  ReviewRecord,
  SentimentLabel,
  WebSummary,
} from "@/types/sayso";

export const DEMO_PLACE_SUGGESTIONS: PlaceSuggestion[] = [
  {
    place_id: "demo-hearth-crumb-bakery",
    name: "Hearth & Crumb Bakery",
    address: "412 Maple St · Portland, OR",
    city: "Portland, OR",
    locality: "412 Maple St",
    category: "cafe",
    rating: 4.8,
    review_count: 142,
    source: "demo",
  },
  {
    place_id: "demo-hearth-crumb-roasters",
    name: "Hearth & Crumb Roasters",
    address: "89 Alder Ave · Portland, OR",
    city: "Portland, OR",
    locality: "89 Alder Ave",
    category: "cafe",
    rating: 4.6,
    review_count: 58,
    source: "demo",
  },
  {
    place_id: "demo-juniper-dental-studio",
    name: "Juniper Dental Studio",
    address: "1205 Cedar Rd · Austin, TX",
    city: "Austin, TX",
    locality: "1205 Cedar Rd",
    category: "clinic",
    rating: 5.0,
    review_count: 6,
    source: "demo",
  },
  {
    place_id: "demo-velvet-hair-studio",
    name: "Velvet Hair Studio",
    address: "88 Alder Ave · Seattle, WA",
    city: "Seattle, WA",
    locality: "88 Alder Ave",
    category: "salon",
    rating: 4.9,
    review_count: 96,
    source: "demo",
  },
  {
    place_id: "demo-ironwood-fitness",
    name: "Ironwood Fitness",
    address: "29 Pine St · Denver, CO",
    city: "Denver, CO",
    locality: "29 Pine St",
    category: "gym",
    rating: 4.7,
    review_count: 184,
    source: "demo",
  },
  {
    place_id: "demo-cedar-page-books",
    name: "Cedar & Page Books",
    address: "504 Oak Blvd · Chicago, IL",
    city: "Chicago, IL",
    locality: "504 Oak Blvd",
    category: "retail",
    rating: 4.9,
    review_count: 118,
    source: "demo",
  },
];

interface SeedReviewTemplate {
  author: string;
  rating: number;
  text: string;
  sentiment: SentimentLabel;
  aspects: Array<{ topic: string; sentiment: SentimentLabel; quote?: string }>;
  quotes: string[];
  daysAgo: number;
  ownerReply?: string;
}

const CLINIC_REVIEWS: SeedReviewTemplate[] = [
  {
    author: "Hannah Lin",
    rating: 5,
    text: "Calmest studio I have ever visited. Everything was explained clearly before we started, and the front desk checked in without hovering.",
    sentiment: "positive",
    aspects: [
      { topic: "Clear communication", sentiment: "positive", quote: "Everything was explained clearly" },
      { topic: "Calm atmosphere", sentiment: "positive", quote: "Calmest studio I have ever visited" },
    ],
    quotes: ["Calmest studio I have ever visited. Everything was explained clearly before we started"],
    daysAgo: 2,
    ownerReply: "Thank you, Hannah. Making every visit feel calm and unhurried is our favorite compliment.",
  },
  {
    author: "Omar Nasser",
    rating: 5,
    text: "Came in nervous for a root canal and the numbing was genuinely gentle. Dr. Patel walked me through every step so I never felt rushed.",
    sentiment: "positive",
    aspects: [
      { topic: "Gentle care", sentiment: "positive", quote: "genuinely gentle" },
      { topic: "Clear communication", sentiment: "positive", quote: "walked me through every step" },
    ],
    quotes: ["Came in nervous for a root canal and the numbing was genuinely gentle"],
    daysAgo: 5,
  },
  {
    author: "Tess Bennett",
    rating: 5,
    text: "Felt completely at ease from the moment I walked through the door. Warm tea in the lobby, spotless rooms, and zero waiting room stress.",
    sentiment: "positive",
    aspects: [
      { topic: "Calm atmosphere", sentiment: "positive", quote: "zero waiting room stress" },
      { topic: "Clean studio", sentiment: "positive", quote: "spotless rooms" },
    ],
    quotes: ["Felt completely at ease from the moment I walked through the door"],
    daysAgo: 9,
  },
  {
    author: "Benito Morales",
    rating: 5,
    text: "Scheduling took two minutes online and they actually started right on time. Kindest hygienist I have met in Austin.",
    sentiment: "positive",
    aspects: [
      { topic: "On-time visits", sentiment: "positive", quote: "started right on time" },
      { topic: "Friendly staff", sentiment: "positive", quote: "Kindest hygienist" },
    ],
    quotes: ["Scheduling took two minutes online and they actually started right on time"],
    daysAgo: 14,
  },
  {
    author: "Rachel Cho",
    rating: 5,
    text: "Bright, peaceful space that does not feel sterile or intimidating. Appreciate the honest guidance without any pressure.",
    sentiment: "positive",
    aspects: [
      { topic: "Calm atmosphere", sentiment: "positive", quote: "Bright, peaceful space" },
      { topic: "Honest guidance", sentiment: "positive", quote: "honest guidance without any pressure" },
    ],
    quotes: ["Appreciate the honest guidance without any pressure"],
    daysAgo: 21,
  },
  {
    author: "Derek Vance",
    rating: 5,
    text: "Brought my dad in after a long gap between visits. The whole team made him feel respected and completely comfortable.",
    sentiment: "positive",
    aspects: [
      { topic: "Friendly staff", sentiment: "positive", quote: "made him feel respected" },
      { topic: "Gentle care", sentiment: "positive", quote: "completely comfortable" },
    ],
    quotes: ["The whole team made him feel respected and completely comfortable"],
    daysAgo: 28,
  },
];

const CAFE_REVIEWS: SeedReviewTemplate[] = [
  {
    author: "Maya Kapoor",
    rating: 5,
    text: "Best cardamom bun in the neighborhood. Worth the morning walk every Saturday, and the warm croissants come out right at 8am.",
    sentiment: "positive",
    aspects: [
      { topic: "Warm croissants", sentiment: "positive", quote: "warm croissants come out right at 8am" },
      { topic: "Pastries", sentiment: "positive", quote: "Best cardamom bun in the neighborhood" },
    ],
    quotes: ["Best cardamom bun in the neighborhood. Worth the morning walk every Saturday"],
    daysAgo: 1,
    ownerReply: "See you next Saturday, Maya! We'll save a warm one by the window.",
  },
  {
    author: "Samir Patel",
    rating: 5,
    text: "Warm croissants straight from the oven and zero attitude from the baristas. Easily my favorite spot to start the day.",
    sentiment: "positive",
    aspects: [
      { topic: "Warm croissants", sentiment: "positive", quote: "Warm croissants straight from the oven" },
      { topic: "Friendly staff", sentiment: "positive", quote: "zero attitude from the baristas" },
    ],
    quotes: ["Warm croissants straight from the oven and zero attitude from the baristas"],
    daysAgo: 2,
  },
  {
    author: "Elena Torres",
    rating: 3,
    text: "Loved the oat latte and friendly staff, though the country sourdough sold out before 11am on Sunday.",
    sentiment: "mixed",
    aspects: [
      { topic: "Friendly staff", sentiment: "positive", quote: "friendly staff" },
      { topic: "Coffee quality", sentiment: "positive", quote: "Loved the oat latte" },
      { topic: "Afternoon stock", sentiment: "negative", quote: "sourdough sold out before 11am" },
    ],
    quotes: ["Loved the oat latte and friendly staff"],
    daysAgo: 4,
  },
  {
    author: "David Reyes",
    rating: 2,
    text: "Pastries were great, but the Saturday line wait took 22 minutes and we couldn't find an open table near the counter.",
    sentiment: "negative",
    aspects: [
      { topic: "Warm croissants", sentiment: "positive", quote: "Pastries were great" },
      { topic: "Saturday line wait", sentiment: "negative", quote: "Saturday line wait took 22 minutes" },
    ],
    quotes: ["Pastries were great, but the Saturday line wait took 22 minutes"],
    daysAgo: 5,
    ownerReply: "Thanks for the honest note, David. We're adding a second espresso register on Saturdays to speed things up.",
  },
  {
    author: "Chloe Martin",
    rating: 5,
    text: "Flaky almond croissants and friendly staff who remembered my cortado order on day two. Cozy morning lighting too.",
    sentiment: "positive",
    aspects: [
      { topic: "Warm croissants", sentiment: "positive", quote: "Flaky almond croissants" },
      { topic: "Friendly staff", sentiment: "positive", quote: "remembered my cortado order on day two" },
    ],
    quotes: ["friendly staff who remembered my cortado order on day two"],
    daysAgo: 6,
  },
  {
    author: "Liam O'Connor",
    rating: 5,
    text: "Grabbed a box of warm croissants for our team meeting and everyone asked where they came from. Balanced espresso every time.",
    sentiment: "positive",
    aspects: [
      { topic: "Warm croissants", sentiment: "positive", quote: "box of warm croissants" },
      { topic: "Coffee quality", sentiment: "positive", quote: "Balanced espresso every time" },
    ],
    quotes: ["Grabbed a box of warm croissants for our team meeting"],
    daysAgo: 8,
  },
  {
    author: "Priya Nair",
    rating: 5,
    text: "The seasonal pear galette was unreal. Friendly staff behind the bar helped me pick a whole-bean bag to brew at home.",
    sentiment: "positive",
    aspects: [
      { topic: "Friendly staff", sentiment: "positive", quote: "Friendly staff behind the bar" },
      { topic: "Pastries", sentiment: "positive", quote: "seasonal pear galette was unreal" },
    ],
    quotes: ["Friendly staff behind the bar helped me pick a whole-bean bag"],
    daysAgo: 10,
  },
  {
    author: "Noah Brooks",
    rating: 4,
    text: "Really solid flat white and crisp warm croissants. Seating fills fast after 9am so I usually swing by earlier.",
    sentiment: "positive",
    aspects: [
      { topic: "Warm croissants", sentiment: "positive", quote: "crisp warm croissants" },
      { topic: "Coffee quality", sentiment: "positive", quote: "Really solid flat white" },
    ],
    quotes: ["Really solid flat white and crisp warm croissants"],
    daysAgo: 12,
  },
  {
    author: "Sofia Alvarez",
    rating: 5,
    text: "You can smell the butter and roasted coffee a block away. Every pastry feels crafted with care.",
    sentiment: "positive",
    aspects: [
      { topic: "Coffee quality", sentiment: "positive", quote: "roasted coffee" },
      { topic: "Pastries", sentiment: "positive", quote: "Every pastry feels crafted with care" },
    ],
    quotes: ["Every pastry feels crafted with care"],
    daysAgo: 13,
  },
  {
    author: "Marcus Grant",
    rating: 2,
    text: "Love the coffee, not a fan of the Saturday line wait stretching onto the sidewalk in the rain.",
    sentiment: "negative",
    aspects: [
      { topic: "Coffee quality", sentiment: "positive", quote: "Love the coffee" },
      { topic: "Saturday line wait", sentiment: "negative", quote: "Saturday line wait stretching onto the sidewalk" },
    ],
    quotes: ["Love the coffee, not a fan of the Saturday line wait"],
    daysAgo: 15,
  },
  {
    author: "Ava Kim",
    rating: 5,
    text: "Friendly staff, bright music, and the best rosemary focaccia on Maple Street. Always leave in a better mood.",
    sentiment: "positive",
    aspects: [
      { topic: "Friendly staff", sentiment: "positive", quote: "Friendly staff" },
      { topic: "Cozy vibe", sentiment: "positive", quote: "Always leave in a better mood" },
    ],
    quotes: ["Friendly staff, bright music, and the best rosemary focaccia on Maple Street"],
    daysAgo: 16,
  },
  {
    author: "Ethan Walsh",
    rating: 5,
    text: "Their cold brew has zero bitterness and the warm croissants are genuinely Paris-level flaky.",
    sentiment: "positive",
    aspects: [
      { topic: "Warm croissants", sentiment: "positive", quote: "warm croissants are genuinely Paris-level flaky" },
      { topic: "Coffee quality", sentiment: "positive", quote: "cold brew has zero bitterness" },
    ],
    quotes: ["warm croissants are genuinely Paris-level flaky"],
    daysAgo: 18,
  },
  {
    author: "Zara Ahmed",
    rating: 4,
    text: "Quiet weekday haven for catching up with a friend. Friendly staff even warmed up my pistachio bun without asking.",
    sentiment: "positive",
    aspects: [
      { topic: "Friendly staff", sentiment: "positive", quote: "Friendly staff even warmed up my pistachio bun" },
      { topic: "Cozy vibe", sentiment: "positive", quote: "Quiet weekday haven" },
    ],
    quotes: ["Friendly staff even warmed up my pistachio bun without asking"],
    daysAgo: 20,
  },
  {
    author: "Owen Harper",
    rating: 3,
    text: "Good espresso and clean counter, though seating is tight and the morning pickup shelf gets crowded around 9:30.",
    sentiment: "mixed",
    aspects: [
      { topic: "Coffee quality", sentiment: "positive", quote: "Good espresso" },
      { topic: "Saturday line wait", sentiment: "negative", quote: "pickup shelf gets crowded" },
    ],
    quotes: ["Good espresso and clean counter"],
    daysAgo: 22,
  },
  {
    author: "Grace Liu",
    rating: 5,
    text: "Picked up a loaf of seeded rye and two warm croissants. Crust had that perfect crackle when we sliced it at home.",
    sentiment: "positive",
    aspects: [
      { topic: "Warm croissants", sentiment: "positive", quote: "two warm croissants" },
      { topic: "Pastries", sentiment: "positive", quote: "perfect crackle" },
    ],
    quotes: ["Crust had that perfect crackle when we sliced it at home"],
    daysAgo: 25,
  },
  {
    author: "Daniel Foster",
    rating: 5,
    text: "Friendly staff greeted our dog with a smile outside and handed out an iced americano in under two minutes.",
    sentiment: "positive",
    aspects: [
      { topic: "Friendly staff", sentiment: "positive", quote: "Friendly staff greeted our dog" },
      { topic: "Coffee quality", sentiment: "positive", quote: "iced americano in under two minutes" },
    ],
    quotes: ["Friendly staff greeted our dog with a smile outside"],
    daysAgo: 27,
  },
  {
    author: "Nora Bell",
    rating: 5,
    text: "Every single bite feels thoughtful. Warm croissants and silky microfoam keep us coming back every weekend.",
    sentiment: "positive",
    aspects: [
      { topic: "Warm croissants", sentiment: "positive", quote: "Warm croissants" },
      { topic: "Coffee quality", sentiment: "positive", quote: "silky microfoam" },
    ],
    quotes: ["Warm croissants and silky microfoam keep us coming back every weekend"],
    daysAgo: 30,
  },
  {
    author: "Caleb Rivera",
    rating: 4,
    text: "Lovely neighborhood bakery with fair prices and great pour-overs. Worth timing your trip right when the second bake comes out.",
    sentiment: "positive",
    aspects: [
      { topic: "Coffee quality", sentiment: "positive", quote: "great pour-overs" },
      { topic: "Pastries", sentiment: "positive", quote: "second bake comes out" },
    ],
    quotes: ["Lovely neighborhood bakery with fair prices and great pour-overs"],
    daysAgo: 33,
  },
];

const SALON_REVIEWS: SeedReviewTemplate[] = [
  {
    author: "Nadia Park",
    rating: 5,
    text: "First salon that actually listened to what I asked for. Left feeling completely refreshed and my color accuracy is unreal.",
    sentiment: "positive",
    aspects: [
      { topic: "Color accuracy", sentiment: "positive", quote: "color accuracy is unreal" },
      { topic: "Stylist care", sentiment: "positive", quote: "actually listened to what I asked for" },
    ],
    quotes: ["First salon that actually listened to what I asked for. Left feeling completely refreshed"],
    daysAgo: 1,
  },
  {
    author: "Priya Mehta",
    rating: 5,
    text: "Natural balayage with incredible color accuracy that still looks effortless two months later.",
    sentiment: "positive",
    aspects: [
      { topic: "Color accuracy", sentiment: "positive", quote: "incredible color accuracy" },
      { topic: "Stylist care", sentiment: "positive", quote: "looks effortless" },
    ],
    quotes: ["Natural balayage with incredible color accuracy"],
    daysAgo: 3,
  },
  {
    author: "Jenna Ross",
    rating: 5,
    text: "Zero rush and super thoughtful stylist care I can actually recreate at home with a round brush.",
    sentiment: "positive",
    aspects: [
      { topic: "Stylist care", sentiment: "positive", quote: "super thoughtful stylist care" },
    ],
    quotes: ["Zero rush and super thoughtful stylist care"],
    daysAgo: 6,
  },
  {
    author: "Camille Laurent",
    rating: 3,
    text: "Love the cut and stylist care, though weekend booking fills up three weeks ahead.",
    sentiment: "mixed",
    aspects: [
      { topic: "Stylist care", sentiment: "positive", quote: "Love the cut and stylist care" },
      { topic: "Weekend booking", sentiment: "negative", quote: "weekend booking fills up three weeks ahead" },
    ],
    quotes: ["Love the cut and stylist care"],
    daysAgo: 9,
  },
  {
    author: "Hannah Gray",
    rating: 2,
    text: "Color came out nicely, but weekend booking was pushed back 25 minutes on Saturday afternoon.",
    sentiment: "negative",
    aspects: [
      { topic: "Color accuracy", sentiment: "positive", quote: "Color came out nicely" },
      { topic: "Weekend booking", sentiment: "negative", quote: "weekend booking was pushed back 25 minutes" },
    ],
    quotes: ["Color came out nicely, but weekend booking was pushed back"],
    daysAgo: 14,
  },
];

const GYM_REVIEWS: SeedReviewTemplate[] = [
  {
    author: "Rohan Sharma",
    rating: 5,
    text: "Spotless floors, great coaching quality, and zero ego during the 6am strength class.",
    sentiment: "positive",
    aspects: [
      { topic: "Coaching quality", sentiment: "positive", quote: "great coaching quality" },
      { topic: "Clean equipment", sentiment: "positive", quote: "Spotless floors" },
    ],
    quotes: ["Spotless floors, great coaching quality, and zero ego"],
    daysAgo: 1,
  },
  {
    author: "Talia Green",
    rating: 5,
    text: "Best community energy in Denver. Clean equipment everywhere and coaches remember every member's goals.",
    sentiment: "positive",
    aspects: [
      { topic: "Clean equipment", sentiment: "positive", quote: "Clean equipment everywhere" },
      { topic: "Coaching quality", sentiment: "positive", quote: "coaches remember every member's goals" },
    ],
    quotes: ["Best community energy in Denver"],
    daysAgo: 4,
  },
  {
    author: "Marcus Diaz",
    rating: 5,
    text: "Coaching quality helped me fix my squat form in two sessions without feeling intimidated.",
    sentiment: "positive",
    aspects: [
      { topic: "Coaching quality", sentiment: "positive", quote: "helped me fix my squat form" },
    ],
    quotes: ["Coaching quality helped me fix my squat form in two sessions"],
    daysAgo: 7,
  },
  {
    author: "Brianna Cole",
    rating: 3,
    text: "Great classes and clean equipment, though evening crowding between 5:30 and 7pm gets tight around the racks.",
    sentiment: "mixed",
    aspects: [
      { topic: "Clean equipment", sentiment: "positive", quote: "clean equipment" },
      { topic: "Evening crowding", sentiment: "negative", quote: "evening crowding between 5:30 and 7pm" },
    ],
    quotes: ["Great classes and clean equipment"],
    daysAgo: 11,
  },
  {
    author: "Devon Brooks",
    rating: 2,
    text: "Coaches are solid, yet evening crowding made it hard to finish a timed circuit on Tuesday.",
    sentiment: "negative",
    aspects: [
      { topic: "Coaching quality", sentiment: "positive", quote: "Coaches are solid" },
      { topic: "Evening crowding", sentiment: "negative", quote: "evening crowding made it hard to finish" },
    ],
    quotes: ["Coaches are solid, yet evening crowding made it hard to finish"],
    daysAgo: 15,
  },
];

const RETAIL_REVIEWS: SeedReviewTemplate[] = [
  {
    author: "Claire Dawson",
    rating: 5,
    text: "Every hand-written staff pick I have taken home has been an instant favorite. Warmest bookshop in Chicago.",
    sentiment: "positive",
    aspects: [
      { topic: "Staff picks", sentiment: "positive", quote: "hand-written staff pick" },
    ],
    quotes: ["Every hand-written staff pick I have taken home has been an instant favorite"],
    daysAgo: 1,
  },
  {
    author: "Arjun Verma",
    rating: 5,
    text: "The kind of neighborhood shop that makes you put your phone away. Staff picks never miss.",
    sentiment: "positive",
    aspects: [
      { topic: "Staff picks", sentiment: "positive", quote: "Staff picks never miss" },
    ],
    quotes: ["The kind of neighborhood shop that makes you put your phone away"],
    daysAgo: 4,
  },
  {
    author: "Nora Klein",
    rating: 5,
    text: "Complimentary kraft gift wrapping saved me ten minutes before a birthday dinner. Such thoughtful curation.",
    sentiment: "positive",
    aspects: [
      { topic: "Gift wrapping", sentiment: "positive", quote: "Complimentary kraft gift wrapping" },
    ],
    quotes: ["Complimentary kraft gift wrapping saved me ten minutes before a birthday dinner"],
    daysAgo: 7,
  },
  {
    author: "Julian Scott",
    rating: 3,
    text: "Lovely staff picks and calm aisles, though checkout speed slowed down during the Saturday author signing.",
    sentiment: "mixed",
    aspects: [
      { topic: "Staff picks", sentiment: "positive", quote: "Lovely staff picks" },
      { topic: "Checkout speed", sentiment: "negative", quote: "checkout speed slowed down" },
    ],
    quotes: ["Lovely staff picks and calm aisles"],
    daysAgo: 10,
  },
  {
    author: "Tessa Ward",
    rating: 2,
    text: "Wonderful book selection, but checkout speed was frustrating with only one register open on Sunday.",
    sentiment: "negative",
    aspects: [
      { topic: "Staff picks", sentiment: "positive", quote: "Wonderful book selection" },
      { topic: "Checkout speed", sentiment: "negative", quote: "checkout speed was frustrating" },
    ],
    quotes: ["Wonderful book selection, but checkout speed was frustrating"],
    daysAgo: 14,
  },
];

function expandCategoryTemplates(category: BusinessCategory, targetCount: number): SeedReviewTemplate[] {
  const base =
    category === "salon"
      ? SALON_REVIEWS
      : category === "gym"
        ? GYM_REVIEWS
        : category === "retail"
          ? RETAIL_REVIEWS
          : CAFE_REVIEWS;

  if (base.length >= targetCount) return base.slice(0, targetCount);

  const extraAuthors = [
    "Ava Bennett",
    "Mateo Cruz",
    "Leila Hassan",
    "Jordan Ellis",
    "Mina Sato",
    "Tyler Reed",
    "Sienna Brooks",
    "Lucas Meyer",
    "Amara Okafor",
    "Felix Wang",
    "Kira Novak",
    "Isaac Morales",
    "Ruby Chen",
  ];

  const expanded: SeedReviewTemplate[] = [...base];
  let idx = 0;
  while (expanded.length < targetCount) {
    const template = base[idx % 3]!;
    const author = extraAuthors[idx % extraAuthors.length] ?? `Guest ${idx + 1}`;
    expanded.push({
      ...template,
      author,
      daysAgo: 16 + idx * 2,
    });
    idx++;
  }
  return expanded;
}

export function buildDemoReviews(
  businessId: string,
  category: BusinessCategory,
  _placeName: string,
  lowVolume?: boolean,
): ReviewRecord[] {
  const isLowVol = category === "clinic" || lowVolume === true;
  const templates = isLowVol
    ? (category === "clinic" ? CLINIC_REVIEWS : expandCategoryTemplates(category, 6))
    : expandCategoryTemplates(category, 18);

  const now = Date.now();
  return templates.map((item, index) => {
    const reviewId = `${businessId}-rev-${index + 1}`;
    const publishedAt = new Date(now - item.daysAgo * 86_400_000).toISOString();
    const aspects: ReviewAspect[] = item.aspects.map((a) => {
      if (a.quote !== undefined) {
        return { topic: a.topic, sentiment: a.sentiment, quote: a.quote };
      }
      return { topic: a.topic, sentiment: a.sentiment };
    });

    const verifiedQuotes = verifyVerbatimQuotes(item.text, item.quotes);
    const analyzedAt = new Date(now - Math.max(0, item.daysAgo - 0.5) * 86_400_000).toISOString();

    return {
      id: reviewId,
      business_id: businessId,
      platform: "google",
      external_review_id: `demo-ext-${businessId}-${index + 1}`,
      author_name: item.author,
      author_photo_url: null,
      rating: item.rating,
      text: item.text,
      published_at: publishedAt,
      source_url: null,
      owner_reply: item.ownerReply ?? null,
      provider: "demo",
      analyzed_at: analyzedAt,
      analysis: {
        review_id: reviewId,
        sentiment: item.sentiment,
        aspects,
        verbatim_quotes: verifiedQuotes,
        language: "en",
        confidence: 0.94,
        model: "sayso-demo-v1",
        analyzed_at: analyzedAt,
      },
    };
  });
}

export function buildDemoWebSummary(
  businessId: string,
  place: Pick<Business, "name" | "category" | "city">,
): WebSummary {
  const fetchedAt = new Date().toISOString();

  if (place.category === "clinic") {
    return {
      id: `${businessId}-web-summary`,
      business_id: businessId,
      status: "no_mentions",
      summary: "No significant mentions found",
      snippets: [],
      source_urls: [],
      provider: "demo",
      fetched_at: fetchedAt,
    };
  }

  const cityLabel = place.city?.trim() || "the neighborhood";
  const slug = place.name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

  const descriptor =
    place.category === "salon"
      ? "natural color transformations and unhurried appointments"
      : place.category === "gym"
        ? "welcoming 6am strength classes and attentive coaching"
        : place.category === "retail"
          ? "hand-written staff picks and complimentary gift wrapping"
          : "warm morning pastries and reliable neighborhood espresso";

  const snippets = [
    {
      title: `Top local picks in ${cityLabel}: ${place.name}`,
      source: "Local Guide",
      snippet: `Readers consistently recommend ${place.name} for ${descriptor}, noting how approachable the team feels on first visits.`,
      url: `https://www.tripadvisor.com/Search?q=${encodeURIComponent(slug)}`,
    },
    {
      title: `${cityLabel} weekend favorites worth the trip`,
      source: "City Journal",
      snippet: `Editors highlighted ${place.name} among returning local favorites, with steady praise for quality and atmosphere.`,
      url: `https://www.yelp.com/search?find_desc=${encodeURIComponent(place.name)}`,
    },
  ];

  return {
    id: `${businessId}-web-summary`,
    business_id: businessId,
    status: "ready",
    summary: `Across independent guides in ${cityLabel}, ${place.name} is praised for ${descriptor}.`,
    snippets,
    source_urls: snippets.map((s) => s.url),
    provider: "demo",
    fetched_at: fetchedAt,
  };
}
