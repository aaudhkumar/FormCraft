import { db, eq } from "../index";
import {
  fieldOptions,
  formFields,
  formPages,
  formPublicStats,
  forms,
  users,
  type Form,
} from "../schema";

export type SeedForm = {
  id: string;
  slug: string;
  fields: Array<{ id: string; fieldKey: string; fieldType: string }>;
};

type ThemeMap = Record<string, { id: string }>;

type FieldSeed = {
  fieldKey: string;
  label: string;
  fieldType: string;
  fieldOrder: number;
  isRequired?: boolean;
  pageId?: string | null;
  pageOrder?: number;
  description?: string | null;
  placeholder?: string | null;
  validationRules?: Record<string, unknown>;
  uiConfig?: Record<string, unknown>;
  conditionalConfig?: Record<string, unknown>;
  options?: Array<{ label: string; value: string; optionOrder: number }>;
};

type PageSeed = {
  title: string;
  description?: string | null;
  pageOrder: number;
};

const FORMS: Array<{
  title: string;
  slug: string;
  description: string;
  visibility: "public" | "unlisted" | "private";
  themeSlug: string;
  isTemplate?: boolean;
  pages?: PageSeed[];
  fields: FieldSeed[];
}> = [
  {
    title: "Anime Fan Survey",
    slug: "anime-fan-survey",
    description: "Tell us about your favorite anime worlds.",
    visibility: "public",
    themeSlug: "studio-ghibli",
    fields: [
      {
        fieldKey: "name",
        label: "Your name",
        fieldType: "short_text",
        fieldOrder: 0,
        isRequired: true,
      },
      {
        fieldKey: "favorite_studio",
        label: "Favorite studio",
        fieldType: "single_select",
        fieldOrder: 1,
        options: [
          { label: "Ghibli", value: "ghibli", optionOrder: 0 },
          { label: "Trigger", value: "trigger", optionOrder: 1 },
          { label: "Madhouse", value: "madhouse", optionOrder: 2 },
        ],
      },
      { fieldKey: "rating", label: "Overall rating", fieldType: "rating", fieldOrder: 2 },
      { fieldKey: "comments", label: "Comments", fieldType: "long_text", fieldOrder: 3 },
    ],
  },
  {
    title: "Startup Feedback",
    slug: "startup-feedback",
    description: "Share feedback on our early product concept.",
    visibility: "public",
    themeSlug: "cyberpunk",
    pages: [
      { title: "About you", description: "Quick context", pageOrder: 0 },
      { title: "Feedback", description: "Your honest thoughts", pageOrder: 1 },
    ],
    fields: [
      {
        fieldKey: "role",
        label: "Your role",
        fieldType: "single_select",
        fieldOrder: 0,
        pageId: null,
        options: [
          { label: "Founder", value: "founder", optionOrder: 0 },
          { label: "Engineer", value: "engineer", optionOrder: 1 },
          { label: "Designer", value: "designer", optionOrder: 2 },
        ],
      },
      {
        fieldKey: "team_size",
        label: "Team size",
        fieldType: "number",
        fieldOrder: 1,
        pageId: null,
      },
      {
        fieldKey: "pain_point",
        label: "Biggest pain point",
        fieldType: "long_text",
        fieldOrder: 2,
        pageId: null,
      },
      {
        fieldKey: "recommend",
        label: "Would you recommend?",
        fieldType: "single_select",
        fieldOrder: 3,
        pageId: null,
        options: [
          { label: "Definitely", value: "definitely", optionOrder: 0 },
          { label: "Maybe", value: "maybe", optionOrder: 1 },
          { label: "Not yet", value: "not_yet", optionOrder: 2 },
        ],
      },
    ],
  },
  {
    title: "XP Nostalgia Quiz",
    slug: "xp-nostalgia-quiz",
    description: "A quick trip down memory lane.",
    visibility: "public",
    themeSlug: "windows-xp",
    fields: [
      {
        fieldKey: "used_xp",
        label: "Did you use Windows XP?",
        fieldType: "single_select",
        fieldOrder: 0,
        options: [
          { label: "Yes", value: "yes", optionOrder: 0 },
          { label: "No", value: "no", optionOrder: 1 },
        ],
      },
      {
        fieldKey: "favorite_feature",
        label: "Favorite feature",
        fieldType: "single_select",
        fieldOrder: 1,
        options: [
          { label: "Bliss wallpaper", value: "bliss", optionOrder: 0 },
          { label: "Start menu", value: "start_menu", optionOrder: 1 },
          { label: "Sound effects", value: "sounds", optionOrder: 2 },
        ],
      },
      { fieldKey: "years_used", label: "Years used", fieldType: "number", fieldOrder: 2 },
      { fieldKey: "email", label: "Email (optional)", fieldType: "email", fieldOrder: 3 },
    ],
  },
  {
    title: "Community RSVP Template",
    slug: "community-rsvp-template",
    description: "Template: RSVP form for community events.",
    visibility: "unlisted",
    themeSlug: "studio-ghibli",
    isTemplate: true,
    fields: [
      {
        fieldKey: "full_name",
        label: "Full name",
        fieldType: "short_text",
        fieldOrder: 0,
        isRequired: true,
      },
      { fieldKey: "email", label: "Email", fieldType: "email", fieldOrder: 1, isRequired: true },
      {
        fieldKey: "attendance",
        label: "Will you attend?",
        fieldType: "single_select",
        fieldOrder: 2,
        options: [
          { label: "Yes", value: "yes", optionOrder: 0 },
          { label: "Maybe", value: "maybe", optionOrder: 1 },
          { label: "No", value: "no", optionOrder: 2 },
        ],
      },
    ],
  },
  {
    title: "Product Roadmap Vote",
    slug: "product-roadmap-vote",
    description: "Vote on the next features you want to see.",
    visibility: "public",
    themeSlug: "citrus-pop",
    pages: [
      { title: "Basics", description: "Quick info", pageOrder: 0 },
      { title: "Priorities", description: "Rank your must-haves", pageOrder: 1 },
    ],
    fields: [
      {
        fieldKey: "name",
        label: "Your name",
        fieldType: "short_text",
        fieldOrder: 0,
      },
      {
        fieldKey: "role",
        label: "Your role",
        fieldType: "single_select",
        fieldOrder: 1,
        options: [
          { label: "Founder", value: "founder", optionOrder: 0 },
          { label: "PM", value: "pm", optionOrder: 1 },
          { label: "Designer", value: "designer", optionOrder: 2 },
        ],
      },
      {
        fieldKey: "top_feature",
        label: "Top feature",
        fieldType: "single_select",
        fieldOrder: 2,
        options: [
          { label: "AI summaries", value: "ai_summaries", optionOrder: 0 },
          { label: "Workflow automations", value: "automations", optionOrder: 1 },
          { label: "Custom branding", value: "branding", optionOrder: 2 },
        ],
      },
      {
        fieldKey: "priority_rank",
        label: "Priority rank",
        fieldType: "rating",
        fieldOrder: 3,
      },
      {
        fieldKey: "notes",
        label: "Additional notes",
        fieldType: "long_text",
        fieldOrder: 4,
      },
    ],
  },
  {
    title: "Customer Success Check-in",
    slug: "customer-success-checkin",
    description: "Quarterly health survey for key accounts.",
    visibility: "private",
    themeSlug: "arctic-midnight",
    fields: [
      {
        fieldKey: "company_name",
        label: "Company name",
        fieldType: "short_text",
        fieldOrder: 0,
        isRequired: true,
      },
      {
        fieldKey: "contact_email",
        label: "Primary contact email",
        fieldType: "email",
        fieldOrder: 1,
        isRequired: true,
      },
      {
        fieldKey: "nps",
        label: "Likelihood to recommend",
        fieldType: "rating",
        fieldOrder: 2,
      },
      {
        fieldKey: "value_metric",
        label: "Primary value metric",
        fieldType: "single_select",
        fieldOrder: 3,
        options: [
          { label: "Time saved", value: "time_saved", optionOrder: 0 },
          { label: "Revenue", value: "revenue", optionOrder: 1 },
          { label: "Quality", value: "quality", optionOrder: 2 },
        ],
      },
      {
        fieldKey: "notes",
        label: "What should we improve?",
        fieldType: "long_text",
        fieldOrder: 4,
      },
    ],
  },
  {
    title: "Event Speaker Application",
    slug: "event-speaker-application",
    description: "Apply to speak at our annual summit.",
    visibility: "public",
    themeSlug: "desert-atlas",
    pages: [
      { title: "Speaker", description: "About you", pageOrder: 0 },
      { title: "Talk", description: "Your session", pageOrder: 1 },
    ],
    fields: [
      {
        fieldKey: "full_name",
        label: "Full name",
        fieldType: "short_text",
        fieldOrder: 0,
      },
      {
        fieldKey: "email",
        label: "Email",
        fieldType: "email",
        fieldOrder: 1,
      },
      {
        fieldKey: "company",
        label: "Company",
        fieldType: "short_text",
        fieldOrder: 2,
      },
      {
        fieldKey: "talk_title",
        label: "Talk title",
        fieldType: "short_text",
        fieldOrder: 3,
      },
      {
        fieldKey: "track",
        label: "Track",
        fieldType: "single_select",
        fieldOrder: 4,
        options: [
          { label: "Product", value: "product", optionOrder: 0 },
          { label: "Design", value: "design", optionOrder: 1 },
          { label: "Engineering", value: "engineering", optionOrder: 2 },
        ],
      },
      {
        fieldKey: "abstract",
        label: "Session abstract",
        fieldType: "long_text",
        fieldOrder: 5,
      },
    ],
  },
  {
    title: "Daily Traffic Pulse",
    slug: "daily-traffic-pulse",
    description: "Track daily inbound demand and signup momentum.",
    visibility: "private",
    themeSlug: "arctic-midnight",
    fields: [
      {
        fieldKey: "traffic_source",
        label: "Top traffic source",
        fieldType: "single_select",
        fieldOrder: 0,
        options: [
          { label: "Organic", value: "organic", optionOrder: 0 },
          { label: "Paid", value: "paid", optionOrder: 1 },
          { label: "Social", value: "social", optionOrder: 2 },
        ],
      },
      {
        fieldKey: "visits",
        label: "Visits",
        fieldType: "number",
        fieldOrder: 1,
      },
      {
        fieldKey: "signups",
        label: "Signups",
        fieldType: "number",
        fieldOrder: 2,
      },
      {
        fieldKey: "sentiment",
        label: "Daily sentiment",
        fieldType: "rating",
        fieldOrder: 3,
      },
      {
        fieldKey: "notes",
        label: "Notes",
        fieldType: "long_text",
        fieldOrder: 4,
      },
    ],
  },
  {
    title: "Ultimate Creator Feedback Form",
    slug: "ultimate-creator-feedback",
    description:
      "Discover the full capabilities of FormCraft with this multi-step high-fidelity form.",
    visibility: "public",
    themeSlug: "minimal-dark",
    pages: [
      { title: "Welcome & Identity", description: "Let's start with your profile.", pageOrder: 0 },
      { title: "Platform Experience", description: "Tell us about your background.", pageOrder: 1 },
      { title: "Design & Coding Deepdive", description: "Show us your style.", pageOrder: 2 },
      { title: "Review & Rating", description: "Help us improve.", pageOrder: 3 },
    ],
    fields: [
      {
        fieldKey: "welcome_heading",
        label: "Welcome to the Premium FormCraft Experience",
        fieldType: "heading",
        fieldOrder: 0,
        pageOrder: 0,
      },
      {
        fieldKey: "welcome_desc",
        label:
          "Experience silky-smooth page transitions, 0 layout shift, and advanced conditional logic gates.",
        fieldType: "description",
        fieldOrder: 1,
        pageOrder: 0,
      },
      {
        fieldKey: "full_name",
        label: "What is your full name?",
        fieldType: "short_text",
        fieldOrder: 2,
        pageOrder: 0,
        isRequired: true,
        placeholder: "e.g. John Doe",
      },
      {
        fieldKey: "email_address",
        label: "Your work email address",
        fieldType: "email",
        fieldOrder: 3,
        pageOrder: 0,
        isRequired: true,
        placeholder: "you@company.com",
      },
      {
        fieldKey: "discipline_divider",
        label: "",
        fieldType: "divider",
        fieldOrder: 4,
        pageOrder: 0,
      },
      {
        fieldKey: "experience",
        label: "Select your primary engineering or creative discipline",
        fieldType: "single_select",
        fieldOrder: 5,
        pageOrder: 0,
        isRequired: true,
        options: [
          { label: "Software Engineering", value: "engineering", optionOrder: 0 },
          { label: "UI/UX Design", value: "design", optionOrder: 1 },
          { label: "Product Management", value: "management", optionOrder: 2 },
        ],
      },
      {
        fieldKey: "primary_language",
        label: "What is your favorite programming language?",
        fieldType: "single_select",
        fieldOrder: 6,
        pageOrder: 1,
        isRequired: true,
        conditionalConfig: {
          showIf: {
            sourceFieldId: "experience",
            operator: "equals",
            value: "engineering",
          },
        },
        options: [
          { label: "TypeScript", value: "typescript", optionOrder: 0 },
          { label: "Rust", value: "rust", optionOrder: 1 },
          { label: "Go", value: "go", optionOrder: 2 },
        ],
      },
      {
        fieldKey: "favorite_design_tool",
        label: "What is your primary design software?",
        fieldType: "single_select",
        fieldOrder: 7,
        pageOrder: 1,
        isRequired: true,
        conditionalConfig: {
          showIf: {
            sourceFieldId: "experience",
            operator: "equals",
            value: "design",
          },
        },
        options: [
          { label: "Figma", value: "figma", optionOrder: 0 },
          { label: "Adobe Creative Cloud", value: "adobe", optionOrder: 1 },
          { label: "Framer", value: "framer", optionOrder: 2 },
        ],
      },
      {
        fieldKey: "features_used",
        label: "Which features have you explored?",
        fieldType: "multi_select",
        fieldOrder: 8,
        pageOrder: 2,
        options: [
          { label: "High-Performance Autosaving", value: "autosave", optionOrder: 0 },
          { label: "Immersive Premium Themes", value: "themes", optionOrder: 1 },
          { label: "Fixed-Sidebar Layouts", value: "sidebars", optionOrder: 2 },
          { label: "No-Jitter Caret Focus", value: "no_jitter", optionOrder: 3 },
        ],
      },
      {
        fieldKey: "years_experience",
        label: "How many years of industry experience do you have?",
        fieldType: "number",
        fieldOrder: 9,
        pageOrder: 2,
        placeholder: "e.g. 5",
        validationRules: {
          min: 0,
          max: 60,
        },
      },
      {
        fieldKey: "platform_rating",
        label: "Rate your overall builder experience",
        fieldType: "rating",
        fieldOrder: 10,
        pageOrder: 3,
        validationRules: {
          ratingScale: 10,
        },
      },
      {
        fieldKey: "additional_feedback",
        label: "Any final thoughts for our engineering team?",
        fieldType: "long_text",
        fieldOrder: 11,
        pageOrder: 3,
        placeholder: "Type your thoughts here...",
        validationRules: {
          maxLength: 1000,
        },
      },
    ],
  },
  {
    title: "Client Onboarding Brief",
    slug: "client-onboarding-brief",
    description: "Template: Professional and aesthetic client onboarding brief.",
    visibility: "unlisted",
    themeSlug: "arctic-midnight",
    isTemplate: true,
    pages: [
      { title: "Company Profile", description: "Quick contact details.", pageOrder: 0 },
      { title: "Brand Direction", description: "Aesthetic preferences.", pageOrder: 1 },
      { title: "Budget & Scope", description: "Resource estimations.", pageOrder: 2 },
    ],
    fields: [
      {
        fieldKey: "company_name",
        label: "What is your company or project name?",
        fieldType: "short_text",
        fieldOrder: 0,
        pageOrder: 0,
        isRequired: true,
      },
      {
        fieldKey: "contact_person",
        label: "Primary Contact Person",
        fieldType: "short_text",
        fieldOrder: 1,
        pageOrder: 0,
        isRequired: true,
      },
      {
        fieldKey: "launch_date",
        label: "What is your target launch date?",
        fieldType: "short_text",
        fieldOrder: 2,
        pageOrder: 1,
        isRequired: true,
      },
      {
        fieldKey: "design_direction",
        label: "Which aesthetic style represents your brand?",
        fieldType: "single_select",
        fieldOrder: 3,
        pageOrder: 1,
        isRequired: true,
        options: [
          { label: "Clean & Minimalist", value: "minimalist", optionOrder: 0 },
          { label: "Bold & Editorial", value: "editorial", optionOrder: 1 },
          { label: "High-Energy & Vibrant", value: "vibrant", optionOrder: 2 },
          { label: "Retro & Nostalgic", value: "retro", optionOrder: 3 },
        ],
      },
      {
        fieldKey: "budget",
        label: "What is your estimated budget tier?",
        fieldType: "single_select",
        fieldOrder: 4,
        pageOrder: 2,
        isRequired: true,
        options: [
          { label: "$5,000 - $10,000", value: "tier_1", optionOrder: 0 },
          { label: "$10,000 - $25,000", value: "tier_2", optionOrder: 1 },
          { label: "$25,000 - $50,000+", value: "tier_3", optionOrder: 2 },
        ],
      },
      {
        fieldKey: "creative_notes",
        label: "Any creative direction, constraints, or notes?",
        fieldType: "long_text",
        fieldOrder: 5,
        pageOrder: 2,
      },
    ],
  },
  {
    title: "Career Application Portal",
    slug: "career-application-portal",
    description: "Template: Immersive candidate details and role intake.",
    visibility: "unlisted",
    themeSlug: "pastel-dreams",
    isTemplate: true,
    pages: [
      { title: "Personal Details", description: "Contact credentials.", pageOrder: 0 },
      { title: "Professional Profile", description: "Candidate track.", pageOrder: 1 },
      { title: "Cover Letter", description: "Motivation brief.", pageOrder: 2 },
    ],
    fields: [
      {
        fieldKey: "full_name",
        label: "Your Full Name",
        fieldType: "short_text",
        fieldOrder: 0,
        pageOrder: 0,
        isRequired: true,
      },
      {
        fieldKey: "email_address",
        label: "Your Contact Email",
        fieldType: "email",
        fieldOrder: 1,
        pageOrder: 0,
        isRequired: true,
      },
      {
        fieldKey: "target_position",
        label: "Which role are you applying for?",
        fieldType: "single_select",
        fieldOrder: 2,
        pageOrder: 1,
        isRequired: true,
        options: [
          { label: "Product Designer", value: "designer", optionOrder: 0 },
          { label: "Software Engineer", value: "engineer", optionOrder: 1 },
          { label: "Product Manager", value: "pm", optionOrder: 2 },
          { label: "Growth Marketer", value: "marketer", optionOrder: 3 },
        ],
      },
      {
        fieldKey: "portfolio_url",
        label: "Portfolio or Resume Link",
        fieldType: "short_text",
        fieldOrder: 3,
        pageOrder: 1,
        isRequired: true,
        placeholder: "https://yourwebsite.com",
      },
      {
        fieldKey: "motivation",
        label: "Why do you want to join our creative studio?",
        fieldType: "long_text",
        fieldOrder: 4,
        pageOrder: 2,
        isRequired: true,
      },
    ],
  },
  {
    title: "Product Feedback & CSAT",
    slug: "product-feedback-csat",
    description: "Template: Quick conversion survey for product satisfaction.",
    visibility: "unlisted",
    themeSlug: "citrus-pop",
    isTemplate: true,
    pages: [
      { title: "Overall Rating", description: "Satisfaction metrics.", pageOrder: 0 },
      { title: "Deep Dive", description: "Features audit.", pageOrder: 1 },
    ],
    fields: [
      {
        fieldKey: "experience_rating",
        label: "How would you rate your product experience?",
        fieldType: "rating",
        fieldOrder: 0,
        pageOrder: 0,
        isRequired: true,
      },
      {
        fieldKey: "primary_usage",
        label: "How do you primarily use the platform?",
        fieldType: "single_select",
        fieldOrder: 1,
        pageOrder: 0,
        isRequired: true,
        options: [
          { label: "Personal projects", value: "personal", optionOrder: 0 },
          { label: "Collaborative team workspace", value: "team", optionOrder: 1 },
          { label: "Enterprise operations", value: "enterprise", optionOrder: 2 },
        ],
      },
      {
        fieldKey: "favorite_features",
        label: "Which features deliver the most value?",
        fieldType: "multi_select",
        fieldOrder: 2,
        pageOrder: 1,
        options: [
          { label: "Real-time Analytics", value: "analytics", optionOrder: 0 },
          { label: "AI Form Generator", value: "ai", optionOrder: 1 },
          { label: "Premium Theme Engine", value: "themes", optionOrder: 2 },
          { label: "Advanced Branching Logic", value: "logic", optionOrder: 3 },
        ],
      },
      {
        fieldKey: "constructive_feedback",
        label: "What is one thing we could improve to make the product better?",
        fieldType: "long_text",
        fieldOrder: 3,
        pageOrder: 1,
        placeholder: "Your feedback...",
      },
    ],
  },
  {
    title: "Cozy Café Franchise Inquiry",
    slug: "cafe-franchise-inquiry",
    description: "Template: Inquiry form for café franchise candidates.",
    visibility: "unlisted",
    themeSlug: "cozy-forest",
    isTemplate: true,
    pages: [
      { title: "Candidate Background", description: "Operator profiling.", pageOrder: 0 },
      { title: "Business & Capital", description: "Financial liquidity.", pageOrder: 1 },
      { title: "Café Vision", description: "Aesthetic alignment.", pageOrder: 2 },
    ],
    fields: [
      {
        fieldKey: "franchise_applicant",
        label: "Full Name of Applicant",
        fieldType: "short_text",
        fieldOrder: 0,
        pageOrder: 0,
        isRequired: true,
      },
      {
        fieldKey: "target_location",
        label: "What target city or region operating zone?",
        fieldType: "short_text",
        fieldOrder: 1,
        pageOrder: 0,
        isRequired: true,
      },
      {
        fieldKey: "liquidity",
        label: "What is your estimated liquid capital?",
        fieldType: "single_select",
        fieldOrder: 2,
        pageOrder: 1,
        isRequired: true,
        options: [
          { label: "Less than $100,000", value: "tier_1", optionOrder: 0 },
          { label: "$100,000 - $250,000", value: "tier_2", optionOrder: 1 },
          { label: "$250,000 - $500,000", value: "tier_3", optionOrder: 2 },
          { label: "More than $500,000", value: "tier_4", optionOrder: 3 },
        ],
      },
      {
        fieldKey: "franchise_timeline",
        label: "What is your target launch timeline?",
        fieldType: "single_select",
        fieldOrder: 3,
        pageOrder: 1,
        isRequired: true,
        options: [
          { label: "Within 3 months", value: "immediate", optionOrder: 0 },
          { label: "3 to 6 months", value: "mid_term", optionOrder: 1 },
          { label: "6 to 12 months", value: "long_term", optionOrder: 2 },
        ],
      },
      {
        fieldKey: "cafe_vision",
        label: "Why are you passionate about building a cafe aligned with our cozy aesthetic?",
        fieldType: "long_text",
        fieldOrder: 4,
        pageOrder: 2,
      },
    ],
  },
];


