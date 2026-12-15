/**
 * Static taxonomy used by marketing pages and browse filters.
 * The same records are seeded into the database (source of truth
 * for the live marketplace). Amharic names are part of the seed.
 */

export type Taxon = { slug: string; en: string; am: string; icon: string };

export type CategoryDef = Taxon & { sub: Taxon[] };

export const CATEGORIES: CategoryDef[] = [
  {
    slug: "construction", en: "Construction and building", am: "ግንባታ እና ሕንፃ", icon: "HardHat",
    sub: [
      { slug: "masonry", en: "Masonry", am: "ጠረጴርነት", icon: "BrickWall" },
      { slug: "concrete", en: "Concrete works", am: "ኮንክሪት ሥራ", icon: "Layers" },
      { slug: "scaffolding", en: "Scaffolding", am: "ሰላላ", icon: "Blocks" },
      { slug: "helpers", en: "Construction helpers", am: "የግንባታ ረዳቶች", icon: "Users" },
    ],
  },
  {
    slug: "electrical", en: "Electrical and engineering", am: "ኤሌክትሪክ እና ምህንድስና", icon: "Zap",
    sub: [
      { slug: "residential-wiring", en: "Residential wiring", am: "የቤት ውስጥ ገመድ ሥራ", icon: "Cable" },
      { slug: "industrial-electrician", en: "Industrial electrician", am: "የፋብሪካ ኤሌክትሪሺያን", icon: "Factory" },
      { slug: "generator", en: "Generator technician", am: "የጀነሬተር ቴክኒሻን", icon: "PlugZap" },
    ],
  },
  {
    slug: "plumbing", en: "Plumbing and mechanical", am: "ቱቦላይንግ እና ሜካኒካል", icon: "Droplets",
    sub: [
      { slug: "pipe-fitting", en: "Pipe fitting", am: "የቱቦ ተከላ", icon: "Pipette" },
      { slug: "sanitary", en: "Sanitary installation", am: "የባኝኔት ተከላ", icon: "Bath" },
      { slug: "hvac", en: "HVAC technician", am: "የማቀዝቀዝ ሥራ", icon: "Wind" },
    ],
  },
  {
    slug: "carpentry", en: "Carpentry and furniture", am: "እንጨት ሥራ እና ዕቃ", icon: "Hammer",
    sub: [
      { slug: "furniture", en: "Furniture making", am: "የዕቃ ሥራ", icon: "Armchair" },
      { slug: "roofing", en: "Roof carpentry", am: "የጣሪያ እንጨት ሥራ", icon: "House" },
      { slug: "formwork", en: "Formwork", am: "ፎርምወርክ", icon: "Frame" },
    ],
  },
  {
    slug: "cleaning", en: "Cleaning and janitorial", am: "ጽዳት እና ጥገና", icon: "Sparkles",
    sub: [
      { slug: "house-cleaning", en: "House cleaning", am: "የቤት ጽዳት", icon: "Home" },
      { slug: "office-cleaning", en: "Office cleaning", am: "የቢሮ ጽዳት", icon: "Building2" },
      { slug: "post-construction", en: "Post-construction cleaning", am: "ድህረ-ግንባታ ጽዳት", icon: "Trash2" },
    ],
  },
  {
    slug: "agriculture", en: "Agriculture and farming", am: "ግብርና", icon: "Sprout",
    sub: [
      { slug: "farm-workers", en: "Farm workers", am: "የግብርና ሠራተኞች", icon: "Tractor" },
      { slug: "livestock", en: "Livestock care", am: "የእንስሳት እንክብካብ", icon: "Beef" },
      { slug: "harvest", en: "Harvest labor", am: "የአስረስ ሥራ", icon: "Wheat" },
    ],
  },
  {
    slug: "landscaping", en: "Landscaping and gardening", am: "አትክልት እና አሻጥሮት", icon: "Flower2",
    sub: [
      { slug: "gardeners", en: "Gardeners", am: "አትክልተኞች", icon: "Leaf" },
      { slug: "lawns", en: "Lawn care", am: "የሣር እንክብካብ", icon: "Scissors" },
    ],
  },
  {
    slug: "transport", en: "Transportation and logistics", am: "ትራንስፖርት እና ሎጂስቲክስ", icon: "Truck",
    sub: [
      { slug: "drivers", en: "Drivers", am: "ሹፌሮች", icon: "Car" },
      { slug: "loaders", en: "Loaders and movers", am: "ጫና ሠራተኞች", icon: "PackageOpen" },
      { slug: "couriers", en: "Couriers", am: "ኩሪየሮች", icon: "Bike" },
    ],
  },
  {
    slug: "automotive", en: "Automotive maintenance", am: "የመኪና ጥገና", icon: "CarFront",
    sub: [
      { slug: "mechanics", en: "Auto mechanics", am: "ሜካኒኮች", icon: "Wrench" },
      { slug: "tyres", en: "Tyre services", am: "የጎማ ሥራ", icon: "CircleDot" },
      { slug: "detailing", en: "Car washing and detailing", am: "የመኪና ማጠቢያ", icon: "Droplet" },
    ],
  },
  {
    slug: "hospitality", en: "Hospitality and domestic services", am: "እንግዳ ተቀባይነት እና የቤት አገልግሎት", icon: "UtensilsCrossed",
    sub: [
      { slug: "kitchen", en: "Kitchen staff", am: "የኩሽና ሠራተኞች", icon: "ChefHat" },
      { slug: "housekeeping", en: "Housekeeping", am: "የቤት አስተዳደር", icon: "BedDouble" },
      { slug: "childcare", en: "Childcare", am: "የሕፃናት እንክብካብ", icon: "Baby" },
    ],
  },
  {
    slug: "technology", en: "Technology and digital services", am: "ቴክኖሎጂ እና ዲጂታል አገልግሎት", icon: "MonitorSmartphone",
    sub: [
      { slug: "computer-repair", en: "Computer repair", am: "የኮምፒውተር ጥገና", icon: "Laptop" },
      { slug: "network", en: "Network installation", am: "የኔትወርክ ተከላ", icon: "Network" },
      { slug: "cctv", en: "CCTV installation", am: "የCCTV ተከላ", icon: "Camera" },
    ],
  },
  {
    slug: "painting", en: "Painting and decoration", am: "ቀለም ቅብ እና ማስጌጫ", icon: "Paintbrush",
    sub: [
      { slug: "interior-painting", en: "Interior painting", am: "የውስጥ ቀለም ቅብ", icon: "PaintRoller" },
      { slug: "exterior-painting", en: "Exterior painting", am: "የውጭ ቀለም ቅብ", icon: "Building" },
      { slug: "decoration", en: "Decoration", am: "ማስጌጣ", icon: "PartyPopper" },
    ],
  },
  {
    slug: "welding", en: "Welding and metalwork", am: "ሰርጅ እና ብረት ሥራ", icon: "Flame",
    sub: [
      { slug: "welders", en: "Welders", am: "ሰርጃንቶች", icon: "FlameKindling" },
      { slug: "gates", en: "Gates and railings", am: "በሮች እና አጥር", icon: "Fence" },
      { slug: "metal-furniture", en: "Metal furniture", am: "የብረት ዕቃ", icon: "DoorOpen" },
    ],
  },
  {
    slug: "installation", en: "Installation and maintenance", am: "ተከላ እና ጥገና", icon: "Settings",
    sub: [
      { slug: "solar", en: "Solar installation", am: "የፀሐይ ብርሃን ተከላ", icon: "Sun" },
      { slug: "appliances", en: "Appliance repair", am: "የቤት እቃ ጥገና", icon: "Refrigerator" },
      { slug: "tiles", en: "Tile installation", am: "የታይል ተከላ", icon: "Grid3x3" },
    ],
  },
  {
    slug: "general-labor", en: "General labor and temporary staffing", am: "አጠቃላይ ሥራ እና ጊዜያዊ ሠራተኛ", icon: "Users",
    sub: [
      { slug: "day-labor", en: "Day labor", am: "የቀን ጉልበት", icon: "Sunrise" },
      { slug: "event-staff", en: "Event staff", am: "የሥነ-ሥርዓት ሠራተኞች", icon: "Tent" },
      { slug: "warehouse", en: "Warehouse hands", am: "የጋርድሶብ ሠራተኞች", icon: "Warehouse" },
    ],
  },
];

