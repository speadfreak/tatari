/**
 * System 4 — Safety training library content.
 *
 * Real, generic construction-safety guidance written for Ethiopian site
 * conditions. No invented statistics, no guarantees ("completing a course
 * does not prevent accidents"). Amharic needs native review — tracked in
 * docs/I18N_REVIEW.md. Courses are seeded (sample flag OFF — this is real
 * reference content, not demo data) only when a super admin publishes them
 * or via the seed script behind SEED_DEMO_DATA=OFF rules (content only,
 * no user data).
 */

export type SafetyLessonSeed = {
  titleEn: string;
  titleAm: string;
  bodyEn: string;
  bodyAm: string;
};

export type SafetyCourseSeed = {
  slug: string;
  titleEn: string;
  titleAm: string;
  summaryEn: string;
  summaryAm: string;
  level: "BEGINNER" | "INTERMEDIATE" | "ADVANCED";
  minutes: number;
  lessons: SafetyLessonSeed[];
};

export const SAFETY_COURSES: SafetyCourseSeed[] = [
  {
    slug: "site-basics",
    titleEn: "Site safety basics",
    titleAm: "መሠረታዊ የሥራ ስፍራ ደህንነት",
    summaryEn:
      "The five habits that prevent most site injuries: head protection, foot protection, housekeeping, safe access, and speaking up.",
    summaryAm:
      "በሥራ ስፍራ ጉዳትን የሚከላከሉ አምስት ተለማማጅ ልምዶች፦ የራስ መከላከያ፣ የእግር መከላከያ፣ ንጹህ ስፍራ፣ ደህንነቱ የተጠበቀ መግቢያ እና መናገር።",
    level: "BEGINNER",
    minutes: 15,
    lessons: [
      {
        titleEn: "Why this matters",
        titleAm: "ለምን ይህ ጠቃሚ ነው",
        bodyEn:
          "Construction work carries real risks: falls, falling objects, sharp materials, electricity and dust. This course gives practical habits, not promises. Completing it does not make a site safe — safe sites come from daily practice by everyone, workers and employers together.",
        bodyAm:
          "የግንባታ ሥራ እውነተኛ አደጋዎች አሉት፦ መውደቅ፣ የሚወድቁ ነገሮች፣ ሹል ቁሳቁሶች፣ ኤሌክትሪክ እና አመድ። ይህ ኮርስ ተግባራዊ ልምዶችን ይሰጣል፣ ቃል አይገባም። ኮርሱን መጨረስ ሥራ ስፍራን አያስቀርም — ደህንነቱ የተጠበቀ ሥራ ስፍራ ከሁሉም የዕለት ተዕለት ተግባር ይመጣል።",
      },
      {
        titleEn: "Head, eyes and feet",
        titleAm: "ራስ፣ ዓይን እና እግር",
        bodyEn:
          "Wear a hard hat wherever anything can fall from above. Use eye protection when cutting, grinding or mixing. Wear closed, sturdy footwear — sandals are the fastest path to a foot injury on rebar and debris.",
        bodyAm:
          "ከላይ ነገር የሚወድቅበት ቦታ ሁሉ የራስ መከላከያ ይልበሱ። ማስተካከያ፣ መፍጠር ወይም ማቅለቅሎሽ ላይ የዓይን መከላከያ ይጠቀሙ። የተዘጋ ጠንካራ ጫማ ይልበሱ — ሻምታ በብረትና በቆሻሻ ላይ በተቻለ ፍጥነት የእግር ጉዳት ያደርሳል።",
      },
      {
        titleEn: "Housekeeping and access",
        titleAm: "ንጹህ ሥራ ስፍራ እና መግቢያ",
        bodyEn:
          "Keep walkways clear of cables, hoses and offcuts. Stack materials stably, never above shoulder height near edges. Use real ladders and scaffolding — never buckets or loose blocks.",
        bodyAm:
          "የመሄጃ መንገዶች ከገመድ፣ ከግምባሪ እና ከቁርጥራጭ ነገሮች ንጹህ ያድርጉ። ቁሳቁሶችን በተረጋገ ሁኔታ ይክማቹ — በጠርጊር ጠርዞች አጠገብ ከደረጃ ክብደት በላይ አትክማቹ። እውነተኛ መሰንጠቂያና ሰላላ ይጠቀሙ — በከርሰ ማንያ ወይም በዘላ ብሎክ ላይ አትውጡ።",
      },
      {
        titleEn: "Speak up",
        titleAm: "ተናገር",
        bodyEn:
          "If something looks dangerous, say so before work starts. On Tatari, use the 'I feel unsafe' option on Tatari Line or report an incident in the app. Emergencies are different: Tatari is not an emergency service — call 907 or your local emergency number first.",
        bodyAm:
          "አደገኛ የሚመስል ነገር ካየክ ከሥራው ከመጀመሩ በፊት ተናገር። በታታሪ ላይ 'ደህንነቴ አይጠበቅም' የሚለውን አማራጭ ወይም የአደጋ ሪፖርት በመተግበሪያው ይጠቀሙ። የድንገተን ጊዜ የተለየ ነው፦ ታታሪ የድንገተን አገልግሎት አይደለም — መጀመሪያ 907 ወይም የአካባቢዎን የድንገተን ቁጥር ይደውሉ።",
      },
    ],
  },
  {
    slug: "working-at-height",
    titleEn: "Working at height",
    titleAm: "ከከፍታ ላይ መሥራት",
    summaryEn: "Scaffolding, ladders, edges and openings — the rules that keep you alive when gravity is involved.",
    summaryAm: "ሰላላ፣ መሰንጠቂያ፣ ጠርጊር ጠርዞች እና ክፍት ቦታዎች — ግስበት ሲካተት ሕይወትን የሚጠብቁ ሕጎች።",
    level: "INTERMEDIATE",
    minutes: 20,
    lessons: [
      {
        titleEn: "Scaffolding checks",
        titleAm: "የሰላላ ፍተሻ",
        bodyEn:
          "Only climb scaffolding that is fully braced, on stable ground, with planks that rest fully on supports. If planks move, rails are missing or ties look loose — stop and report it. Someone must sign off assembly before use.",
        bodyAm:
          "የተሟላ ማገዣ ያለው፣ በተረጋገ መሬት ላይ ያለ፣ እና ሹምታዎቹ ሙሉ በሙሉ በመደጋዎች ላይ የሚያርፉ ሰላላ ብቻ ይውጡ። ሹምታዎች ከሚንቀሳቀሱ፣ በረንዳ ከሌለ ወይም ገመዶች ረዘም ላዘሙ — ቁመው ይንገሩ። ከመጠቀም በፊት ማንም ሰው ስብሰባውን መረጋገጥ አለበት።",
      },
      {
        titleEn: "Edges and openings",
        titleAm: "ጠርጊር ጠርዞች እና ክፍት ቦታዎች",
        bodyEn:
          "Every edge above 1.5 m needs a guardrail, barrier or collective protection. Cover or fence floor openings immediately — most fatal falls happen through uncovered openings, not off edges.",
        bodyAm:
          "ከ1.5 ሜትር በላይ ያለ እያንዳንዱ ጠርዝ በረንዳ፣ መሰናክል ወይም ጋራ መከላከያ ያስፈልገዋል። የእግር ክፍት ቦታዎችን ወዲያውኑ ይሸፋጉ ወይም ያግዱ — ሕይወት የሚያጣ መውደቅ ከጠርዝ ይልቅ በማይሸፈጉ ክፍት ቦታዎች ላይ ይከሰታል።",
      },
      {
        titleEn: "Ladders",
        titleAm: "መሰንጠቂያ",
        bodyEn:
          "Set ladders on firm ground at a 1:4 angle, extend 1 m above the landing point, and never stand on the top two rungs. Do not use a ladder for work that takes longer than 30 minutes — build a platform instead.",
        bodyAm:
          "መሰንጠቂያን በጠንካራ መሬት ላይ በ1:4 ማዕዘን ያቆሙ፣ ከማረፊያው ቦታ በላይ 1 ሜትር ያራዝሙ፣ እና ሁለቱን የላይኛዎቹ ደረጃዎች ላይ አትቆሙ። ከ30 ደቂቃ በላይ የሚፈጅ ሥራ ለመሥራት መሰንጠቂያ አትጠቀሙ — የሥራ መድረክ ይገነቡ።",
      },
    ],
  },
  {
    slug: "electrical-and-tools",
    titleEn: "Electrical work and power tools",
    titleAm: "ኤሌክትሪክ ሥራ እና የኃይል መሣሪያዎች",
    summaryEn: "Cables, generators, wet conditions and guards — the non-negotiables around electricity and rotating tools.",
    summaryAm: "ገመዶች፣ ጀነሬተሮች፣ እርጥብ ሁኔታዎች እና መከላከያዎች — ኤሌክትሪክና ሚስተራስ መሣሪያዎች ዙሪያ የማይሰሩ ሕጎች።",
    level: "INTERMEDIATE",
    minutes: 20,
    lessons: [
      {
        titleEn: "Cables and generators",
        titleAm: "ገመዶች እና ጀነሬተሮች",
        bodyEn:
          "Route cables overhead or along walls, never through water or across walkways. Generators belong outdoors with open airflow — never inside a room or shaft. Only qualified electricians open panels or connect supplies.",
        bodyAm:
          "ገመዶችን ከላይ ወይም በግድግዳ ዳር ያሂዱ — በውሃ ወይም በመሄጃ መንገድ ላይ በጭራሽ አታልፉ። ጀነሬተሮች ውጭ በክፍት አየር ውስጥ ይቆማሉ — በክፍል ወይም በጋሪንግ ውስጥ በጭራሽ አይቀመጡም። የተሰለጠጉ ኤሌክትሪሺያኖች ብቻ ናቸው ፓናል የሚከፍቱት።",
      },
      {
        titleEn: "Guards stay on",
        titleAm: "መከላከያዎች አይወገዱም",
        bodyEn:
          "Never remove a guard from a grinder, saw or mixer. Wear eye protection and gloves with rotating tools, and keep loose clothing away. Disconnect tools before changing blades or clearing jams.",
        bodyAm:
          "ከግራይንደር፣ ከሳው ወይም ከማቅለቅሎሽ መከላከያ አትወግድ። ከሚስተራስ መሣሪያዎች ጋር የዓይን መከላከያና ጓንት ይልበሱ፣ ዘላ ልብሶችን አቅራቢያ አትቀርብ። ቢላ ሲቀየር ወይም ማገጃ ሲደመጥ መሣሪያውን ከኃይል አስነቃኘው።",
      },
      {
        titleEn: "Wet conditions",
        titleAm: "እርጥብ ሁኔታዎች",
        bodyEn:
          "Water and electricity do not mix. Stop power tool work in heavy rain, dry hands and gloves before touching switches, and use earth-leakage protection when available.",
        bodyAm:
          "ውሃና ኤሌክትሪክ አይስማሙም። በከባድ ዝናብ ጊዜ የኃይል መሣሪያ ሥራ ያቁሙ፣ ከበርሊ መነካትዎ በፊት እጅና ጓንት ያድርቁ፣ እና የመሬት ክፍተት መከላከያ ሲኖር ይጠቀሙ።",
      },
    ],
  },
];

