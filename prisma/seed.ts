import { PrismaClient, BookStatus, UserRole } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main(): Promise<void> {
  console.log("Seeding RFID Book Library database...");

  const adminPasswordHash = await bcrypt.hash("Admin123!", 10);
  const staffPasswordHash = await bcrypt.hash("Staff123!", 10);

  const admin = await prisma.user.upsert({
    where: { email: "admin@library.local" },
    update: {},
    create: {
      name: "System Administrator",
      email: "admin@library.local",
      passwordHash: adminPasswordHash,
      role: UserRole.admin,
    },
  });

  const staff = await prisma.user.upsert({
    where: { email: "staff@library.local" },
    update: {},
    create: {
      name: "Circulation Desk Staff",
      email: "staff@library.local",
      passwordHash: staffPasswordHash,
      role: UserRole.staff,
    },
  });

  const sampleBooks: Array<{
    title: string;
    author: string;
    isbn: string;
    rfidUid: string;
    barcode: string;
    status: BookStatus;
    shelfLocation: string;
  }> = [
    {
      title: "Designing Data-Intensive Applications",
      author: "Martin Kleppmann",
      isbn: "9781449373320",
      rfidUid: "RFID-1001",
      barcode: "BC-9001",
      status: BookStatus.Issued,
      shelfLocation: "A1",
    },
    {
      title: "Clean Code",
      author: "Robert C. Martin",
      isbn: "9780132350884",
      rfidUid: "RFID-1002",
      barcode: "BC-9002",
      status: BookStatus.Issued,
      shelfLocation: "A1",
    },
    {
      title: "The Pragmatic Programmer",
      author: "David Thomas, Andrew Hunt",
      isbn: "9780135957059",
      rfidUid: "RFID-1003",
      barcode: "BC-9003",
      status: BookStatus.Available,
      shelfLocation: "A1",
    },
    {
      title: "Introduction to Algorithms",
      author: "Thomas H. Cormen",
      isbn: "9780262046305",
      rfidUid: "RFID-1004",
      barcode: "BC-9004",
      status: BookStatus.Available,
      shelfLocation: "A2",
    },
    {
      title: "Structure and Interpretation of Computer Programs",
      author: "Harold Abelson, Gerald Jay Sussman",
      isbn: "9780262510875",
      rfidUid: "RFID-1005",
      barcode: "BC-9005",
      status: BookStatus.Available,
      shelfLocation: "A2",
    },
    {
      title: "Operating System Concepts",
      author: "Abraham Silberschatz",
      isbn: "9781119800361",
      rfidUid: "RFID-1006",
      barcode: "BC-9006",
      status: BookStatus.Available,
      shelfLocation: "A2",
    },
    {
      title: "Computer Networking: A Top-Down Approach",
      author: "James F. Kurose, Keith W. Ross",
      isbn: "9780136681557",
      rfidUid: "RFID-1007",
      barcode: "BC-9007",
      status: BookStatus.Available,
      shelfLocation: "B1",
    },
    {
      title: "Database Internals",
      author: "Alex Petrov",
      isbn: "9781492040347",
      rfidUid: "RFID-1008",
      barcode: "BC-9008",
      status: BookStatus.Available,
      shelfLocation: "B1",
    },
    {
      title: "Refactoring",
      author: "Martin Fowler",
      isbn: "9780134757599",
      rfidUid: "RFID-1009",
      barcode: "BC-9009",
      status: BookStatus.Available,
      shelfLocation: "B1",
    },
    {
      title: "Domain-Driven Design",
      author: "Eric Evans",
      isbn: "9780321125217",
      rfidUid: "RFID-1010",
      barcode: "BC-9010",
      status: BookStatus.Available,
      shelfLocation: "B2",
    },
    {
      title: "The Art of Doing Science and Engineering",
      author: "Richard W. Hamming",
      isbn: "9781732265172",
      rfidUid: "RFID-1011",
      barcode: "BC-9011",
      status: BookStatus.Available,
      shelfLocation: "B2",
    },
    {
      title: "Code: The Hidden Language",
      author: "Charles Petzold",
      isbn: "9780137909100",
      rfidUid: "RFID-1012",
      barcode: "BC-9012",
      status: BookStatus.Available,
      shelfLocation: "B2",
    },
    {
      title: "Deep Learning",
      author: "Ian Goodfellow, Yoshua Bengio",
      isbn: "9780262035613",
      rfidUid: "RFID-1013",
      barcode: "BC-9013",
      status: BookStatus.Available,
      shelfLocation: "C1",
    },
    {
      title: "Pattern Recognition and Machine Learning",
      author: "Christopher M. Bishop",
      isbn: "9780387310732",
      rfidUid: "RFID-1014",
      barcode: "BC-9014",
      status: BookStatus.Available,
      shelfLocation: "C1",
    },
    {
      title: "Linear Algebra Done Right",
      author: "Sheldon Axler",
      isbn: "9783031410253",
      rfidUid: "RFID-1015",
      barcode: "BC-9015",
      status: BookStatus.Available,
      shelfLocation: "C1",
    },
    {
      title: "Compilers: Principles, Techniques, and Tools",
      author: "Alfred V. Aho",
      isbn: "9780321486813",
      rfidUid: "RFID-1016",
      barcode: "BC-9016",
      status: BookStatus.Lost,
      shelfLocation: "C2",
    },
    {
      title: "Computer Architecture: A Quantitative Approach",
      author: "John L. Hennessy, David A. Patterson",
      isbn: "9780128119051",
      rfidUid: "RFID-1017",
      barcode: "BC-9017",
      status: BookStatus.Available,
      shelfLocation: "C2",
    },
    {
      title: "The Design of Everyday Things",
      author: "Don Norman",
      isbn: "9780465050659",
      rfidUid: "RFID-1018",
      barcode: "BC-9018",
      status: BookStatus.Available,
      shelfLocation: "D1",
    },
    {
      title: "Thinking, Fast and Slow",
      author: "Daniel Kahneman",
      isbn: "9780374533557",
      rfidUid: "RFID-1019",
      barcode: "BC-9019",
      status: BookStatus.Available,
      shelfLocation: "D1",
    },
    {
      title: "Gödel, Escher, Bach",
      author: "Douglas R. Hofstadter",
      isbn: "9780465026562",
      rfidUid: "RFID-1020",
      barcode: "BC-9020",
      status: BookStatus.Available,
      shelfLocation: "D2",
    },
  ];

  const createdBooks = [];
  for (const b of sampleBooks) {
    const book = await prisma.book.upsert({
      where: { rfidUid: b.rfidUid },
      update: {},
      create: b,
    });
    createdBooks.push(book);
  }

  const sampleMembers = [
    {
      name: "Alice Mercer",
      cardUid: "MEM-001",
      phone: "+1-555-0101",
      email: "alice.mercer@example.org",
      active: true,
    },
    {
      name: "Benjamin Vance",
      cardUid: "MEM-002",
      phone: "+1-555-0102",
      email: "benjamin.vance@example.org",
      active: true,
    },
    {
      name: "Clara Lindqvist",
      cardUid: "MEM-003",
      phone: "+1-555-0103",
      email: "clara.lindqvist@example.org",
      active: true,
    },
    {
      name: "David Okafor",
      cardUid: "MEM-004",
      phone: "+1-555-0104",
      email: "david.okafor@example.org",
      active: true,
    },
    {
      name: "Elena Rostova",
      cardUid: "MEM-005",
      phone: "+1-555-0105",
      email: "elena.rostova@example.org",
      active: false,
    },
  ];

  const createdMembers = [];
  for (const m of sampleMembers) {
    const member = await prisma.member.upsert({
      where: { cardUid: m.cardUid },
      update: {},
      create: m,
    });
    createdMembers.push(member);
  }

  const existingTxCount = await prisma.transaction.count();
  if (existingTxCount === 0 && createdBooks.length >= 3 && createdMembers.length >= 3) {
    const now = new Date();
    const daysAgo = (d: number): Date => new Date(now.getTime() - d * 24 * 60 * 60 * 1000);
    const daysAhead = (d: number): Date => new Date(now.getTime() + d * 24 * 60 * 60 * 1000);

    // 1. Overdue transaction (issued 20 days ago, due 6 days ago, not returned)
    await prisma.transaction.create({
      data: {
        bookId: createdBooks[0]!.id,
        memberId: createdMembers[0]!.id,
        issuedAt: daysAgo(20),
        dueAt: daysAgo(6),
        returnedAt: null,
        handledByUserId: staff.id,
      },
    });

    // 2. Active issued transaction (issued 3 days ago, due 11 days from now)
    await prisma.transaction.create({
      data: {
        bookId: createdBooks[1]!.id,
        memberId: createdMembers[1]!.id,
        issuedAt: daysAgo(3),
        dueAt: daysAhead(11),
        returnedAt: null,
        handledByUserId: staff.id,
      },
    });

    // 3. Returned transaction (issued 15 days ago, returned 5 days ago)
    await prisma.transaction.create({
      data: {
        bookId: createdBooks[2]!.id,
        memberId: createdMembers[2]!.id,
        issuedAt: daysAgo(15),
        dueAt: daysAgo(1),
        returnedAt: daysAgo(5),
        handledByUserId: admin.id,
      },
    });
  }

  console.log("Seed completed successfully.");
}

main()
  .catch((err) => {
    console.error("Seed error:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