export async function seedForms(
  ownerId: string,
  themes: ThemeMap,
): Promise<Record<string, SeedForm>> {
  const results: Record<string, SeedForm> = {};

  for (const entry of FORMS) {
    let form: Form | undefined;
    const [existing] = await db.select().from(forms).where(eq(forms.slug, entry.slug));
    if (existing) {
      form = existing;
    } else {
      const specialOwnerEmail = {
        "ultimate-creator-feedback": "demo@demo.com",
        "daily-traffic-pulse": "demo@demo.com",
      }[entry.slug];

      const targetOwnerId = specialOwnerEmail
        ? ((await db.select().from(users).where(eq(users.email, specialOwnerEmail)))[0]?.id ??
          ownerId)
        : ownerId;

      const [created] = await db
        .insert(forms)
        .values({
          ownerId: targetOwnerId,
          title: entry.title,
          description: entry.description,
          slug: entry.slug,
          status: "published",
          visibility: entry.visibility,
          themeId: themes[entry.themeSlug]?.id ?? null,
          isTemplate: entry.isTemplate ?? false,
          publishedAt: new Date(),
        })
        .returning();
      if (!created) {
        throw new Error(`Failed to create form ${entry.slug}`);
      }
      form = created;
    }

    // Clear out old structure to guarantee fresh sync of advanced configs & conditional logic rules!
    await db.delete(formPages).where(eq(formPages.formId, form.id));
    await db.delete(formFields).where(eq(formFields.formId, form.id));

    const pages = entry.pages ?? [{ title: "Main", description: null, pageOrder: 0 }];
    const pageIdMap = new Map<number, string>();

    for (const page of pages) {
      const [createdPage] = await db
        .insert(formPages)
        .values({
          formId: form.id,
          title: page.title,
          description: page.description ?? null,
          pageOrder: page.pageOrder,
        })
        .returning();
      if (createdPage) pageIdMap.set(page.pageOrder, createdPage.id);
    }

    const existingFields = await db.select().from(formFields).where(eq(formFields.formId, form.id));
    if (existingFields.length === 0) {
      for (const field of entry.fields) {
        const pageId =
          typeof field.pageOrder === "number"
            ? (pageIdMap.get(field.pageOrder) ?? null)
            : (field.pageId ?? pageIdMap.get(0) ?? null);
        const [createdField] = await db
          .insert(formFields)
          .values({
            formId: form.id,
            pageId,
            fieldKey: field.fieldKey,
            label: field.label,
            description: field.description ?? null,
            placeholder: field.placeholder ?? null,
            fieldType: field.fieldType as any,
            fieldOrder: field.fieldOrder,
            isRequired: field.isRequired ?? false,
            validationRules: field.validationRules ?? {},
            uiConfig: field.uiConfig ?? {},
            conditionalConfig: field.conditionalConfig ?? {},
          })
          .returning();

        if (createdField && field.options?.length) {
          await db.insert(fieldOptions).values(
            field.options.map((option) => ({
              fieldId: createdField.id,
              label: option.label,
              value: option.value,
              optionOrder: option.optionOrder,
            })),
          );
        }
      }
    }

    await db.insert(formPublicStats).values({ formId: form.id }).onConflictDoNothing();

    const storedFields = await db
      .select({ id: formFields.id, fieldKey: formFields.fieldKey, fieldType: formFields.fieldType })
      .from(formFields)
      .where(eq(formFields.formId, form.id));

    results[entry.slug] = { id: form.id, slug: entry.slug, fields: storedFields };
  }

  return results;
}