/** Addis Ababa sub-cities (seeded as locations, used by filters). */
export const ADDIS_SUB_CITIES = [
  "Addis Ketema",
  "Akaky Kaliti",
  "Arada",
  "Bole",
  "Gullele",
  "Kirkos",
  "Kolfe Keranio",
  "Lideta",
  "Nifas Silk-Lafto",
  "Yeka",
  "Lemi Kura",
] as const;

export function categoryBySlug(slug: string) {
  return CATEGORIES.find((c) => c.slug === slug);
}

/**
 * Real trade skills per category (mirrored from the seed taxonomy — this
 * is the SINGLE source; prisma/seed.ts imports it so runtime matching and
 * seed data can never drift apart).
 */
export const SKILLS_BY_CATEGORY: Record<string, string[]> = {
  construction: ["Brick laying", "Concrete pouring", "Site preparation"],
  electrical: ["House wiring", "Circuit breakers", "Generator maintenance"],
  plumbing: ["Pipe fitting", "Leak repair", "Water pump service"],
  carpentry: ["Furniture making", "Door framing", "Formwork"],
  cleaning: ["Deep cleaning", "Office cleaning", "Post-construction cleaning"],
  agriculture: ["Field preparation", "Harvesting", "Livestock care"],
  landscaping: ["Garden design", "Lawn care", "Tree planting"],
  transport: ["Defensive driving", "Long-haul", "Loading and unloading"],
  automotive: ["Engine diagnostics", "Brake service", "Tyre fitting"],
  hospitality: ["Cooking", "Housekeeping", "Guest service"],
  technology: ["PC repair", "Network setup", "CCTV installation"],
  painting: ["Interior painting", "Exterior painting", "Plaster finishing"],
  welding: ["Arc welding", "Gate fabrication", "Metal repair"],
  installation: ["Solar panel setup", "Appliance repair", "Tiling"],
  "general-labor": ["Loading", "Digging", "Event setup"],
};

function slugify(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
}

/** Skill slugs that belong to a category slug. */
export function skillSlugsForCategory(categorySlug: string): string[] {
  return (SKILLS_BY_CATEGORY[categorySlug] ?? []).map(slugify);
}

/** Reverse: which category a skill slug belongs to (first match). */
export function categoryForSkillSlug(skillSlug: string): string | null {
  for (const [cat, skills] of Object.entries(SKILLS_BY_CATEGORY)) {
    if (skills.map(slugify).includes(skillSlug)) return cat;
  }
  return null;
}
