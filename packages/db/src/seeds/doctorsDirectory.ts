import { db } from "../client.js";
import { doctorsDirectory } from "../schema/index.js";

const NACHNAMEN = [
  "Müller", "Schmidt", "Schneider", "Fischer", "Weber", "Meyer", "Wagner", "Becker", "Hoffmann",
  "Schäfer", "Koch", "Bauer", "Richter", "Klein", "Wolf", "Schröder", "Neumann", "Schwarz",
  "Zimmermann", "Braun", "Krüger", "Hofmann", "Hartmann", "Lange", "Schmitt", "Werner",
  "Schmitz", "Krause", "Meier", "Lehmann", "Schmid", "Schulze", "Maier", "Köhler", "Herrmann",
  "König", "Walter", "Mayer", "Huber", "Kaiser", "Fuchs", "Peters", "Lang", "Scholz", "Möller",
  "Weiß", "Jung", "Hahn", "Schubert", "Vogel", "Friedrich", "Keller", "Günther", "Frank",
  "Berger", "Winkler", "Roth", "Beck", "Lorenz", "Baumann", "Franke", "Albrecht", "Schuster",
  "Simon", "Ludwig", "Böhm", "Winter", "Kraus", "Martin", "Schumacher", "Krämer", "Vogt",
  "Stein", "Jäger", "Otto", "Sommer", "Groß", "Seidel", "Heinrich", "Brandt", "Haas", "Schreiber",
  "Graf", "Schulte", "Dietrich", "Ziegler", "Kuhn", "Kühn", "Pohl", "Engel", "Horn", "Busch",
  "Bergmann", "Thomas", "Voigt", "Sauer", "Arnold", "Wolff", "Pfeiffer",
];

const VORNAMEN = [
  "Anna", "Bernd", "Claudia", "Dieter", "Eva", "Frank", "Gabi", "Hans", "Ingrid", "Jürgen",
  "Karin", "Lars", "Maria", "Norbert", "Olga", "Peter", "Rita", "Stefan", "Tanja", "Uwe",
  "Vera", "Wolfgang", "Xenia", "Yvonne", "Zoran",
  "Alexander", "Barbara", "Christian", "Daniela", "Eckhard", "Franziska", "Georg", "Heike",
  "Ilse", "Jakob", "Katrin", "Ludwig", "Martina", "Nikolaus", "Ottilie", "Paul", "Regina",
  "Sebastian", "Theresa", "Ulrich", "Vanessa", "Wilhelm", "Xaver", "Yara", "Zita",
];

const FACHGEBIETE = [
  "Allgemeinmedizin", "Innere Medizin", "Kardiologie", "Pädiatrie", "Gynäkologie",
  "Orthopädie", "Neurologie", "Psychiatrie", "Dermatologie", "HNO",
  "Augenheilkunde", "Urologie", "Chirurgie", "Radiologie", "Anästhesiologie",
  "Gastroenterologie", "Pulmologie", "Onkologie", "Rheumatologie", "Endokrinologie",
  "Diabetologie", "Nephrologie", "Angiologie", "Sportmedizin", "Notfallmedizin",
  "Schmerztherapie", "Psychotherapie", "Kinder- und Jugendpsychiatrie", "Nuklearmedizin",
  "Strahlentherapie", "Humangenetik", "Labormedizin", "Mikrobiologie", "Pathologie",
  "Rechtsmedizin", "Arbeitsmedizin", "Pharmakologie", "Transfusionsmedizin", "Palliativmedizin",
  "Geriatrie",
];

type CityEntry = { city: string; postalCode: string; bundesland: string };

