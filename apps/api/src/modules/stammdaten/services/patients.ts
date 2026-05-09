import { type TenantId, createTenantDb, patients } from "@aivio/db";
import { eq, and, desc, sql } from "@aivio/db";
import type { PatientCreate, PatientUpdate } from "../../../schemas/stammdaten.js";

export class PatientsService {
  private tenantId: TenantId;

  constructor(tenantId: TenantId) {
    this.tenantId = tenantId;
  }

  async create(data: PatientCreate) {
    const db = await createTenantDb(this.tenantId);

    const result = await db
      .insert(patients)
      .values({
        tenantId: this.tenantId,
        firstName: data.firstName,
        lastName: data.lastName,
        dateOfBirth: data.dateOfBirth,
        gender: data.gender,
        pflegeGrad: data.pflegeGrad,
        pflegeGradSince: data.pflegeGradSince,
        kostentraegerId: data.kostentraegerId,
        versichertenNummer: data.versichertenNummer,
        street: data.street,
        houseNumber: data.houseNumber,
        postalCode: data.postalCode,
        city: data.city,
        phone: data.phone,
        email: data.email,
        emergencyContact: data.emergencyContact as any,
        notes: data.notes,
        lat: data.lat,
        lng: data.lng,
        consentGivenAt: data.consentGivenAt ? new Date(data.consentGivenAt) : null,
      } as any)
      .returning();

    return result[0];
  }

  async findById(id: string) {
    const db = await createTenantDb(this.tenantId);

    return db.query.patients.findFirst({
      where: and(eq(patients.id, id), eq(patients.tenantId, this.tenantId)),
    });
  }

  async list(
    page: number = 1,
    limit: number = 50,
    filters?: {
      search?: string;
      status?: string;
      pflegeGrad?: string;
      kostentraegerId?: string;
    }
  ) {
    const db = await createTenantDb(this.tenantId);
    const offset = (page - 1) * limit;

    const whereConditions: any[] = [
      eq(patients.tenantId, this.tenantId),
      // Exclude soft-deleted records
      sql`${patients.deletedAt} IS NULL`,
    ];

    if (filters?.status) {
      whereConditions.push(eq(patients.status, filters.status as any));
    }

    if (filters?.pflegeGrad) {
      whereConditions.push(eq(patients.pflegeGrad, filters.pflegeGrad as any));
    }

    if (filters?.kostentraegerId) {
      whereConditions.push(eq(patients.kostentraegerId, filters.kostentraegerId));
    }

    if (filters?.search) {
      // Full-text search on first_name and last_name
      const searchTerm = `%${filters.search}%`;
      whereConditions.push(
        sql`(${patients.firstName} ILIKE ${searchTerm} OR ${patients.lastName} ILIKE ${searchTerm})`
      );
    }

    const [data, countResult] = await Promise.all([
      db
        .select()
        .from(patients)
        .where(and(...whereConditions))
        .orderBy(desc(patients.createdAt))
        .limit(limit)
        .offset(offset),
      db
        .select({ count: sql<number>`COUNT(*)` })
        .from(patients)
        .where(and(...whereConditions)),
    ]);

    return {
      data,
      total: Number(countResult[0]?.count ?? 0),
    };
  }

