import { appendFileSync } from 'node:fs'
import { PrismaClient } from '@prisma/client'

const NEON_API = 'https://console.neon.tech/api/v2'

// Accounts that exist in the deployed app database. Finding one of these
// confirms we picked the right Neon database.
const KNOWN_EMAILS = [
  'harshak11036@gmail.com',
  'harshak24aiml@rnsit.ac.in',
  'giridharram26@gmail.com',
  'admin@techuniversity.edu',
]

function fail(message) {
  console.error(`::error::${message}`)
  process.exit(1)
}

function mask(value) {
  console.log(`::add-mask::${value}`)
}

function exportEnv(name, value) {
  mask(value)
  if (process.env.GITHUB_ENV) {
    appendFileSync(process.env.GITHUB_ENV, `${name}=${value}\n`)
  }
}

function withConnectionParams(uri) {
  const url = new URL(uri)
  if (!url.searchParams.has('sslmode')) url.searchParams.set('sslmode', 'require')
  if (!url.searchParams.has('connect_timeout')) url.searchParams.set('connect_timeout', '15')
  return url.toString()
}

async function neonApi(path, apiKey) {
  const response = await fetch(`${NEON_API}${path}`, {
    headers: {
      Authorization: `Bearer ${apiKey}`,
      Accept: 'application/json',
    },
  })
  if (!response.ok) {
    const text = await response.text()
    let message = text
    let projectId
    try {
      const body = JSON.parse(text)
      message = body.message ?? text
      // A project-scoped API key cannot list projects. Neon's 404 names the
      // project it is scoped to as subject_project_id:"<id>".
      const match = /subject_project_id:"([^"]+)"/.exec(message)
      if (match) projectId = match[1]
    } catch {
      // Keep the raw text as the message.
    }
    const error = new Error(`${path} returned ${response.status}: ${message}`)
    error.status = response.status
    error.projectId = projectId
    throw error
  }
  return response.json()
}

async function listProjects(apiKey) {
  try {
    const { projects } = await neonApi('/projects', apiKey)
    return projects ?? []
  } catch (error) {
    if (error.projectId) {
      console.log(
        `NEON_API_KEY is scoped to project ${error.projectId}; using it directly.`
      )
      return [{ id: error.projectId, name: error.projectId }]
    }
    throw error
  }
}

async function buildCandidates(apiKey) {
  const projects = await listProjects(apiKey)
  const candidates = []

  for (const project of projects ?? []) {
    try {
      const { branches } = await neonApi(`/projects/${project.id}/branches`, apiKey)
      const branch =
        (branches ?? []).find((item) => item.default) ??
        (branches ?? []).find((item) => item.primary) ??
        (branches ?? [])[0]
      if (!branch) continue

      const [{ databases }, { roles }] = await Promise.all([
        neonApi(`/projects/${project.id}/branches/${branch.id}/databases`, apiKey),
        neonApi(`/projects/${project.id}/branches/${branch.id}/roles`, apiKey),
      ])

      for (const database of databases ?? []) {
        const role =
          (roles ?? []).find((item) => item.name === database.owner_name) ?? (roles ?? [])[0]
        if (!role) continue

        const { uri } = await neonApi(
          `/projects/${project.id}/connection_uri?branch_id=${encodeURIComponent(branch.id)}` +
            `&database_name=${encodeURIComponent(database.name)}` +
            `&role_name=${encodeURIComponent(role.name)}&pooled=false`,
          apiKey
        )

        candidates.push({
          projectName: project.name,
          projectId: project.id,
          database: database.name,
          role: role.name,
          uri,
        })
      }
    } catch (error) {
      console.warn(`Skipping project ${project.name}: ${error.message}`)
    }
  }

  return candidates
}

async function scoreCandidate(candidate) {
  const prisma = new PrismaClient({
    datasources: { db: { url: withConnectionParams(candidate.uri) } },
  })
  try {
    const tables = await prisma.$queryRawUnsafe(
      "SELECT to_regclass('public.users') IS NOT NULL AS exists"
    )
    if (!tables?.[0]?.exists) return { score: 0, userCount: 0, knownMatches: 0 }

    const rows = await prisma.$queryRawUnsafe('SELECT email FROM users LIMIT 300')
    const emails = rows.map((row) => String(row.email).toLowerCase())
    const knownMatches = emails.filter((email) => KNOWN_EMAILS.includes(email)).length
    return { score: knownMatches * 1000 + emails.length, userCount: emails.length, knownMatches }
  } catch (error) {
    return { score: -1, error: error.message, userCount: 0, knownMatches: 0 }
  } finally {
    await prisma.$disconnect().catch(() => {})
  }
}

async function main() {
  const directUrl = process.env.NEON_DIRECT_URL
  if (directUrl) {
    const uri = withConnectionParams(directUrl)
    exportEnv('DATABASE_URL', uri)
    exportEnv('DIRECT_URL', uri)
    console.log('Using NEON_DIRECT_URL secret.')
    return
  }

  const apiKey = process.env.NEON_API_KEY
  if (!apiKey) {
    fail('Neither NEON_DIRECT_URL nor NEON_API_KEY is configured in repository secrets')
  }

  console.log('NEON_DIRECT_URL is missing; discovering the database with NEON_API_KEY...')
  const candidates = await buildCandidates(apiKey)
  if (candidates.length === 0) {
    fail('The Neon API key did not return any project databases')
  }

  let best = null
  for (const candidate of candidates.slice(0, 12)) {
    const result = await scoreCandidate(candidate)
    console.log(
      `Checked project=${candidate.projectName} database=${candidate.database} ` +
        `role=${candidate.role} users=${result.userCount} known=${result.knownMatches}` +
        (result.error ? ` error=${result.error}` : '')
    )
    if (!best || result.score > best.result.score) {
      best = { candidate, result }
    }
  }

  if (!best || best.result.score < 0) {
    fail('Could not connect to any Neon database returned by the API key')
  }

  const uri = withConnectionParams(best.candidate.uri)
  exportEnv('DATABASE_URL', uri)
  exportEnv('DIRECT_URL', uri)

  const summary =
    `Using Neon project "${best.candidate.projectName}" ` +
    `database "${best.candidate.database}" (${best.result.userCount} users, ` +
    `${best.result.knownMatches} known accounts).`
  console.log(summary)
  if (process.env.GITHUB_STEP_SUMMARY) {
    appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${summary}\n`)
  }
}

main().catch((error) => {
  fail(error instanceof Error ? error.message : String(error))
})