const CITIES: CityEntry[] = [
  { city: "Berlin", postalCode: "10117", bundesland: "Berlin" },
  { city: "Berlin", postalCode: "10711", bundesland: "Berlin" },
  { city: "Berlin", postalCode: "14059", bundesland: "Berlin" },
  { city: "Berlin", postalCode: "10785", bundesland: "Berlin" },
  { city: "Berlin", postalCode: "10707", bundesland: "Berlin" },
  { city: "Hamburg", postalCode: "20354", bundesland: "Hamburg" },
  { city: "Hamburg", postalCode: "20095", bundesland: "Hamburg" },
  { city: "München", postalCode: "80331", bundesland: "Bayern" },
  { city: "München", postalCode: "80802", bundesland: "Bayern" },
  { city: "München", postalCode: "80539", bundesland: "Bayern" },
  { city: "München", postalCode: "80333", bundesland: "Bayern" },
  { city: "Düsseldorf", postalCode: "40212", bundesland: "NRW" },
  { city: "Düsseldorf", postalCode: "40210", bundesland: "NRW" },
  { city: "Düsseldorf", postalCode: "40213", bundesland: "NRW" },
  { city: "Köln", postalCode: "50667", bundesland: "NRW" },
  { city: "Köln", postalCode: "50670", bundesland: "NRW" },
  { city: "Frankfurt", postalCode: "60311", bundesland: "Hessen" },
  { city: "Frankfurt", postalCode: "60329", bundesland: "Hessen" },
  { city: "Stuttgart", postalCode: "70173", bundesland: "Baden-Württemberg" },
  { city: "Stuttgart", postalCode: "70190", bundesland: "Baden-Württemberg" },
  { city: "Dresden", postalCode: "01067", bundesland: "Sachsen" },
  { city: "Dresden", postalCode: "01099", bundesland: "Sachsen" },
  { city: "Leipzig", postalCode: "04109", bundesland: "Sachsen" },
  { city: "Leipzig", postalCode: "04105", bundesland: "Sachsen" },
  { city: "Bremen", postalCode: "28195", bundesland: "Bremen" },
  { city: "Bremen", postalCode: "28203", bundesland: "Bremen" },
  { city: "Hannover", postalCode: "30159", bundesland: "Niedersachsen" },
  { city: "Hannover", postalCode: "30161", bundesland: "Niedersachsen" },
  { city: "Nürnberg", postalCode: "90402", bundesland: "Bayern" },
  { city: "Nürnberg", postalCode: "90408", bundesland: "Bayern" },
  { city: "Dortmund", postalCode: "44135", bundesland: "NRW" },
  { city: "Dortmund", postalCode: "44137", bundesland: "NRW" },
  { city: "Essen", postalCode: "45127", bundesland: "NRW" },
  { city: "Essen", postalCode: "45128", bundesland: "NRW" },
  { city: "Bonn", postalCode: "53111", bundesland: "NRW" },
  { city: "Bonn", postalCode: "53113", bundesland: "NRW" },
  { city: "Mannheim", postalCode: "68159", bundesland: "Baden-Württemberg" },
  { city: "Mannheim", postalCode: "68161", bundesland: "Baden-Württemberg" },
  { city: "Karlsruhe", postalCode: "76131", bundesland: "Baden-Württemberg" },
  { city: "Karlsruhe", postalCode: "76133", bundesland: "Baden-Württemberg" },
  { city: "Augsburg", postalCode: "86150", bundesland: "Bayern" },
  { city: "Augsburg", postalCode: "86152", bundesland: "Bayern" },
  { city: "Wiesbaden", postalCode: "65183", bundesland: "Hessen" },
  { city: "Wiesbaden", postalCode: "65185", bundesland: "Hessen" },
  { city: "Münster", postalCode: "48143", bundesland: "NRW" },
  { city: "Münster", postalCode: "48145", bundesland: "NRW" },
  { city: "Bielefeld", postalCode: "33602", bundesland: "NRW" },
  { city: "Bielefeld", postalCode: "33604", bundesland: "NRW" },
  { city: "Braunschweig", postalCode: "38100", bundesland: "Niedersachsen" },
  { city: "Kiel", postalCode: "24103", bundesland: "Schleswig-Holstein" },
  { city: "Kiel", postalCode: "24105", bundesland: "Schleswig-Holstein" },
  { city: "Magdeburg", postalCode: "39104", bundesland: "Sachsen-Anhalt" },
  { city: "Magdeburg", postalCode: "39106", bundesland: "Sachsen-Anhalt" },
  { city: "Erfurt", postalCode: "99084", bundesland: "Thüringen" },
  { city: "Erfurt", postalCode: "99086", bundesland: "Thüringen" },
  { city: "Rostock", postalCode: "18055", bundesland: "Mecklenburg-Vorpommern" },
  { city: "Rostock", postalCode: "18057", bundesland: "Mecklenburg-Vorpommern" },
  { city: "Potsdam", postalCode: "14467", bundesland: "Brandenburg" },
  { city: "Potsdam", postalCode: "14469", bundesland: "Brandenburg" },
  { city: "Mainz", postalCode: "55116", bundesland: "Rheinland-Pfalz" },
  { city: "Mainz", postalCode: "55118", bundesland: "Rheinland-Pfalz" },
  { city: "Saarbrücken", postalCode: "66111", bundesland: "Saarland" },
  { city: "Saarbrücken", postalCode: "66113", bundesland: "Saarland" },
  { city: "Heidelberg", postalCode: "69115", bundesland: "Baden-Württemberg" },
  { city: "Heidelberg", postalCode: "69117", bundesland: "Baden-Württemberg" },
  { city: "Regensburg", postalCode: "93047", bundesland: "Bayern" },
  { city: "Regensburg", postalCode: "93049", bundesland: "Bayern" },
  { city: "Würzburg", postalCode: "97070", bundesland: "Bayern" },
  { city: "Würzburg", postalCode: "97072", bundesland: "Bayern" },
  { city: "Freiburg", postalCode: "79098", bundesland: "Baden-Württemberg" },
  { city: "Freiburg", postalCode: "79100", bundesland: "Baden-Württemberg" },
  { city: "Lübeck", postalCode: "23552", bundesland: "Schleswig-Holstein" },
  { city: "Lübeck", postalCode: "23554", bundesland: "Schleswig-Holstein" },
  { city: "Osnabrück", postalCode: "49074", bundesland: "Niedersachsen" },
  { city: "Osnabrück", postalCode: "49076", bundesland: "Niedersachsen" },
  { city: "Oldenburg", postalCode: "26122", bundesland: "Niedersachsen" },
  { city: "Oldenburg", postalCode: "26123", bundesland: "Niedersachsen" },
  { city: "Kassel", postalCode: "34117", bundesland: "Hessen" },
  { city: "Kassel", postalCode: "34119", bundesland: "Hessen" },
  { city: "Göttingen", postalCode: "37073", bundesland: "Niedersachsen" },
  { city: "Göttingen", postalCode: "37075", bundesland: "Niedersachsen" },
  { city: "Aachen", postalCode: "52062", bundesland: "NRW" },
  { city: "Aachen", postalCode: "52064", bundesland: "NRW" },
  { city: "Koblenz", postalCode: "56068", bundesland: "Rheinland-Pfalz" },
  { city: "Koblenz", postalCode: "56070", bundesland: "Rheinland-Pfalz" },
  { city: "Trier", postalCode: "54290", bundesland: "Rheinland-Pfalz" },
  { city: "Trier", postalCode: "54292", bundesland: "Rheinland-Pfalz" },
  { city: "Halle", postalCode: "06108", bundesland: "Sachsen-Anhalt" },
  { city: "Halle", postalCode: "06110", bundesland: "Sachsen-Anhalt" },
  { city: "Chemnitz", postalCode: "09111", bundesland: "Sachsen" },
  { city: "Chemnitz", postalCode: "09113", bundesland: "Sachsen" },
  { city: "Jena", postalCode: "07743", bundesland: "Thüringen" },
  { city: "Jena", postalCode: "07745", bundesland: "Thüringen" },
  { city: "Cottbus", postalCode: "03046", bundesland: "Brandenburg" },
  { city: "Cottbus", postalCode: "03048", bundesland: "Brandenburg" },
  { city: "Schwerin", postalCode: "19053", bundesland: "Mecklenburg-Vorpommern" },
  { city: "Schwerin", postalCode: "19055", bundesland: "Mecklenburg-Vorpommern" },
];

