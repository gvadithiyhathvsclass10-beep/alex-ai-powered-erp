import { PrismaClient } from '@prisma/client'
import { seedDemoAcademics } from './demo-academics'

const prisma = new PrismaClient()

async function main() {
  console.log('Seeding demo attendance, assessments, and online tests...')
  console.log('This script only adds missing demo records; it does not delete existing data.')

  await seedDemoAcademics(prisma)

  console.log('Demo academic data is ready.')
}

main()
  .catch((error) => {
    console.error('Demo academic seed failed:', error)
    process.exitCode = 1
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
