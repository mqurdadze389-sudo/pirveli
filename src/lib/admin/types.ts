import type { FormState } from "@/lib/validation/auth";
import type { StoredImage } from "@/lib/repos/types";
import type { FieldKind } from "./collections";

/** A field ready to draw in the (client) form or filter bar: strings only, never a secret's value. */
export type FormField = {
  path: string;
  kind: FieldKind;
  label: string;
  hint?: string;
  required: boolean;
  /** Current value as typed in the input ("" for none, and always "" for secret and password). */
  value: string;
  /** boolean, enum and category. */
  choices?: { value: string; label: string }[];
  /** images. */
  max?: number;
  images?: StoredImage[];
};

/** A value ready to show. `href` links a reference to its record; `badge` marks enums and booleans. */
export type Shown = { path: string; label: string; text: string; href?: string; badge?: boolean; pre?: boolean; images?: string[] };

export type ListedRecord = { id: string; title: string; cells: Shown[] };
export type RecordList = { rows: ListedRecord[]; total: number; page: number; pages: number };

export type CollectionStats = {
  slug: string;
  total: number;
  /** Added in the last 30 days; null when the collection keeps no dates. */
  recent: number | null;
  /** Null when the server does not report storage figures. */
  bytes: number | null;
  indexes: number | null;
  groups: { value: string; label: string; count: number }[];
};

export type SaveResult = { id: string } | FormState;