const STREETS = [
  "Hauptstraße", "Bahnhofstraße", "Kirchstraße", "Schulstraße", "Gartenstraße",
  "Bergstraße", "Ringstraße", "Friedhofstraße", "Lindenstraße", "Feldstraße",
  "Dorfstraße", "Waldstraße", "Bachstraße", "Industriestraße", "Goethestraße",
  "Schillerstraße", "Lessingstraße", "Kastanienstraße", "Akazienstraße", "Birkenweg",
];

function generateDoctor(seed: number): {
  lanr: string;
  bsnr: string;
  vorname: string;
  nachname: string;
  fachgebiet: string;
  praxisName: string;
  street: string;
  postalCode: string;
  city: string;
  phone: string;
  bundesland: string;
} {
  const nachname = NACHNAMEN[seed % NACHNAMEN.length]!;
  const vorname = VORNAMEN[Math.floor(seed / NACHNAMEN.length) % VORNAMEN.length]!;
  const fachgebiet = FACHGEBIETE[(seed * 7) % FACHGEBIETE.length]!;
  const cityEntry = CITIES[(seed * 11) % CITIES.length]!;
  const praxisName = `${fachgebiet} ${nachname}`;
  const street = `${STREETS[seed % STREETS.length]!} ${(seed % 150) + 1}`;
  const areaCode = String(seed % 1000).padStart(3, "0");
  const lineNumber = String((seed * 7) % 10000).padStart(4, "0");
  const phone = `+49 ${areaCode}-${lineNumber}${String(seed % 100).padStart(2, "0")}${String((seed * 3) % 100).padStart(2, "0")}`;

  return {
    lanr: String(400000000 + seed).padStart(9, "4"),
    bsnr: String(900000000 + (seed * 13) % 100000000).padStart(9, "9"),
    vorname,
    nachname,
    fachgebiet,
    praxisName,
    street,
    postalCode: cityEntry.postalCode,
    city: cityEntry.city,
    phone,
    bundesland: cityEntry.bundesland,
  };
}

const TARGET_COUNT = 1500;

const doctorsData = Array.from({ length: TARGET_COUNT }, (_, i) => generateDoctor(i));

export async function seedDoctorsDirectory() {
  const existing = await db.select({ id: doctorsDirectory.id }).from(doctorsDirectory).limit(1);
  if (existing.length > 0) {
    console.log("Doctors directory already seeded, skipping");
    return;
  }

  await db.insert(doctorsDirectory).values(doctorsData);
  console.log(`Seeded ${doctorsData.length} doctors directory entries`);
}