  async update(id: string, data: PatientUpdate) {
    const db = await createTenantDb(this.tenantId);

    const updateData: any = {
      updatedAt: new Date(),
    };

    if (data.firstName) updateData.firstName = data.firstName;
    if (data.lastName) updateData.lastName = data.lastName;
    if (data.dateOfBirth) updateData.dateOfBirth = data.dateOfBirth;
    if (data.gender !== undefined) updateData.gender = data.gender;
    if (data.pflegeGrad) updateData.pflegeGrad = data.pflegeGrad;
    if (data.pflegeGradSince) updateData.pflegeGradSince = data.pflegeGradSince;
    if (data.kostentraegerId) updateData.kostentraegerId = data.kostentraegerId;
    if (data.versichertenNummer !== undefined)
      updateData.versichertenNummer = data.versichertenNummer;
    if (data.street) updateData.street = data.street;
    if (data.houseNumber) updateData.houseNumber = data.houseNumber;
    if (data.postalCode) updateData.postalCode = data.postalCode;
    if (data.city) updateData.city = data.city;
    if (data.phone !== undefined) updateData.phone = data.phone;
    if (data.email !== undefined) updateData.email = data.email;
    if (data.emergencyContact !== undefined) updateData.emergencyContact = data.emergencyContact;
    if (data.notes !== undefined) updateData.notes = data.notes;
    if (data.lat !== undefined) updateData.lat = data.lat;
    if (data.lng !== undefined) updateData.lng = data.lng;
    if (data.consentGivenAt !== undefined)
      updateData.consentGivenAt = data.consentGivenAt ? new Date(data.consentGivenAt) : null;

<<<<<<< HEAD
    // GRAAAAAA-1039: Hausarzt
    if (data.hausarztName !== undefined) updateData.hausarztName = data.hausarztName;
    if (data.hausarztAdresse !== undefined) updateData.hausarztAdresse = data.hausarztAdresse;
    if (data.hausarztTelefon !== undefined) updateData.hausarztTelefon = data.hausarztTelefon;
    if (data.hausarztFax !== undefined) updateData.hausarztFax = data.hausarztFax;
    if (data.lanr !== undefined) updateData.lanr = data.lanr;
    // GRAAAAAA-1039: Rechtlicher Vertreter
    if (data.rechtlicherVertreterName !== undefined)
      updateData.rechtlicherVertreterName = data.rechtlicherVertreterName;
    if (data.rechtlicherVertreterTelefon !== undefined)
      updateData.rechtlicherVertreterTelefon = data.rechtlicherVertreterTelefon;
    if (data.vertreterTyp !== undefined) updateData.vertreterTyp = data.vertreterTyp;
    if (data.bevollmaechtigterName !== undefined)
      updateData.bevollmaechtigterName = data.bevollmaechtigterName;
    if (data.bevollmaechtigterTelefon !== undefined)
      updateData.bevollmaechtigterTelefon = data.bevollmaechtigterTelefon;
    if (data.betreuungsbeschlussReferenz !== undefined)
      updateData.betreuungsbeschlussReferenz = data.betreuungsbeschlussReferenz;
    // GRAAAAAA-1039: Kostenträger / Abrechnung
    if (data.kostentraegerTyp !== undefined) updateData.kostentraegerTyp = data.kostentraegerTyp;
    if (data.kassengruppe !== undefined) updateData.kassengruppe = data.kassengruppe;
    if (data.zuzahlungsbefreiung !== undefined)
      updateData.zuzahlungsbefreiung = data.zuzahlungsbefreiung;
    if (data.zuzahlungsbefreiungBis !== undefined)
      updateData.zuzahlungsbefreiungBis = data.zuzahlungsbefreiungBis;
    if (data.genehmigungsNummer !== undefined)
      updateData.genehmigungsNummer = data.genehmigungsNummer;
    if (data.genehmigteStundenProWoche !== undefined)
      updateData.genehmigteStundenProWoche = data.genehmigteStundenProWoche;
    if (data.versichertenGruppenSchluessel !== undefined)
      updateData.versichertenGruppenSchluessel = data.versichertenGruppenSchluessel;
    if (data.bewertungsinstanz !== undefined) updateData.bewertungsinstanz = data.bewertungsinstanz;
    // GRAAAAAA-1040: MDK-Audit — Diagnose
    if (data.icdCodes !== undefined) updateData.icdCodes = data.icdCodes;
    if (data.allergien !== undefined) updateData.allergien = data.allergien;
    if (data.kontraindikationen !== undefined)
      updateData.kontraindikationen = data.kontraindikationen;
    if (data.medikamente !== undefined) updateData.medikamente = data.medikamente;
    // GRAAAAAA-1040: MDK-Audit — Pflegezustand
    if (data.mobilitaet !== undefined) updateData.mobilitaet = data.mobilitaet;
    if (data.hilfsmittel !== undefined) updateData.hilfsmittel = data.hilfsmittel;
    if (data.hygienebedarf !== undefined) updateData.hygienebedarf = data.hygienebedarf;
    if (data.ernaehrungsform !== undefined) updateData.ernaehrungsform = data.ernaehrungsform;
    if (data.schluckstoerung !== undefined) updateData.schluckstoerung = data.schluckstoerung;
    // GRAAAAAA-1040: MDK-Audit — Kognition / Risiken
    if (data.kommunikation !== undefined) updateData.kommunikation = data.kommunikation;
    if (data.kognitiverStatus !== undefined) updateData.kognitiverStatus = data.kognitiverStatus;
    if (data.sturzrisiko !== undefined) updateData.sturzrisiko = data.sturzrisiko;
    if (data.dekubitusrisiko !== undefined) updateData.dekubitusrisiko = data.dekubitusrisiko;
    // GRAAAAAA-1040: MDK-Audit — Rechtliche Dokumente
    if (data.vorsorgevollmachtDatum !== undefined)
      updateData.vorsorgevollmachtDatum = data.vorsorgevollmachtDatum;
    if (data.patientenverfuegungVorhanden !== undefined)
      updateData.patientenverfuegungVorhanden = data.patientenverfuegungVorhanden;
    if (data.patientenverfuegungDatum !== undefined)
      updateData.patientenverfuegungDatum = data.patientenverfuegungDatum;
    if (data.betreuungsgerichtBez !== undefined)
      updateData.betreuungsgerichtBez = data.betreuungsgerichtBez;
    if (data.betreuungsgerichtAz !== undefined)
      updateData.betreuungsgerichtAz = data.betreuungsgerichtAz;
    if (data.naechsterAngehoerigeName !== undefined)
      updateData.naechsterAngehoerigeName = data.naechsterAngehoerigeName;

=======
>>>>>>> develop
    const result = await db
      .update(patients)
      .set(updateData)
      .where(and(eq(patients.id, id), eq(patients.tenantId, this.tenantId)))
      .returning();

    return result[0];
  }

  async softDelete(id: string) {
    const db = await createTenantDb(this.tenantId);

    const result = await db
      .update(patients)
      .set({ deletedAt: new Date() } as any)
      .where(and(eq(patients.id, id), eq(patients.tenantId, this.tenantId)))
      .returning();

    return result[0];
  }
}
