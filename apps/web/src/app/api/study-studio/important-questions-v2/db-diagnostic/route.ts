import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function GET() {
  try {
    // Require admin authentication
    const user = await requireAuth();
    
    // Only allow admin users to access this diagnostic
    // Check if user has admin role (you may need to adjust based on your auth system)
    // For now, we'll allow any authenticated user but log access
    console.log('[DB Diagnostic] Accessed by user:', user.id);

    const results: Record<string, any> = {
      timestamp: new Date().toISOString(),
      user: user.id,
    };

    // 1. Test database connection
    try {
      await prisma.$queryRaw`SELECT 1`;
      results.connection = { ok: true };
    } catch (e) {
      results.connection = { ok: false, error: e instanceof Error ? e.message : String(e) };
      return NextResponse.json(results, { status: 500 });
    }

    // 2. Get current database info
    try {
      const dbInfo = await prisma.$queryRaw<Array<{ current_database: string; current_schema: string; search_path: string }>>`
        SELECT current_database(), current_schema(), current_setting('search_path')
      `;
      results.database = dbInfo[0];
    } catch (e) {
      results.database = { error: e instanceof Error ? e.message : String(e) };
    }

    // 3. Check required tables in ALL schemas
    try {
      const tablesAnySchema = await prisma.$queryRaw<Array<{ table_name: string; table_schema: string }>>`
        SELECT table_name, table_schema FROM information_schema.tables 
        WHERE table_name IN ('documents', 'document_chunks', 'study_material_jobs', 'users', 'subjects')
        ORDER BY table_schema, table_name
      `;
      results.tablesAnySchema = tablesAnySchema;
    } catch (e) {
      results.tablesAnySchema = { error: e instanceof Error ? e.message : String(e) };
    }

    // 4. Check required tables in PUBLIC schema
    try {
      const tablesPublic = await prisma.$queryRaw<Array<{ table_name: string }>>`
        SELECT table_name FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_name IN ('documents', 'document_chunks', 'study_material_jobs', 'users', 'subjects')
        ORDER BY table_name
      `;
      results.tablesPublic = tablesPublic;
    } catch (e) {
      results.tablesPublic = { error: e instanceof Error ? e.message : String(e) };
    }

    // 5. Check study_material_jobs columns if table exists
    try {
      const jobColumns = await prisma.$queryRaw<Array<{ column_name: string; data_type: string; is_nullable: string }>>`
        SELECT column_name, data_type, is_nullable 
        FROM information_schema.columns 
        WHERE table_name = 'study_material_jobs' 
        ORDER BY ordinal_position
      `;
      results.studyMaterialJobColumns = jobColumns;
    } catch (e) {
      results.studyMaterialJobColumns = { error: e instanceof Error ? e.message : String(e) };
    }

    // 5b. Check study_material_jobs indexes
    try {
      const jobIndexes = await prisma.$queryRaw<Array<{ indexname: string; indexdef: string }>>`
        SELECT indexname, indexdef 
        FROM pg_indexes 
        WHERE tablename = 'study_material_jobs'
      `;
      results.studyMaterialJobIndexes = jobIndexes;
    } catch (e) {
      results.studyMaterialJobIndexes = { error: e instanceof Error ? e.message : String(e) };
    }

    // 5c. Check study_material_jobs foreign keys
    try {
      const jobFks = await prisma.$queryRaw<Array<{ constraint_name: string; column_name: string; foreign_table: string; foreign_column: string }>>`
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
      results.studyMaterialJobForeignKeys = jobFks;
    } catch (e) {
      results.studyMaterialJobForeignKeys = { error: e instanceof Error ? e.message : String(e) };
    }

    // 6. Check migration history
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
      results.migrationHistory = migrations;
    } catch (e) {
      results.migrationHistory = { error: e instanceof Error ? e.message : String(e) };
    }

    // 7. Check DocumentStatus enum
    try {
      const enumCheck = await prisma.$queryRaw<Array<{ exists: boolean }>>`
        SELECT EXISTS (
          SELECT 1 FROM pg_type WHERE typname = 'DocumentStatus'
        ) as exists
      `;
      results.documentStatusEnum = enumCheck[0]?.exists ?? false;
    } catch (e) {
      results.documentStatusEnum = { error: e instanceof Error ? e.message : String(e) };
    }

    // 8. Check if study_material_jobs table exists in public schema
    try {
      const tableExists = await prisma.$queryRaw<Array<{ exists: boolean }>>`
        SELECT EXISTS (
          SELECT 1 FROM information_schema.tables 
          WHERE table_schema = 'public' AND table_name = 'study_material_jobs'
        ) as exists
      `;
      results.studyMaterialJobsExistsInPublic = tableExists[0]?.exists ?? false;
    } catch (e) {
      results.studyMaterialJobsExistsInPublic = { error: e instanceof Error ? e.message : String(e) };
    }

    // 9. Summary
    results.summary = {
      studyMaterialJobsExists: results.studyMaterialJobsExistsInPublic === true,
      documentStatusEnumExists: results.documentStatusEnum === true,
      migrationHistoryAvailable: !results.migrationHistory.error,
      tablesInPublic: results.tablesPublic?.map?.((t: any) => t.table_name) || [],
    };

    return NextResponse.json(results);
  } catch (error) {
    console.error('[DB Diagnostic] Error:', error);
    return NextResponse.json(
      { 
        error: { 
          code: 'DIAGNOSTIC_ERROR', 
          message: error instanceof Error ? error.message : 'Diagnostic failed',
          detail: error instanceof Error ? error.stack : String(error)
        } 
      },
      { status: 500 }
    );
  }
}