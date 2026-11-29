#!/usr/bin/env npx tsx
/**
 * Production Database Diagnostic Script
 * Run this in Render shell: npx tsx scripts/diagnose-db.ts
 */

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient({
  log: ['error', 'warn'],
});

async function main() {
  console.log('=== ALEX ERP Database Diagnostic ===\n');
  console.log(`Timestamp: ${new Date().toISOString()}\n`);

  // 1. Test connection
  console.log('1. Testing database connection...');
  try {
    await prisma.$queryRaw`SELECT 1`;
    console.log('   ✓ Connection successful\n');
  } catch (e) {
    console.error('   ✗ Connection failed:', e instanceof Error ? e.message : String(e));
    process.exit(1);
  }

  // 2. Database info
  console.log('2. Database info:');
  try {
    const dbInfo = await prisma.$queryRaw<Array<{ current_database: string; current_schema: string; search_path: string }>>`
      SELECT current_database(), current_schema(), current_setting('search_path')
    `;
    console.table(dbInfo);
    console.log('');
  } catch (e) {
    console.error('   Failed to get database info:', e instanceof Error ? e.message : String(e));
  }

  // 3. Check tables in ALL schemas
  console.log('3. Tables in ALL schemas:');
  try {
    const tablesAnySchema = await prisma.$queryRaw<Array<{ table_name: string; table_schema: string }>>`
      SELECT table_name, table_schema FROM information_schema.tables 
      WHERE table_name IN ('documents', 'document_chunks', 'study_material_jobs', 'users', 'subjects')
      ORDER BY table_schema, table_name
    `;
    console.table(tablesAnySchema);
    console.log('');
  } catch (e) {
    console.error('   Failed:', e instanceof Error ? e.message : String(e));
  }

  // 4. Check tables in public schema
  console.log('4. Tables in PUBLIC schema:');
  try {
    const tablesPublic = await prisma.$queryRaw<Array<{ table_name: string }>>`
      SELECT table_name FROM information_schema.tables 
      WHERE table_schema = 'public' 
      AND table_name IN ('documents', 'document_chunks', 'study_material_jobs', 'users', 'subjects')
      ORDER BY table_name
    `;
    console.table(tablesPublic);
    console.log('');
  } catch (e) {
    console.error('   Failed:', e instanceof Error ? e.message : String(e));
  }

  // 5. Check study_material_jobs columns
  console.log('5. study_material_jobs columns:');
  try {
    const columns = await prisma.$queryRaw<Array<{ column_name: string; data_type: string; is_nullable: string; column_default: string }>>`
      SELECT column_name, data_type, is_nullable, column_default
      FROM information_schema.columns
      WHERE table_name = 'study_material_jobs'
      ORDER BY ordinal_position
    `;
    console.table(columns);
    console.log('');
  } catch (e) {
    console.error('   Table may not exist:', e instanceof Error ? e.message : String(e));
  }

  // 6. Check study_material_jobs indexes
  console.log('6. study_material_jobs indexes:');
  try {
    const indexes = await prisma.$queryRaw<Array<{ indexname: string; indexdef: string }>>`
      SELECT indexname, indexdef 
      FROM pg_indexes 
      WHERE tablename = 'study_material_jobs'
    `;
    console.table(indexes);
    console.log('');
  } catch (e) {
    console.error('   Failed:', e instanceof Error ? e.message : String(e));
  }

  // 7. Check foreign keys
  console.log('7. study_material_jobs foreign keys:');
  try {
    const fks = await prisma.$queryRaw<Array<{ constraint_name: string; column_name: string; foreign_table: string; foreign_column: string }>>`
      SELECT
        tc.constraint_name,
        kcu.column_name,
        ccu.table_name AS foreign_table,
        ccu.column_name AS foreign_column
      FROM information_schema.table_constraints AS tc
      JOIN information_schema.key_column_usage AS kcu
        ON tc.constraint_name = kcu.constraint_name
        AND tc.table_schema = kcu.table_schema
      JOIN information_schema.constraint_column_usage AS ccu
        ON ccu.constraint_name = tc.constraint_name
        AND ccu.table_schema = tc.table_schema
      WHERE tc.constraint_type = 'FOREIGN KEY' AND tc.table_name = 'study_material_jobs'
    `;
    console.table(fks);
    console.log('');
  } catch (e) {
    console.error('   Failed:', e instanceof Error ? e.message : String(e));
  }

  // 8. Migration history
  console.log('8. Migration history (relevant migrations):');
  try {
    const migrations = await prisma.$queryRaw<Array<{ migration_name: string; finished_at: Date | null; rolled_back_at: Date | null; logs: string }>>`
      SELECT migration_name, finished_at, rolled_back_at, logs 
      FROM _prisma_migrations 
      WHERE migration_name IN (
        '20251113000000_add_important_questions_tables',
        '20251115000000_add_study_material_jobs',
        '20261114000000_repair_study_material_jobs'
      )
      ORDER BY started_at
    `;
    console.table(migrations.map(m => ({
      migration_name: m.migration_name,
      finished_at: m.finished_at,
      rolled_back_at: m.rolled_back_at,
      status: m.rolled_back_at ? 'ROLLED BACK' : (m.finished_at ? 'APPLIED' : 'PENDING/FAILED'),
      logs_preview: m.logs ? m.logs.substring(0, 200) + '...' : 'none',
    }));
    console.log('');
  } catch (e) {
    console.error('   Could not read migration history:', e instanceof Error ? e.message : String(e));
  }

  // 9. DocumentStatus enum
  console.log('9. DocumentStatus enum:');
  try {
    const enumCheck = await prisma.$queryRaw<Array<{ exists: boolean }>>`
      SELECT EXISTS (
        SELECT 1 FROM pg_type WHERE typname = 'DocumentStatus'
      ) as exists
    `;
    console.log('   Exists:', enumCheck[0]?.exists ?? false);
    console.log('');
  } catch (e) {
    console.error('   Failed:', e instanceof Error ? e.message : String(e));
  }

  // 10. Check study_material_jobs exists in public
  console.log('10. study_material_jobs in public schema:');
  try {
    const tableExists = await prisma.$queryRaw<Array<{ exists: boolean }>>`
      SELECT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'study_material_jobs'
      ) as exists
    `;
    console.log('   Exists in public:', tableExists[0]?.exists ?? false);
    console.log('');
  } catch (e) {
    console.error('   Failed:', e instanceof Error ? e.message : String(e));
  }

  console.log('=== Diagnostic Complete ===');
  await prisma.$disconnect();
}

main().catch(async (e) => {
  console.error('Diagnostic failed:', e);
  await prisma.$disconnect();
  process.exit(1);
});