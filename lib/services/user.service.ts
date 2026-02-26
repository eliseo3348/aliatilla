import { getDb } from "@/lib/db/client"

export async function createUserWithHousehold(input: {
  firebaseUid: string
  email: string
  name: string
  householdName: string
}) {
  const sql = getDb()
  if (!sql) throw new Error("Base de datos no configurada")

  const [user] = await sql`
    INSERT INTO users (firebase_uid, email, name)
    VALUES (${input.firebaseUid}, ${input.email}, ${input.name})
    RETURNING *
  `

  const [household] = await sql`
    INSERT INTO households (name) VALUES (${input.householdName})
    RETURNING *
  `

  await sql`
    INSERT INTO household_members (household_id, user_id, role)
    VALUES (${household.id}, ${user.id}, 'OWNER')
  `

  const [account] = await sql`
    INSERT INTO accounts (household_id, name, default_split_a, default_split_b)
    VALUES (${household.id}, 'Cuenta principal', 50, 50)
    RETURNING *
  `

  return { user, household, account }
}

export async function getUserByFirebaseUid(firebaseUid: string) {
  const sql = getDb()
  if (!sql) return null

  const users = await sql`
    SELECT u.*, 
      json_agg(
        json_build_object(
          'id', hm.id,
          'householdId', hm.household_id,
          'role', hm.role,
          'household', json_build_object('id', h.id, 'name', h.name)
        )
      ) FILTER (WHERE hm.id IS NOT NULL) as memberships
    FROM users u
    LEFT JOIN household_members hm ON hm.user_id = u.id
    LEFT JOIN households h ON h.id = hm.household_id
    WHERE u.firebase_uid = ${firebaseUid}
    GROUP BY u.id
  `

  return users[0] || null
}

export type SearchUserItem = { id: string; email: string; name: string | null }

export async function searchUsers(params: {
  currentUserId: string
  search?: string
  excludeUserIds?: string[]
}): Promise<SearchUserItem[]> {
  const sql = getDb()
  if (!sql) return []

  const { currentUserId, search, excludeUserIds = [] } = params
  const exclude = [currentUserId, ...excludeUserIds].filter(Boolean)

  if (exclude.length === 0) {
    const rows = search?.trim()
      ? await sql`
          SELECT id, email, name FROM users
          WHERE (name ILIKE ${"%" + search.trim() + "%"} OR email ILIKE ${"%" + search.trim() + "%"})
          ORDER BY name ASC NULLS LAST, email ASC
          LIMIT 20
        `
      : await sql`
          SELECT id, email, name FROM users
          ORDER BY name ASC NULLS LAST, email ASC
          LIMIT 50
        `
    return rows as SearchUserItem[]
  }

  const excludeSet = new Set(exclude)

  if (search?.trim()) {
    const rows = await sql`
      SELECT id, email, name FROM users
      WHERE name ILIKE ${"%" + search.trim() + "%"} OR email ILIKE ${"%" + search.trim() + "%"}
      ORDER BY name ASC NULLS LAST, email ASC
      LIMIT 50
    `
    return (rows as SearchUserItem[]).filter((u) => !excludeSet.has(u.id)).slice(0, 20)
  }

  const rows = await sql`
    SELECT id, email, name FROM users
    ORDER BY name ASC NULLS LAST, email ASC
    LIMIT 100
  `
  return (rows as SearchUserItem[]).filter((u) => !excludeSet.has(u.id)).slice(0, 50)
}
