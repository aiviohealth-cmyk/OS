import {
  db,
  einsaetze,
  einsatzLeistungen,
  leistungsplanungen,
  unverplanteLeistungen,
} from "@aivio/db";
import { and, desc, eq, inArray, notInArray } from "@aivio/db";

export type EinsatzAssignmentInput = {
  einsaetze: Array<{
    einsatzKey: string;
    name: string;
    zeitfensterVon: string;
    zeitfensterBis: string;
    sortOrder: number;
    leistungen: Array<{
      unverplanteLeistungId: string;
      wochentage: number[];
      sortOrder: number;
    }>;
  }>;
};

export class EinsatzAssignmentService {
  constructor(private readonly tenantId: string) {}

  async getByPlan(leistungsplanungId: string) {
    const einsatzList = await db
      .select()
      .from(einsaetze)
      .where(
        and(
          eq(einsaetze.tenantId, this.tenantId),
          eq(einsaetze.leistungsplanungId, leistungsplanungId)
        )
      )
      .orderBy(desc(einsaetze.sortOrder));

    const result = [];
    for (const einsatz of einsatzList) {
      const leistungen = await db
        .select()
        .from(einsatzLeistungen)
        .where(eq(einsatzLeistungen.einsatzId, einsatz.id))
        .orderBy(desc(einsatzLeistungen.sortOrder));

      result.push({
        einsatzKey: `${einsatz.name}-${einsatz.zeitfensterVon}`,
        name: einsatz.name,
        zeitfensterVon: einsatz.zeitfensterVon,
        zeitfensterBis: einsatz.zeitfensterBis,
        sortOrder: einsatz.sortOrder,
        leistungen: leistungen.map((l) => ({
          unverplanteLeistungId: l.unverplanteLeistungId,
          wochentage: l.wochentage,
          sortOrder: l.sortOrder,
        })),
      });
    }

    return result;
  }

  async upsert(leistungsplanungId: string, input: EinsatzAssignmentInput) {
    const plan = await db.query.leistungsplanungen.findFirst({
      where: and(
        eq(leistungsplanungen.id, leistungsplanungId),
        eq(leistungsplanungen.tenantId, this.tenantId)
      ),
    });

    if (!plan) {
      throw new Error(`Leistungsplanung ${leistungsplanungId} not found`);
    }

    const einsatzKeys = new Set<string>();

    for (const einsatzInput of input.einsaetze) {
      const einsatzKey = einsatzInput.einsatzKey;
      einsatzKeys.add(einsatzKey);

      const [upsertedEinsatz] = await db
        .insert(einsaetze)
        .values({
          tenantId: this.tenantId,
          leistungsplanungId,
          name: einsatzInput.name,
          zeitfensterVon: einsatzInput.zeitfensterVon,
          zeitfensterBis: einsatzInput.zeitfensterBis,
          sortOrder: einsatzInput.sortOrder,
        })
        .onConflictDoUpdate({
          target: [einsaetze.leistungsplanungId, einsaetze.name],
          set: {
            zeitfensterVon: einsatzInput.zeitfensterVon,
            zeitfensterBis: einsatzInput.zeitfensterBis,
            sortOrder: einsatzInput.sortOrder,
            updatedAt: new Date(),
          },
        })
        .returning();

      const einsatzId = upsertedEinsatz.id;

      for (const leistung of einsatzInput.leistungen) {
        await db
          .insert(einsatzLeistungen)
          .values({
            tenantId: this.tenantId,
            einsatzId,
            unverplanteLeistungId: leistung.unverplanteLeistungId,
            wochentage: leistung.wochentage,
            sortOrder: leistung.sortOrder,
          })
          .onConflictDoUpdate({
            target: [einsatzLeistungen.einsatzId, einsatzLeistungen.unverplanteLeistungId],
            set: {
              wochentage: leistung.wochentage,
              sortOrder: leistung.sortOrder,
              updatedAt: new Date(),
            },
          });
      }

      const leistungIdsToKeep = einsatzInput.leistungen.map((l) => l.unverplanteLeistungId);
      if (leistungIdsToKeep.length > 0) {
        await db
          .delete(einsatzLeistungen)
          .where(
            and(
              eq(einsatzLeistungen.einsatzId, einsatzId),
              notInArray(einsatzLeistungen.unverplanteLeistungId, leistungIdsToKeep)
            )
          );
      } else {
        await db.delete(einsatzLeistungen).where(eq(einsatzLeistungen.einsatzId, einsatzId));
      }
    }

    const currentEinsaetze = await db
      .select({ id: einsaetze.id, name: einsaetze.name })
      .from(einsaetze)
      .where(
        and(
          eq(einsaetze.tenantId, this.tenantId),
          eq(einsaetze.leistungsplanungId, leistungsplanungId)
        )
      );

    const einsatzNamesToKeep = new Set(input.einsaetze.map((e) => e.name));
    const einsatzToDelete = currentEinsaetze.filter((e) => !einsatzNamesToKeep.has(e.name));

    if (einsatzToDelete.length > 0) {
      const einsatzIdsToDelete = einsatzToDelete.map((e) => e.id);
      await db
        .delete(einsaetze)
        .where(
          and(eq(einsaetze.tenantId, this.tenantId), inArray(einsaetze.id, einsatzIdsToDelete))
        );
    }

    return this.getByPlan(leistungsplanungId);
  }
}
