// Siembra manual: `npm run db:seed` (requiere DATABASE_URL y `npm run db:push` previo).
// Nota: la app también se auto-siembra si detecta la base de datos vacía.
import { PrismaClient } from "@prisma/client";
import { seedDatabase, seedNetwork } from "../src/services/store/seedDatabase";
import { getQuotesMap } from "../src/services/market/marketService";

async function main() {
  const db = new PrismaClient();
  try {
    const quotes = await getQuotesMap().catch(() => ({}));
    const r = await seedDatabase(db, quotes);
    console.log(`✔ Semilla aplicada: ${r.traders} traders, ${r.trades} operaciones, ${r.comments} comentarios.`);
    if ((await db.post.count()) === 0) {
      const n = await seedNetwork(db, quotes);
      console.log(`✔ Red social: ${n.posts} publicaciones de ejemplo.`);
    }
  } finally {
    await db.$disconnect();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
