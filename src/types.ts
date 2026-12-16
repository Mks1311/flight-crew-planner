export interface Leg {
  id: string;
  origin: string;
  destination: string;
  depart: number;
  arrive: number;
}

export interface Update {
  name: string;
  leg: string;
  depart: number;
  arrive: number;
}

export interface Timetable {
  legs: readonly Leg[];
  proposals: Readonly<Record<string, readonly string[]>>;
}

export interface PlannerInput extends Timetable {
  updates: readonly Update[];
}

export interface Plan {
  snapshot: string;
  selected: string[];
  uncovered: string[];
  status: "COMPLETE" | "PARTIAL";
}
