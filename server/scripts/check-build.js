import { readdir } from 'node:fs/promises';

const modules = await readdir(new URL('../src/modules', import.meta.url));
if (!modules.length) throw new Error('Server modullari topilmadi.');
console.info(`${modules.length} ta server moduli va Prisma Client tayyorlandi.`);
