import argon2 from "argon2";
import { db, eq } from "../index";
import { users } from "../schema";

export type SeedUser = {
  id: string;
  email: string;
};

type SeedUserInput = {
  name: string;
  email: string;
  password: string;
  role: "admin" | "moderator" | "creator";
  emailVerified: boolean;
  isActive: boolean;
  timezone: string;
};

const SEED_USERS: SeedUserInput[] = [
  {
    name: "Demo User",
    email: "demo@demo.com",
    password: "demo@2026",
    role: "creator",
    emailVerified: true,
    isActive: true,
    timezone: "UTC",
  },
  {
    name: "Ariana Woods",
    email: "ariahnnna@formcraft.io",
    password: "Creator@2024",
    role: "creator",
    emailVerified: true,
    isActive: true,
    timezone: "America/Los_Angeles",
  },
  {
    name: "Tomas Chen",
    email: "tomuefhiuwas@formcraft.io",
    password: "Creator@2024",
    role: "creator",
    emailVerified: false,
    isActive: true,
    timezone: "Europe/London",
  },
  {
    name: "Priya Shah",
    email: "priyyhihiua@formcraft.io",
    password: "Admin@2024",
    role: "admin",
    emailVerified: true,
    isActive: true,
    timezone: "Asia/Kolkata",
  },
  {
    name: "Luis Ortega",
    email: "luiuyhiuhius@formcraft.io",
    password: "Admin@2024",
    role: "admin",
    emailVerified: true,
    isActive: true,
    timezone: "America/Mexico_City",
  },
  {
    name: "Avery Grant",
    email: "averyuyiy@formcraft.io",
    password: "Admin@2024",
    role: "admin",
    emailVerified: true,
    isActive: false,
    timezone: "America/New_York",
  },
  {
    name: "Nina Patel",
    email: "nina@formcraft.io",
    password: "Creator@2024",
    role: "creator",
    emailVerified: true,
    isActive: true,
    timezone: "Asia/Kolkata",
  },
  {
    name: "Jonas Berg",
    email: "jonauybybs@formcraft.io",
    password: "Moderator@2024",
    role: "moderator",
    emailVerified: true,
    isActive: true,
    timezone: "Europe/Stockholm",
  },
  {
    name: "Sofia Alvarez",
    email: "sofia@formcraft.io",
    password: "Creator@2024",
    role: "creator",
    emailVerified: false,
    isActive: true,
    timezone: "America/Argentina/Buenos_Aires",
  },
  {
    name: "Ethan Brooks",
    email: "ethan@formcraft.io",
    password: "Moderator@2024",
    role: "moderator",
    emailVerified: true,
    isActive: true,
    timezone: "America/Chicago",
  },
  {
    name: "Mei Lin",
    email: "mei@formcraft.io",
    password: "Creator@2024",
    role: "creator",
    emailVerified: true,
    isActive: true,
    timezone: "Asia/Singapore",
  },
  {
    name: "Rafael Costa",
    email: "rafael@formcraft.io",
    password: "Admin@2024",
    role: "admin",
    emailVerified: true,
    isActive: true,
    timezone: "America/Sao_Paulo",
  },
  {
    name: "Chloe Martin",
    email: "chloe@formcraft.io",
    password: "Admin@2024",
    role: "admin",
    emailVerified: true,
    isActive: true,
    timezone: "Europe/Paris",
  },
  {
    name: "Devon Price",
    email: "devon@formcraft.io",
    password: "Admin@2024",
    role: "admin",
    emailVerified: false,
    isActive: true,
    timezone: "America/Denver",
  },
  {
    name: "Samira Khan",
    email: "samira@formcraft.io",
    password: "Creator@2024",
    role: "creator",
    emailVerified: true,
    isActive: true,
    timezone: "Asia/Dubai",
  },
  {
    name: "Oliver Reed",
    email: "oliver@formcraft.io",
    password: "Moderator@2024",
    role: "moderator",
    emailVerified: true,
    isActive: false,
    timezone: "Europe/Dublin",
  },
  {
    name: "Hana Suzuki",
    email: "hana@formcraft.io",
    password: "Creator@2024",
    role: "creator",
    emailVerified: true,
    isActive: true,
    timezone: "Asia/Tokyo",
  },
  {
    name: "Mateo Ruiz",
    email: "mateo@formcraft.io",
    password: "Admin@2024",
    role: "admin",
    emailVerified: true,
    isActive: true,
    timezone: "America/Bogota",
  },
  {
    name: "Isla Morgan",
    email: "isla@formcraft.io",
    password: "Admin@2024",
    role: "admin",
    emailVerified: true,
    isActive: true,
    timezone: "Australia/Sydney",
  },
  {
    name: "Noah Carter",
    email: "noah@formcraft.io",
    password: "Creator@2024",
    role: "creator",
    emailVerified: true,
    isActive: true,
    timezone: "America/New_York",
  },
  {
    name: "Zara Mahmood",
    email: "zara@formcraft.io",
    password: "Admin@2024",
    role: "admin",
    emailVerified: true,
    isActive: true,
    timezone: "Europe/Istanbul",
  },
  {
    name: "Caleb Pierce",
    email: "caleb@formcraft.io",
    password: "Creator@2024",
    role: "creator",
    emailVerified: true,
    isActive: true,
    timezone: "America/Los_Angeles",
  },
  {
    name: "Lina Novak",
    email: "lina@formcraft.io",
    password: "Moderator@2024",
    role: "moderator",
    emailVerified: false,
    isActive: true,
    timezone: "Europe/Prague",
  },
  {
    name: "Kai Nguyen",
    email: "kai@formcraft.io",
    password: "Admin@2024",
    role: "admin",
    emailVerified: true,
    isActive: true,
    timezone: "Asia/Ho_Chi_Minh",
  },
  {
    name: "Premium Creator",
    email: "creator.premium@formcraft.io",
    password: "Creator@2024",
    role: "creator",
    emailVerified: true,
    isActive: true,
    timezone: "Asia/Kolkata",
  },
  {
    name: "Daily Metrics Creator",
    email: "daily.metrics@formcraft.io",
    password: "Creator@2024",
    role: "creator",
    emailVerified: true,
    isActive: true,
    timezone: "America/New_York",
  },
];

async function upsertUser(entry: SeedUserInput): Promise<SeedUser> {
  const [existing] = await db.select().from(users).where(eq(users.email, entry.email));
  if (existing) {
    return { id: existing.id, email: existing.email };
  }

  const passwordHash = await argon2.hash(entry.password, { type: argon2.argon2id });
  const [created] = await db
    .insert(users)
    .values({
      name: entry.name,
      email: entry.email,
      passwordHash,
      role: entry.role,
      emailVerified: entry.emailVerified,
      isActive: entry.isActive,
      timezone: entry.timezone,
    })
    .returning();

  if (!created) {
    throw new Error(`Failed to create user ${entry.email}`);
  }

  return { id: created.id, email: created.email };
}

export async function seedUsers(): Promise<SeedUser> {
  const demo = SEED_USERS[0];
  if (!demo) {
    throw new Error("Missing demo user seed");
  }

  await seedAdditionalUsers();
  return upsertUser(demo);
}

export async function seedAdditionalUsers(): Promise<SeedUser[]> {
  const created: SeedUser[] = [];
  for (const entry of SEED_USERS) {
    created.push(await upsertUser(entry));
  }
  return created;
}

export async function seedUserByEmail(email: string): Promise<SeedUser> {
  const entry = SEED_USERS.find((user) => user.email === email);
  if (!entry) {
    throw new Error(`Seed user not found for email ${email}`);
  }

  return upsertUser(entry);
}
