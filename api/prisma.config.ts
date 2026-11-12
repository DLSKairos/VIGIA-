import { defineConfig } from 'prisma/config';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: { path: 'prisma/migrations' },
  // `prisma generate` no necesita la BD, por eso no se exige la variable aquí
  datasource: { url: process.env.DATABASE_URL ?? '' },
});
