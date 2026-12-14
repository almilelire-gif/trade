// Siembra manual: `npm run db:seed` (requiere DATABASE_URL y `npx prisma db push` previo).
// Nota: la app también se auto-siembra si detecta la base de datos vacía.
import { PrismaClient } from "@prisma/client";
import { seedDatabase } from "../src/services/store/seedDatabase";
import { getQuotesMap } from "../src/services/market/marketService";

async function main() {
  const db = new PrismaClient();
  try {
    const quotes = await getQuotesMap().catch(() => ({}));
    const r = await seedDatabase(db, quotes);
    console.log(`✔ Semilla aplicada: ${r.traders} traders, ${r.trades} operaciones, ${r.comments} comentarios.`);
  } finally {
    await db.$disconnect();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