/** Bilingual briefing templates foremen can run at shift start. */
export type BriefingTemplateSeed = { titleEn: string; titleAm: string; items: { en: string; am: string }[] };

export const BRIEFING_TEMPLATES: BriefingTemplateSeed[] = [
  {
    titleEn: "Daily shift-start briefing",
    titleAm: "የዕለት ተዕለት የሥራ መጀመሪያ ማስታወሻ",
    items: [
      { en: "Today's main tasks and who does what", am: "የዛሬ ዋና ተግባራት እና ማን ምን እንደሚሠራ" },
      { en: "Hazards present today (weather, openings, live cables)", am: "ዛሬ የሚገኙ አደጋዎች (አየር፣ ክፍት ቦታዎች፣ ሕያው ገመድ)" },
      { en: "Protective equipment check (helmet, footwear, eyes)", am: "የመከላከያ መሣሪያ ፍተሻ (ሄልሜት፣ ጫማ፣ ዓይን)" },
      { en: "New workers introduced and paired with a buddy", am: "አዲስ ሰራተኞች ቀርበው ከጓደኛ ጋር ተያይዠዋል" },
      { en: "Emergency meeting point and who calls for help", am: "የድንገተን የመሰብሰቢያ ቦታ እና ማን እንደሚደውል" },
    ],
  },
  {
    titleEn: "Hot work (welding/cutting) briefing",
    titleAm: "የትኩስ ሥራ (ጥፍጥፍ/መቁረጥ) ማስታወሻ",
    items: [
      { en: "Flammables removed or covered within 10 m", am: "የሚቀጣጠሩ ነገሮች በ10 ሜትር ውስጥ ተነስተዋል ወይም ተሸፍነዋል" },
      { en: "Fire extinguisher or water bucket within reach", am: "የእሳት ማጥፊያ ወይም የውሃ ጣቢያ በእጅ ገደማ አለ" },
      { en: "Welder assigned a fire watch for 30 minutes after work", am: "ጠፍጣፊው ሥራው ከተጠናቀቀ በኋላ 30 ደቂቃ የእሳት መቆጣጠሪያ ተመድቧል" },
      { en: "Eye protection for everyone nearby", am: "ለአካባቢው ሁሉ የዓይን መከላከያ" },
    ],
  },
];

export const SAFETY_DISCLAIMER_EN =
  "Training content is general guidance, not a substitute for site-specific instruction. Completing a course does not guarantee safety, employment or insurance.";
export const SAFETY_DISCLAIMER_AM =
  "የሥልጠና ይዘት አጠቃላይ መመሪያ ነው፣ ለተወሰነ ሥራ ስፍራ ትክክለኛ መመሪያ አይሆንም። ኮርስ ማጠናቀቅ ደህንነትን፣ ሥራን ወይም የኢንሹራንስ ሽፋን አያረጋግጥም።";

export const INSURANCE_DISCLAIMER_EN =
  "Tatari does not provide insurance. Tatari refers you to independent insurance partners; any policy is sold and serviced by that partner, not by Tatari. Terms subject to legal review.";
export const INSURANCE_DISCLAIMER_AM =
  "ታታሪ የኢንሹራንስ አገልግሎት አያቀርብም። ታታሪ ወደ ነጻ የኢንሹራንስ አጋሮች ያጣቅላል፤ የማናቸውም ፖሊሲ በዚያ አጋር ይሸጣልና ያገለግላል፣ በታታሪ አይደለም። ውሎች የሕግ ግምገማ ይጠባባሉ።";
