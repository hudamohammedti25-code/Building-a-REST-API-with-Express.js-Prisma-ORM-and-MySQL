import { prisma } from './src/lib/prisma.js';

// 1) كتب مخزونها أكبر من 0، مرتبة بالعنوان
const available = await prisma.book.findMany({
  where: { stock: { gt: 0 } },
  select: { title: true, stock: true },
  orderBy: { title: 'asc' },
});
console.log('1) Available books:', available.length);
console.table(available);

// 2) كتب مؤلفَين محددين (in)
const twoAuthors = await prisma.book.findMany({
  where: { author: { in: ['Andrea Hirata', 'Pramoedya Ananta Toer'] } },
  select: { title: true, author: true },
});
console.log('2) Two authors:');
console.table(twoAuthors);

// 3) الكتب التي ما زالت مستعارة (returnedAt = null) مع اسم الكتاب والعضو
const active = await prisma.loan.findMany({
  where: { returnedAt: null },
  include: { book: true, member: { select: { name: true } } },
});
console.log('3) Not returned yet:');
console.table(active.map((l) => ({ book: l.book.title, member: l.member.name })));

// 4) عدد استعارات كل عضو (groupBy)
const perMember = await prisma.loan.groupBy({
  by: ['memberId'],
  _count: { _all: true },
  orderBy: { _count: { memberId: 'desc' } },
});
console.log('4) Loans per member:');
console.table(perMember.map((r) => ({ memberId: r.memberId, loans: r._count._all })));

// 5) مجموع المخزون
const total = await prisma.book.aggregate({ _sum: { stock: true } });
console.log('5) Total stock:', total._sum.stock);

await prisma.$disconnect();