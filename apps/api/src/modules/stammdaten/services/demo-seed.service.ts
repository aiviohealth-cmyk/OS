import {
  db,
  tenants,
  tenantConfig,
  leistungskomplexe,
  vehicles,
  eq,
  asTenantId,
  createTenantDb,
} from "@aivio/db";

export async function seedDemoTenantData(tenantId: string): Promise<void> {
  const tid = asTenantId(tenantId);
  const tdb = await createTenantDb(tid);

  // 1. Organisationsdaten (Tab 1)
  const [existingTenant] = await db
    .select({ id: tenants.id })
    .from(tenants)
    .where(eq(tenants.id, tid));

  if (!existingTenant) {
    await db.insert(tenants).values({
      id: tid,
      name: "Pflegedienst Sonnenschein GmbH",
      slug: "pflegedienst-sonnenschein",
      ikNummer: "123456789",
      bundesland: "NRW",
    } as any);
    await db.insert(tenantConfig).values({
      tenantId: tid,
      strasseHausnummer: "Musterstraße 1",
      plzOrt: "40213 Düsseldorf",
      telefon: "0211 1234567",
      email: "info@sonnenschein-pflege.de",
    } as any);
  }

  // Ensure tenant_config exists
  const [existingConfig] = await db
    .select({ tenantId: tenantConfig.tenantId })
    .from(tenantConfig)
    .where(eq(tenantConfig.tenantId, tid));

  if (!existingConfig && existingTenant) {
    await db.insert(tenantConfig).values({ tenantId: tid } as any);
  }

  // 2. Leistungskataloge (Tab 2)
  const lkEntries = [
    {
      bundesland: "NRW" as const,
      lkNumber: "01a",
      name: "Kleine Morgentoilette",
      description: "Waschen, Mund-/Zahnpflege, Kämmen (bis 25 Min.)",
      sgbType: "XI" as const,
      basePriceCents: 1620,
      timeMinutes: 25,
      validFrom: "2024-01-01",
    },
    {
      bundesland: "NRW" as const,
      lkNumber: "02a",
      name: "Große Morgentoilette",
      description: "Komplette Morgentoilette mit Rasur, Duschen (bis 50 Min.)",
      sgbType: "XI" as const,
      basePriceCents: 3100,
      timeMinutes: 50,
      validFrom: "2024-01-01",
    },
    {
      bundesland: "NRW" as const,
      lkNumber: "04",
      name: "Hilfe bei der Nahrungsaufnahme",
      description: "Mundgerechtes Zubereiten und Verabreichen von Mahlzeiten",
      sgbType: "XI" as const,
      basePriceCents: 870,
      timeMinutes: 15,
      validFrom: "2024-01-01",
    },
    {
      bundesland: "NRW" as const,
      lkNumber: "05",
      name: "Hilfe beim An- und Auskleiden",
      description: "An- und Auskleiden mit Unterstützung",
      sgbType: "XI" as const,
      basePriceCents: 1280,
      timeMinutes: 20,
      validFrom: "2024-01-01",
    },
    {
      bundesland: "NRW" as const,
      lkNumber: "06",
      name: "Hilfe beim Aufstehen und Zubettgehen",
      description: "Unterstützung beim Aufstehen und Zubettgehen",
      sgbType: "XI" as const,
      basePriceCents: 1450,
      timeMinutes: 20,
      validFrom: "2024-01-01",
    },
    {
      bundesland: "NRW" as const,
      lkNumber: "07",
      name: "Hilfe bei der Körperpflege",
      description: "Waschen von Armen, Beinen, Oberkörper",
      sgbType: "XI" as const,
      basePriceCents: 1850,
      timeMinutes: 30,
      validFrom: "2024-01-01",
    },
    {
      bundesland: "NRW" as const,
      lkNumber: "08",
      name: "Hilfe bei der Mobilisation",
      description: "Unterstützung bei Bewegung im Bett und Aufstehen",
      sgbType: "XI" as const,
      basePriceCents: 1620,
      timeMinutes: 25,
      validFrom: "2024-01-01",
    },
    {
      bundesland: "NRW" as const,
      lkNumber: "09",
      name: "Hilfe bei der Ausscheidung",
      description: "Unterstützung bei Toilettengang und Benutzung von Hilfsmitteln",
      sgbType: "XI" as const,
      basePriceCents: 1620,
      timeMinutes: 25,
      validFrom: "2024-01-01",
    },
    {
      bundesland: "NRW" as const,
      lkNumber: "10",
      name: "Hilfe bei der Lagerung",
      description: "Lagern in entspannter Position",
      sgbType: "XI" as const,
      basePriceCents: 870,
      timeMinutes: 15,
      validFrom: "2024-01-01",
    },
    {
      bundesland: "NRW" as const,
      lkNumber: "11",
      name: "Hilfe bei der Medikamentengabe",
      description: "Verabreichung von Medikamenten nach Anweisung",
      sgbType: "XI" as const,
      basePriceCents: 870,
      timeMinutes: 15,
      validFrom: "2024-01-01",
    },
    {
      bundesland: "NRW" as const,
      lkNumber: "12",
      name: "Wundversorgung",
      description: "Versorgung von Wunden nach Anweisung",
      sgbType: "XI" as const,
      basePriceCents: 2450,
      timeMinutes: 40,
      validFrom: "2024-01-01",
    },
    {
      bundesland: "NRW" as const,
      lkNumber: "13",
      name: "Inkontinenzversorgung",
      description: "Versorgung mit Inkontinenzmaterial",
      sgbType: "XI" as const,
      basePriceCents: 870,
      timeMinutes: 15,
      validFrom: "2024-01-01",
    },
    {
      bundesland: "NRW" as const,
      lkNumber: "14",
      name: "Hilfe bei der Atemtherapie",
      description: "Unterstützung bei Atemübungen",
      sgbType: "XI" as const,
      basePriceCents: 1620,
      timeMinutes: 25,
      validFrom: "2024-01-01",
    },
    {
      bundesland: "NRW" as const,
      lkNumber: "15",
      name: "Hilfe bei der Ernährungstherapie",
      description: "Unterstützung bei speziellen Ernährungsformen",
      sgbType: "XI" as const,
      basePriceCents: 1620,
      timeMinutes: 25,
      validFrom: "2024-01-01",
    },
    {
      bundesland: "NRW" as const,
      lkNumber: "16",
      name: "Hilfe bei der Bewegungstherapie",
      description: "Unterstützung bei Bewegungsübungen",
      sgbType: "XI" as const,
      basePriceCents: 1620,
      timeMinutes: 25,
      validFrom: "2024-01-01",
    },
    {
      bundesland: "NRW" as const,
      lkNumber: "17",
      name: "Hilfe bei der Entspannungstherapie",
      description: "Unterstützung bei Entspannungsübungen",
      sgbType: "XI" as const,
      basePriceCents: 870,
      timeMinutes: 15,
      validFrom: "2024-01-01",
    },
    {
      bundesland: "NRW" as const,
      lkNumber: "18",
      name: "Hilfe bei der Angehörigenberatung",
      description: "Beratung von Angehörigen zur Pflege",
      sgbType: "XI" as const,
      basePriceCents: 870,
      timeMinutes: 15,
      validFrom: "2024-01-01",
    },
    {
      bundesland: "NRW" as const,
      lkNumber: "19",
      name: "Hilfe bei der Dokumentation",
      description: "Erstellung und Pflege der Pflegedokumentation",
      sgbType: "XI" as const,
      basePriceCents: 870,
      timeMinutes: 15,
      validFrom: "2024-01-01",
    },
    {
      bundesland: "NRW" as const,
      lkNumber: "20",
      name: "Hilfe bei der Hauswirtschaft",
      description: "Hilfe bei der Erledigung von hauswirtschaftlichen Tätigkeiten",
      sgbType: "V" as const,
      basePriceCents: 1280,
      timeMinutes: 20,
      validFrom: "2024-01-01",
    },
  ];

  for (const entry of lkEntries) {
    await db.insert(leistungskomplexe).values(entry).onConflictDoNothing();
  }

  // Aktiviere alle Leistungskomplexe im tenant_config
  const config = await db
    .select({ id: leistungskomplexe.id })
    .from(leistungskomplexe)
    .where(eq(leistungskomplexe.bundesland, "NRW"));

  const lkIds = config.map((c) => c.id);

  await db
    .update(tenantConfig)
    .set({ aktivierteLkIds: lkIds } as any)
    .where(eq(tenantConfig.tenantId, tid));

  // 3. Fuhrparkverwaltung (Tab 3)
  const vehicleEntries = [
    {
      name: "VW Caddy",
      licensePlate: "DU-AB 123",
      type: "pkw" as const,
      capacityPersons: 2,
      notes: "Hauptfahrzeug für Touren, guter Zustand",
      status: "active" as const,
    },
    {
      name: "E-Bike Max",
      licensePlate: "KEIN-KENNZ",
      type: "e-bike" as const,
      capacityPersons: 1,
      notes: "Elektrofahrrad für kurze Strecken im Stadtzentrum",
      status: "active" as const,
    },
    {
      name: "Opel Vivaro",
      licensePlate: "DU-CD 456",
      type: "transporter" as const,
      capacityPersons: 2,
      notes: "Für Transport von Material und Geräten",
      status: "active" as const,
    },
    {
      name: "Fahrrad Classic",
      licensePlate: "KEIN-KENNZ",
      type: "fahrrad" as const,
      capacityPersons: 1,
      notes: "Standardfahrrad für kurze Strecken",
      status: "in_maintenance" as const,
    },
    {
      name: "BMW i3",
      licensePlate: "DU-EV 789",
      type: "pkw" as const,
      capacityPersons: 4,
      notes: "Elektrofahrzeug für längere Touren",
      status: "active" as const,
    },
  ];

  for (const vehicle of vehicleEntries) {
    await tdb
      .insert(vehicles)
      .values({
        tenantId: tid,
        ...vehicle,
      })
      .onConflictDoNothing();
  }
}
