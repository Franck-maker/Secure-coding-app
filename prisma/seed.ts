import { prisma } from "@/src/lib/prisma";
import bcrypt from "bcrypt";

/**
 * Seed the database with 2 users and 1 transaction.
 * Users: [{ email: "test@ema.il", "password": "12345", balance: 1000 }, { email: "admin@ema.il", "password": "12345", balance: 0 }]
 * Transaction: { amount: 100, senderId: <first user ID>, receiverId: <second user ID> }
 * 
 * Set admin@ema.il as admin.
 */

async function main() {
  // Create users
  const users = await prisma.user.createManyAndReturn({
    data: [{
      email: 'test@ema.il',
      password: await encrypt("12345"),
      balance: 1000,
    },
    {
      email: 'admin@ema.il',
      password: await encrypt("12345"),
      balance: 0,
      isAdmin: true,
    }],
  });

  // Create transaction
  await prisma.transaction.create({
    data: {
      amount: 100,
      senderId: users[0].id,
      receiverId: users[1].id,
    },
  });

  console.log('Database seeded successfully');
}

const encrypt = async (password: string) => {
  return await bcrypt.hash(password, 10);
}

main()
  .catch((e) => {
    console.error(e);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
