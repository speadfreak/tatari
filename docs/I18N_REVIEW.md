# Amharic translation review queue

Strings below are live in the product but are **machine-assisted first drafts**
authored during the 2026-12 slogan/tagline upgrade. They follow correct
parallel construction with the English, but a native Amharic speaker must
confirm naturalness before public launch. Everything else in the dictionaries
was hand-translated earlier and is NOT listed here.

Status legend: `NEEDS REVIEW` → `OK (native)` after sign-off.

## 1. Hero rotating slogan words (`hero_slogans` setting, Super Admin editable)

The Amharic fragments are composed into the line **ችሎታዎ {word} ነው።**
("Your skill is your {word}."). Verify the possessive form reads naturally
for each word — the English side is always "Your skill is your {word}."

| # | EN | AM fragment | Full AM line | Status |
| --- | --- | --- | --- | --- |
| 1 | strength | ጥንካሬዎ | ችሎታዎ ጥንካሬዎ ነው። | NEEDS REVIEW (pre-existing tagline, trusted) |
| 2 | money | ገንዘብዎ | ችሎታዎ ገንዘብዎ ነው። | NEEDS REVIEW |
| 3 | treasure | ሀብትዎ | ችሎታዎ ሀብትዎ ነው። | NEEDS REVIEW (official tagline) |
| 4 | future | ወደፊትዎ | ችሎታዎ ወደፊትዎ ነው። | NEEDS REVIEW |
| 5 | pride | ኩራትዎ | ችሎታዎ ኩራትዎ ነው። | NEEDS REVIEW |
| 6 | freedom | ነፃነትዎ | ችሎታዎ ነፃነትዎ ነው። | NEEDS REVIEW |

Note: if a native reviewer prefers "your skill IS {word}" without the
possessive suffix for some words (e.g. ገንዘብ instead of ገንዘብዎ), edit the
fragment directly in Super Admin → Settings → Hero slogans — the field holds
the full surface form.

## 2. Section taglines (`section_taglines` setting, Super Admin editable)

| Audience | EN | AM | Status |
| --- | --- | --- | --- |
| Quick Jobs | Work that can't wait. | ስራ ሳይዘገይ። | NEEDS REVIEW |
| Workers | Free forever. Built for your hands. | ለሰራተኞች ሁልጊዜ ነፃ። | NEEDS REVIEW |
| Employers | The right hands, right when you need them. | ትክክለኛ ባለሙያ፣ በሚፈልጉት ጊዜ። | NEEDS REVIEW |
| Customers | Skilled pros, one tap away. | ባለሙያ በአንድ ንክኪ። | NEEDS REVIEW |
| Tatari Verified | Proof of skill. | የክህሎት ማረጋገጫ። | NEEDS REVIEW |
| Agents | Bring everyone in. | ሁሉንም እናስገባ። | NEEDS REVIEW |
| Investors & Partners | Infrastructure for skilled work in Ethiopia. | ለክህሎት ሥራ መሠረተ ልማት። | NEEDS REVIEW |

## 3. Official brand tagline

| EN | AM | Status |
| --- | --- | --- |
| Your skill is your treasure. | ችሎታዎ ሀብትዎ ነው። | NEEDS REVIEW (ships everywhere: footer, metadata, OG, PWA, emails, preloader) |

## Rules for reviewers

- Both languages always ship together — never replace one side alone.
- No guaranteed income, hiring or speed claims may be introduced in any edit.
- Fix strings in Super Admin → Settings (live immediately) AND mirror the fix
  in `src/lib/i18n/en.ts` + `am.ts` defaults, so fresh databases inherit it.
- After sign-off, flip the status column above to `OK (native)` with the
  reviewer's name and date.
