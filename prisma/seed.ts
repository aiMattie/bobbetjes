import { PrismaClient } from '../app/generated/prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { hash } from 'bcryptjs';

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log('Seeding database...');

  // Create the super admin from the environment. There is deliberately no
  // default password: a seeded instance with known credentials is a backdoor.
  const adminEmail = process.env.SEED_ADMIN_EMAIL;
  const adminPassword = process.env.SEED_ADMIN_PASSWORD;
  if (!adminEmail || !adminPassword) {
    throw new Error(
      'Set SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD before seeding, e.g.\n' +
        '  SEED_ADMIN_EMAIL=you@example.com SEED_ADMIN_PASSWORD="$(openssl rand -base64 24)" npm run db:seed',
    );
  }
  if (adminPassword.length < 12) {
    throw new Error('SEED_ADMIN_PASSWORD must be at least 12 characters.');
  }

  const adminPasswordHash = await hash(adminPassword, 12);
  const admin = await prisma.user.upsert({
    where: { email: adminEmail },
    update: { role: 'super_admin' },
    create: {
      email: adminEmail,
      passwordHash: adminPasswordHash,
      displayName: 'Admin',
      role: 'super_admin',
      preferredLlm: 'claude',
    },
  });

  console.log(`Created super admin: ${admin.email}`);

  // Create demo user
  const user = await prisma.user.upsert({
    where: { email: 'demo@bobbetjes.nl' },
    update: {},
    create: {
      email: 'demo@bobbetjes.nl',
      // Unusable hash: the demo user is data-only and cannot be logged into.
      passwordHash: '!',
      displayName: 'Demo Directeur',
      preferredLlm: 'claude',
    },
  });

  console.log(`Created user: ${user.displayName} (${user.email})`);

  // Create demo company
  const company = await prisma.company.upsert({
    where: { id: user.id }, // will not match, forces create on first run
    update: {},
    create: {
      ownerId: user.id,
      name: 'Bobbetjes Demo BV',
      level: 1,
      budget: 10000,
      reputation: 3.0,
      buildingLevel: 1,
    },
  });

  console.log(`Created company: ${company.name}`);

  // Create Sales department (active)
  const salesDept = await prisma.department.upsert({
    where: {
      companyId_type: {
        companyId: company.id,
        type: 'sales',
      },
    },
    update: {},
    create: {
      companyId: company.id,
      type: 'sales',
      status: 'active',
      positionX: 400,
      positionY: 200,
      activatedAt: new Date(),
    },
  });

  console.log(`Created department: Sales (${salesDept.status})`);

  // Create sales bobbetjes
  const lisa = await prisma.bobbetje.create({
    data: {
      departmentId: salesDept.id,
      name: 'Lisa',
      mood: 'happy',
      level: 2,
      experience: 150,
      spriteConfig: {
        hair_color: '#FFD700',
        clothing_color: '#7C3AED',
        accessory: 'headset',
        hair_style: 'ponytail',
      },
    },
  });

  const emma = await prisma.bobbetje.create({
    data: {
      departmentId: salesDept.id,
      name: 'Emma',
      mood: 'focused',
      level: 1,
      experience: 50,
      spriteConfig: {
        hair_color: '#8B4513',
        clothing_color: '#FF6B9D',
        accessory: 'glasses',
        hair_style: 'short',
      },
    },
  });

  console.log(`Created bobbetjes: ${lisa.name} (level ${lisa.level}), ${emma.name} (level ${emma.level})`);

  // Create Developer department (inactive)
  const devDept = await prisma.department.upsert({
    where: {
      companyId_type: {
        companyId: company.id,
        type: 'developer',
      },
    },
    update: {},
    create: {
      companyId: company.id,
      type: 'developer',
      status: 'inactive',
      positionX: 200,
      positionY: 400,
    },
  });

  console.log(`Created department: Developer (${devDept.status})`);

  // Create QA department (inactive)
  const qaDept = await prisma.department.upsert({
    where: {
      companyId_type: {
        companyId: company.id,
        type: 'qa',
      },
    },
    update: {},
    create: {
      companyId: company.id,
      type: 'qa',
      status: 'inactive',
      positionX: 600,
      positionY: 400,
    },
  });

  console.log(`Created department: QA (${qaDept.status})`);

  // Create Design department (inactive)
  const designDept = await prisma.department.upsert({
    where: {
      companyId_type: {
        companyId: company.id,
        type: 'design',
      },
    },
    update: {},
    create: {
      companyId: company.id,
      type: 'design',
      status: 'inactive',
      positionX: 400,
      positionY: 600,
    },
  });

  console.log(`Created department: Design (${designDept.status})`);

  console.log('\nSeed completed successfully!');
}

main()
  .catch((e) => {
    console.error('Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
