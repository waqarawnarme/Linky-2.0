import { PrismaClient } from '@trylinky/prisma';
import 'server-only';

import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3';

// SQLite file, for example DATABASE_URL=file:/home/user/linky-data/linky.db
function createAdapter() {
  return new PrismaBetterSqlite3({
    url: process.env.DATABASE_URL || 'file:./linky.db',
  });
}


const prismaClientSingleton = () => {
  return new PrismaClient({ adapter: createAdapter() });
};

type PrismaClientSingleton = ReturnType<typeof prismaClientSingleton>;

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClientSingleton | undefined;
};

const prisma = globalForPrisma.prisma ?? prismaClientSingleton();

export default prisma;

globalForPrisma.prisma = prisma;
