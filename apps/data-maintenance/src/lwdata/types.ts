import type { Generated, Insertable, Selectable, Updateable } from "kysely";
import type { FeedbackRequestTable } from "../feedback/schema.js";
import type { Interest } from "./schema.js";

export interface Database {
  parlamentarier: PersonTable;
  organisation: OrganisationTable;
  interessenbindung: InterestTable;
  interessenbindung_jahr: InterestYearlyTable;
  feedback_requests: FeedbackRequestTable;
}

export interface PersonTable {
  id: Generated<number>;
  vorname: string;
  nachname: string;
  arbeitssprache: "de" | "fr";
  autorisiert_datum: string;
  im_rat_bis: Date;
  email: string;
}
export type DbPerson = Selectable<PersonTable>;
export type DbNewPerson = Insertable<PersonTable>;
export type DbPersonUpdate = Updateable<PersonTable>;

export interface OrganisationTable {
  id: Generated<number>;
  name_de: string;
  rechtsform: string;
}
export type DbOrganisation = Selectable<OrganisationTable>;
export type DbNewOrganisation = Insertable<OrganisationTable>;
export type DbOrganisationUpdate = Updateable<OrganisationTable>;

export interface InterestTable {
  id: Generated<number>;
  art: Interest["kind"];
  funktion_im_gremium: Interest["function"];
  parlamentarier_id: number;
  organisation_id: number;
  hauptberuflich: number;
}
export type DbInterest = Selectable<InterestTable>;
export type DbNewInterest = Insertable<InterestTable>;
export type DbInterestUpdate = Updateable<InterestTable>;

export interface InterestYearlyTable {
  id: Generated<number>;
  interessenbindung_id: number;
  jahr: number;
  beschreibung: string;
  verguetung: number;
}
export type DbInterestYearly = Selectable<InterestYearlyTable>;
export type DbNewInterestYearly = Insertable<InterestYearlyTable>;
export type DbInterestYearlyUpdate = Updateable<InterestYearlyTable>;
