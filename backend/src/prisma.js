import { PrismaClient } from '@prisma/client';

const rawPrisma = new PrismaClient({
  log: process.env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
});

const aliasMap = {
  batch: 'medicineBatch',
  category: 'medicineCategory',
  reminder: 'medicineReminder',
  medicationLog: 'reminderLog',
};

const prisma = new Proxy(rawPrisma, {
  get(target, prop, receiver) {
    if (aliasMap[prop]) {
      return Reflect.get(target, aliasMap[prop], receiver);
    }
    return Reflect.get(target, prop, receiver);
  },
});

export default prisma;
