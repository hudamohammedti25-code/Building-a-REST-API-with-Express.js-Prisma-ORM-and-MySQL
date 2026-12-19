import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// 15 كتابًا
const books = [
  { isbn: '9786020000001', title: 'Laskar Pelangi', author: 'Andrea Hirata', stock: 5 },
  { isbn: '9786020000002', title: 'Sang Pemimpi', author: 'Andrea Hirata', stock: 3 },
  { isbn: '9786020000003', title: 'Edensor', author: 'Andrea Hirata', stock: 2 },
  { isbn: '9789790000001', title: 'Bumi Manusia', author: 'Pramoedya Ananta Toer', stock: 4 },
  { isbn: '9789790000002', title: 'Anak Semua Bangsa', author: 'Pramoedya Ananta Toer', stock: 2 },
  { isbn: '9789790000003', title: 'Rumah Kaca', author: 'Pramoedya Ananta Toer', stock: 0 },
  { isbn: '9786020000004', title: 'Negeri 5 Menara', author: 'Ahmad Fuadi', stock: 3 },
  { isbn: '9786020000005', title: 'Hujan', author: 'Tere Liye', stock: 6 },
  { isbn: '9786020000006', title: 'Bumi', author: 'Tere Liye', stock: 4 },
  { isbn: '9786020000007', title: 'Pulang', author: 'Leila S. Chudori', stock: 1 },
  { isbn: '9789790000004', title: 'Cantik Itu Luka', author: 'Eka Kurniawan', stock: 2 },
  { isbn: '9789790000005', title: 'Supernova', author: 'Dee Lestari', stock: 0 },
  { isbn: '9789790000006', title: 'Perahu Kertas', author: 'Dee Lestari', stock: 3 },
  { isbn: '9786020000008', title: 'Ayat-Ayat Cinta', author: 'Habiburrahman El Shirazy', stock: 2 },
  { isbn: '9789790000007', title: 'Saman', author: 'Ayu Utami', stock: 1 },
];

// 8 أعضاء + أمين مكتبة واحد (LIBRARIAN). كلمة المرور التجريبية لجميعهم: Password123!
const DEMO_PASSWORD = 'Password123!';
const members = [
  { name: 'Siti Rahma', email: 'siti.rahma@nusaputra.ac.id' },
  { name: 'Budi Santoso', email: 'budi.santoso@nusaputra.ac.id' },
  { name: 'Andi Pratama', email: 'andi.pratama@nusaputra.ac.id' },
  { name: 'Rina Wulandari', email: 'rina.wulandari@nusaputra.ac.id' },
  { name: 'Fajar Nugroho', email: 'fajar.nugroho@nusaputra.ac.id' },
  { name: 'Putri Ayu', email: 'putri.ayu@nusaputra.ac.id' },
  { name: 'Rizky Ramadhan', email: 'rizky.ramadhan@nusaputra.ac.id' },
  { name: 'Nadia Putri', email: 'nadia.putri@nusaputra.ac.id' },
  { name: 'Dewi Pustakawan', email: 'librarian@nusaputra.ac.id', role: 'LIBRARIAN' },
];

// 12 استعارة: returnedAt = null يعني أن الكتاب ما زال عند العضو
const loans = [
  { isbn: '9786020000001', email: 'siti.rahma@nusaputra.ac.id', borrowedAt: '2026-11-02', returnedAt: '2026-11-12' },
  { isbn: '9789790000001', email: 'siti.rahma@nusaputra.ac.id', borrowedAt: '2026-11-20', returnedAt: null },
  { isbn: '9786020000005', email: 'siti.rahma@nusaputra.ac.id', borrowedAt: '2026-12-01', returnedAt: null },
  { isbn: '9786020000002', email: 'budi.santoso@nusaputra.ac.id', borrowedAt: '2026-11-05', returnedAt: '2026-11-19' },
  { isbn: '9786020000004', email: 'budi.santoso@nusaputra.ac.id', borrowedAt: '2026-12-03', returnedAt: null },
  { isbn: '9786020000006', email: 'andi.pratama@nusaputra.ac.id', borrowedAt: '2026-11-10', returnedAt: '2026-11-24' },
  { isbn: '9789790000004', email: 'rina.wulandari@nusaputra.ac.id', borrowedAt: '2026-11-15', returnedAt: null },
  { isbn: '9789790000006', email: 'rina.wulandari@nusaputra.ac.id', borrowedAt: '2026-11-28', returnedAt: '2026-12-08' },
  { isbn: '9786020000007', email: 'fajar.nugroho@nusaputra.ac.id', borrowedAt: '2026-12-05', returnedAt: null },
  { isbn: '9789790000002', email: 'putri.ayu@nusaputra.ac.id', borrowedAt: '2026-11-18', returnedAt: '2026-12-02' },
  { isbn: '9786020000008', email: 'rizky.ramadhan@nusaputra.ac.id', borrowedAt: '2026-12-07', returnedAt: null },
  { isbn: '9789790000007', email: 'siti.rahma@nusaputra.ac.id', borrowedAt: '2026-12-09', returnedAt: null },
];

async function main() {
  // 1) مسح البيانات القديمة (بالترتيب: الاستعارات أولًا لأنها مرتبطة بالكتب والأعضاء)
  await prisma.loan.deleteMany();
  await prisma.member.deleteMany();
  await prisma.book.deleteMany();

  // 2) إضافة الكتب والأعضاء دفعة واحدة
  await prisma.book.createMany({ data: books });
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);
  await prisma.member.createMany({ data: members.map((m) => ({ ...m, passwordHash })) });

  // 3) معرفة id كل كتاب وكل عضو
  const allBooks = await prisma.book.findMany();
  const allMembers = await prisma.member.findMany();
  const bookId = Object.fromEntries(allBooks.map((b) => [b.isbn, b.id]));
  const memberId = Object.fromEntries(allMembers.map((m) => [m.email, m.id]));

  // 4) إضافة الاستعارات
  await prisma.loan.createMany({
    data: loans.map((l) => ({
      bookId: bookId[l.isbn],
      memberId: memberId[l.email],
      borrowedAt: new Date(l.borrowedAt),
      returnedAt: l.returnedAt ? new Date(l.returnedAt) : null,
    })),
  });

  console.log(`Seeded ${books.length} books, ${members.length} members, ${loans.length} loans`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());