import 'server-only'
import { and, asc, eq, ilike } from 'drizzle-orm'
import { jneAreas, jneOrigins } from '@/core/schema'
import { db } from '@/lib/db'

const areaColumns = {
  id: jneAreas.id,
  province: jneAreas.province,
  city: jneAreas.city,
  district: jneAreas.district,
  subdistrict: jneAreas.subdistrict,
  zipCode: jneAreas.zipCode,
  tariffCode: jneAreas.tariffCode,
}

const escapeLike = (word: string) => word.replace(/[\\%_]/g, (c) => `\\${c}`)

export const shippingRepository = {
  /** Villages whose name, district, city, province or postal code contain every word. */
  searchAreas(query: string, limit = 20) {
    const words = query.toLowerCase().split(/\s+/).filter(Boolean).slice(0, 5)
    return db
      .select(areaColumns)
      .from(jneAreas)
      .where(and(...words.map((word) => ilike(jneAreas.search, `%${escapeLike(word)}%`))))
      .orderBy(asc(jneAreas.subdistrict), asc(jneAreas.district))
      .limit(limit)
  },

  async areaById(id: number) {
    const [row] = await db.select(areaColumns).from(jneAreas).where(eq(jneAreas.id, id))
    return row
  },

  listOrigins() {
    return db.select().from(jneOrigins).orderBy(asc(jneOrigins.name))
  },
}
