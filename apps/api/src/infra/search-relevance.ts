import { sql, type AnyColumn, type SQL } from 'drizzle-orm';

/**
 * Builds a SQLite CASE expression to sort search results by relevance:
 *  0: exact match on primaryCol
 *  1: prefix match on primaryCol (starts with query)
 *  2: word-boundary match on primaryCol (contains " query")
 *  3: substring match on primaryCol
 *  4+: substring match on each secondaryCol in priority order
 */
export function buildSearchRelevanceOrder(
  rawQuery: string,
  primaryCol: AnyColumn,
  secondaryCols: AnyColumn[] = []
): SQL {
  const qLower = rawQuery.trim().toLowerCase();
  const prefixPattern = `${qLower}%`;
  const wordPattern = `% ${qLower}%`;
  const containsPattern = `%${qLower}%`;

  const branches: SQL[] = [
    sql`WHEN LOWER(COALESCE(${primaryCol}, '')) = ${qLower} THEN 0`,
    sql`WHEN LOWER(COALESCE(${primaryCol}, '')) LIKE ${prefixPattern} THEN 1`,
    sql`WHEN LOWER(COALESCE(${primaryCol}, '')) LIKE ${wordPattern} THEN 2`,
    sql`WHEN LOWER(COALESCE(${primaryCol}, '')) LIKE ${containsPattern} THEN 3`
  ];

  secondaryCols.forEach((col, idx) => {
    branches.push(sql`WHEN LOWER(COALESCE(${col}, '')) LIKE ${containsPattern} THEN ${4 + idx}`);
  });

  branches.push(sql`ELSE ${4 + secondaryCols.length}`);

  return sql`CASE ${sql.join(branches, sql` `)} END`;
}
