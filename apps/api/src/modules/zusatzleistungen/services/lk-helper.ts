import {
  type TenantId,
  type createTenantDb,
  contracts,
  contractLeistungen,
  leistungskomplexe,
  eq,
  and,
  isNull,
} from "@aivio/db";

export type TenantDb = Awaited<ReturnType<typeof createTenantDb>>;

export async function loadPlannedLkNumbers(
  db: TenantDb,
  tenantId: TenantId,
  patientId: string,
): Promise<string[]> {
  const contract = await db.query.contracts.findFirst({
    where: and(
      eq(contracts.patientId, patientId),
      eq(contracts.tenantId, tenantId),
      eq(contracts.status, "active"),
      isNull(contracts.deletedAt),
    ),
  });

  if (!contract) return [];

  const rows = await db
    .select({ lkNumber: leistungskomplexe.lkNumber })
    .from(contractLeistungen)
    .innerJoin(
      leistungskomplexe,
      eq(contractLeistungen.leistungskomplexId, leistungskomplexe.id),
    )
    .where(eq(contractLeistungen.contractId, contract.id));

  return rows.map((r) => r.lkNumber);
}
