import type { EligibleProgram } from "@/types";

type OfflineProgram = EligibleProgram & {
  countries: string[];
  keywords: string[];
};

export const offlinePrograms: OfflineProgram[] = [
  {
    name: "General Food Assistance - Kenya",
    organization: "World Food Programme / local relief partners",
    countries: ["kenya"],
    keywords: ["displaced-idp", "refugee", "no income", "0-1", "6+", "national-id", "refugee-card"],
    description:
      "General food or cash-based assistance for food-insecure households in targeted counties, refugee camps, or emergency-affected communities.",
    how_to_access:
      "Ask at the nearest county relief office, WFP partner desk, refugee help desk, chief's office, or camp block leader.",
    contact: "Verify locally through WFP Kenya, county officials, or a registered NGO partner.",
  },
  {
    name: "Nutrition Support for Mothers and Children",
    organization: "UNICEF / Ministry of Health partners",
    countries: ["kenya", "uganda", "ethiopia", "somalia", "tanzania", "rwanda", "burundi", "south sudan"],
    keywords: ["pregnant", "children_under5", "yes", "0-1", "2", "birth-cert"],
    description:
      "Nutrition screening, counselling, and supplementary foods for pregnant or breastfeeding women and children under 5 who may be malnourished.",
    how_to_access:
      "Visit the nearest public health centre, clinic, nutrition screening point, or community health worker.",
    contact: "Ask for child nutrition, maternal nutrition, or supplementary feeding support at a local clinic.",
  },
  {
    name: "Refugee or IDP Food Distribution",
    organization: "UNHCR / WFP / camp coordination partners",
    countries: ["kenya", "uganda", "tanzania", "ethiopia", "somalia", "south sudan"],
    keywords: ["displaced-idp", "refugee", "refugee-card", "unhcr", "wfp", "camp", "settlement"],
    description:
      "Food rations or cash support for registered refugees, asylum seekers, or displaced households in camps and settlements.",
    how_to_access:
      "Go to the UNHCR, WFP, or camp information desk with any registration document or explain that you need registration help.",
    contact: "Verify through the camp information desk, settlement office, UNHCR partner, or community leader.",
  },
  {
    name: "Emergency Food Voucher or Relief Package",
    organization: "Red Cross / Red Crescent / local emergency partners",
    countries: ["kenya", "uganda", "ethiopia", "somalia", "tanzania", "rwanda", "burundi", "south sudan"],
    keywords: ["displaced-idp", "0-1", "none", "no income", "daily-wage", "single-parent"],
    description:
      "Short-term food vouchers or relief packages for households affected by drought, floods, conflict, displacement, or sudden loss of income.",
    how_to_access:
      "Report to the nearest Red Cross branch, local disaster office, community registration point, or trusted local NGO.",
    contact: "Check with a local Red Cross or Red Crescent branch, community leader, or district relief office.",
  },
  {
    name: "School Meals or Child Feeding Support",
    organization: "Ministry of Education / WFP / school partners",
    countries: ["kenya", "uganda", "ethiopia", "tanzania", "rwanda", "burundi", "south sudan"],
    keywords: ["children_under5", "yes", "4-5", "6+", "0-1", "2"],
    description:
      "Meal support through participating schools or child-focused community feeding programs in food-insecure areas.",
    how_to_access:
      "Ask the nearest public school, headteacher, local education office, or community child protection worker.",
    contact: "Verify through a local school, education office, or child-focused NGO.",
  },
  {
    name: "Community Food-for-Assets or Public Works Support",
    organization: "Government social protection offices / WFP partners",
    countries: ["ethiopia", "uganda", "kenya", "tanzania", "burundi", "rwanda"],
    keywords: ["farmer", "unemployed", "daily-wage", "under-30", "30-80", "national-id"],
    description:
      "Food or cash support linked to community work, land restoration, water projects, or other public works in targeted areas.",
    how_to_access:
      "Contact your local village, kebele, ward, sub-county, or district administration office about social protection registration.",
    contact: "Verify with your local administration office or social protection desk.",
  },
];

const countryAliases: Record<string, string[]> = {
  kenya: ["kenya", "kakuma", "dadaab", "turkana", "mandera", "wajir", "marsabit", "nairobi"],
  uganda: ["uganda", "karamoja", "bidi bidi", "nakivale", "kyangwali", "adjumani", "kampala"],
  ethiopia: ["ethiopia", "oromia", "somali region", "amhara", "tigray", "snnp", "addis"],
  somalia: ["somalia", "somali", "mogadishu", "bay", "bakool", "gedo", "shabelle"],
  tanzania: ["tanzania", "kigoma", "nyarugusu", "nduta", "mtendeli", "dar es salaam"],
  rwanda: ["rwanda", "kigali"],
  burundi: ["burundi", "kirundo", "muyinga", "ngozi"],
  "south sudan": ["south sudan", "juba"],
};

export function matchOfflinePrograms(answers: Record<string, string>): EligibleProgram[] {
  const answerText = Object.values(answers).join(" ").toLowerCase();
  const location = (answers.location || "").toLowerCase();

  return offlinePrograms
    .map((program) => {
      let score = 0;

      for (const country of program.countries) {
        const aliases = countryAliases[country] || [country];
        if (aliases.some((alias) => location.includes(alias))) {
          score += 35;
          break;
        }
      }

      for (const keyword of program.keywords) {
        if (answerText.includes(keyword.toLowerCase())) score += 12;
      }

      if (answers.meals_per_day === "0-1") score += 18;
      if (answers.income === "none" || answers.income === "under-30") score += 14;
      if (answers.household_size === "6+") score += 8;
      if (answers.documents === "none" && program.name.includes("Emergency")) score += 10;

      return { program, score };
    })
    .filter(({ score }) => score >= 18)
    .sort((a, b) => b.score - a.score)
    .slice(0, 5)
    .map(({ program }) => ({
      name: program.name,
      organization: program.organization,
      description: program.description,
      how_to_access: program.how_to_access,
      contact: program.contact,
    }));
}
