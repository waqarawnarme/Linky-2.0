import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3';

// SQLite file, for example DATABASE_URL=file:/home/user/linky-data/linky.db
function createAdapter() {
  return new PrismaBetterSqlite3({
    url: process.env.DATABASE_URL || 'file:./linky.db',
  });
}

const adapter = createAdapter();
import { PrismaClient } from '@trylinky/prisma';


const prismaClientSingleton = () => {
  return new PrismaClient({ adapter }).$extends({
    query: {
      async $allOperations({ model, operation, args, query }) {
        const before = Date.now();
        const result = await query(args);
        const after = Date.now();

        if (process.env.LOG_QUERIES) {
          console.log(`Query ${model}.${operation} took ${after - before}ms`);
        }

        return result;
      },
    },
  });
};

type PrismaClientSingleton = ReturnType<typeof prismaClientSingleton>;

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClientSingleton | undefined;
};

if (!globalForPrisma.prisma) {
  globalForPrisma.prisma = prismaClientSingleton();
}

export default globalForPrisma.prisma as PrismaClient;
