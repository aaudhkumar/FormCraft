import { seedAdditionalUsers, seedUsers } from "./users.seed";
import { seedThemes } from "./themes.seed";
import { seedForms } from "./forms.seed";
import { seedResponses } from "./responses.seed";

async function run() {
  console.log("[seed] Starting database seed...");

  const seededUsers = await seedAdditionalUsers();
  const user = await seedUsers();
  console.log(`[seed] Demo user: ${user.email}`);
  console.log(`[seed] Users: ${seededUsers.length}`);

  const themes = await seedThemes();
  console.log(`[seed] Themes: ${Object.keys(themes).length}`);

  const forms = await seedForms(user.id, themes);
  console.log(`[seed] Forms: ${Object.keys(forms).length}`);

  await seedResponses(Object.values(forms), 40);
  console.log("[seed] Responses inserted");

  console.log("[seed] Done");
}

run().catch((err) => {
  console.error("[seed] Failed", err);
  process.exit(1);
});
