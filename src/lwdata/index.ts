import mariadb from "mariadb";
import { config } from "../config.ts";
import {
  interestSchema,
  personSchema,
  type Compsensation,
  type Interest,
  type Person,
} from "./schema.ts";
import { Kysely } from "kysely";
import type { Database, DbPerson } from "./types.ts";
import { MariadbDialect } from "kysely-mariadb";

export type Paginated<T = unknown> = {
  data: T;
  page: number;
  total: bigint;
  hasPrevious: boolean;
  hasNext: boolean;
};

const INTEREST_TABLE_SORT_ORDER: Record<Compsensation["type"], number> = {
  paid: 0,
  paidUnknown: -1,
  volunteer: 1,
  payingMember: 2, // payingMember is shown in separate table
};
let _db: Kysely<Database>;

export function db(): Kysely<Database> {
  if (!_db) {
    const dialect = new MariadbDialect({
      mariadb: mariadb.createPool({
        host: config().db_host,
        user: config().db_user,
        password: config().db_password,
        database: "lobbywat_lobbywatch",
        connectionLimit: 5,
      }),
    });

    _db = new Kysely<Database>({
      dialect,
      log: ["query"],
    });
  }
  return _db;
}

export async function getActivePersons(options: {
  page: { num: number; size: number };
  orderBy: { name: keyof DbPerson; order: "asc" | "desc" };
}): Promise<Paginated<Array<Person>>> {
  const unlimitedQuery = db()
    .selectFrom("parlamentarier")
    .select([
      "id",
      "vorname",
      "nachname",
      "arbeitssprache",
      "autorisiert_datum",
      "email",
    ])
    .where("im_rat_bis", "is", null)
    .orderBy(options.orderBy.name, options.orderBy.order);

  const count = await unlimitedQuery
    .clearSelect()
    .select(db().fn.countAll().as("count"))
    .executeTakeFirstOrThrow();

  const offset = (options.page.num - 1) * options.page.size;
  const rows = await unlimitedQuery
    .limit(options.page.size)
    .offset(offset)
    .execute();

  const persons = personSchema.array().parse(
    rows.map((row) => ({
      type: "mp",
      id: row.id,
      firstName: row.vorname,
      lastName: row.nachname,
      contactLanguage: row.arbeitssprache,
      lastFeedbackAt: row.autorisiert_datum,
      email: row.email,
    })),
  );

  const total = BigInt(count.count);
  const hasPrevious = options.page.num > 1;
  const hasNext = offset + options.page.size < total;

  return {
    page: options.page.num,
    total,
    hasPrevious,
    hasNext,
    data: persons,
  };
}

export async function getPerson(
  id: Person["id"],
  type: Person["type"],
): Promise<Person> {
  const person = await db()
    .selectFrom("parlamentarier")
    .select(["id", "vorname", "nachname", "arbeitssprache", "email"])
    .where("id", "=", id)
    .executeTakeFirstOrThrow();
  return personSchema.parse({
    type,
    id: person.id,
    firstName: person.vorname,
    lastName: person.nachname,
    contactLanguage: person.arbeitssprache,
    email: person.email,
  });
}

export async function getInterests(
  personId: number,
): Promise<{ memberships: Interest[]; mandates: Interest[] }> {
  const year = new Date().getFullYear() - 1; // TODO assuming feedbacks are requested in late winter/early spring
  const rows = await db()
    .selectFrom("interessenbindung")
    .innerJoin(
      "organisation",
      "organisation.id",
      "interessenbindung.organisation_id",
    )
    .innerJoin(
      "interessenbindung_jahr",
      "interessenbindung_jahr.interessenbindung_id",
      "interessenbindung.id",
    )
    .select([
      "interessenbindung.id",
      "interessenbindung.art",
      "interessenbindung.funktion_im_gremium",
      "interessenbindung.hauptberuflich",
      "organisation.name_de as org_name_de",
      "organisation.rechtsform as org_legal_form",
      "interessenbindung_jahr.beschreibung",
      "interessenbindung_jahr.verguetung",
    ])
    .where(({ eb, and }) =>
      and([
        eb("interessenbindung_jahr.jahr", "=", year),
        eb("parlamentarier_id", "=", personId),
      ]),
    )
    .execute();

  const interests = interestSchema.array().parse(
    rows.map((row) => ({
      id: row.id,
      kind: row.art,
      function: row.funktion_im_gremium,
      organisation: { name: row.org_name_de, legalForm: row.org_legal_form },
      compensation: {
        type: getCompensationType(row.verguetung),
        description: cleanBeschreibung(row.beschreibung),
        amount: row.verguetung,
      },
      mainOccupation: row.hauptberuflich,
    })),
  );

  return {
    memberships: interests.filter(isSimpleMembership),
    mandates: interests
      .filter((interest) => !isSimpleMembership(interest))
      .sort(
        (a, b) =>
          INTEREST_TABLE_SORT_ORDER[a.compensation.type] -
          a.mainOccupation -
          (INTEREST_TABLE_SORT_ORDER[b.compensation.type] - b.mainOccupation),
      ),
  };
}

function isSimpleMembership(interest: Interest) {
  return (
    interest.kind === "mitglied" &&
    interest.function === null &&
    interest.compensation.type === "payingMember"
  );
}

function getCompensationType(verguetung: number): Compsensation["type"] {
  switch (verguetung) {
    case -1:
      return "payingMember";
    case 0:
      return "volunteer";
    case 1:
      return "paidUnknown";
    default:
      return "paid";
  }
}

function cleanBeschreibung(beschreibung: string): string | null {
  // do not return redundant descriptions, i.e.d those which are already encoded in the compensation itself, see formatCompensation() above
  if (
    beschreibung === "Bezahlt" ||
    beschreibung === "Bezahlendes Mitglied" ||
    beschreibung === "Ehrenamtlich"
  ) {
    return null;
  }
  return beschreibung;
}
