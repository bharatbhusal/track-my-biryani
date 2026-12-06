import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type {
  AuditFilterCriteria,
  BucketFilterCriteria,
  BucketSelection,
  CategoryFilterCriteria,
  CategorySelection,
  DateFilter,
  ExpenseFilterCriteria,
  OwnerSelection,
  PaginationCriteria,
  SortCriteria,
  SortDirection,
} from "@/constants/types/search.types";

export type FilterVariant =
  "expenses" | "expense" | "categories" | "category" | "buckets" | "bucket" | "logs";

type VariantCriteriaMap = {
  expenses: ExpenseFilterCriteria;
  expense: ExpenseFilterCriteria;
  categories: CategoryFilterCriteria;
  category: ExpenseFilterCriteria;
  buckets: BucketFilterCriteria;
  bucket: ExpenseFilterCriteria;
  logs: AuditFilterCriteria;
};

type VariantState<V extends FilterVariant> = {
  filterCriteria: VariantCriteriaMap[V];
  sortCriteria: SortCriteria;
  pagination: PaginationCriteria;
};

export type FiltersByVariant = {
  [V in FilterVariant]: VariantState<V>;
};

// The reducers below toggle fields that only some variants carry (bucket,
// owner, hasNotes, …). One widened view keeps that per-variant probing typed
// without casts scattered through every case.
type MutableVariantState = {
  filterCriteria: Record<string, unknown>;
  sortCriteria: SortCriteria;
  pagination: PaginationCriteria;
};

function variantState(
  state: FiltersByVariant,
  variant: FilterVariant,
): MutableVariantState | undefined {
  return state[variant] as unknown as MutableVariantState | undefined;
}

const defaultExpenseCriteria: ExpenseFilterCriteria = {
  bucket: { preset: "ALL" },
  category: { preset: "ALL" },
  owner: { preset: "ALL" },
  date: { preset: "THIS_MONTH" },
};

const defaultCategoryCriteria: CategoryFilterCriteria = {
  bucket: { preset: "ALL" },
  owner: { preset: "ALL" },
  date: { preset: "THIS_MONTH" },
};

const defaultBucketCriteria: BucketFilterCriteria = {
  date: { preset: "THIS_MONTH" },
};

const defaultAuditCriteria: AuditFilterCriteria = {
  bucket: { preset: "ALL" },
  owner: { preset: "ALL" },
  date: { preset: "THIS_MONTH" },
};

const defaultPagination: PaginationCriteria = { page: 1, pageSize: 20 };

function paginationFor(): PaginationCriteria {
  return { ...defaultPagination };
}

function sortFor(variant: FilterVariant): SortCriteria {
  switch (variant) {
    case "expenses":
    case "expense":
    case "category":
    case "bucket":
      return { field: "paidAt", direction: "DESC" };
    case "categories":
      return { field: "amount", direction: "DESC" };
    case "buckets":
      return { field: "totalAmount", direction: "DESC" };
    case "logs":
      return { field: "timestamp", direction: "DESC" };
    default:
      return { field: "paidAt", direction: "DESC" };
  }
}

function selectionFor(
  preset: BucketSelection["preset"] | CategorySelection["preset"] | OwnerSelection["preset"],
  ids: string[],
): BucketSelection | CategorySelection | OwnerSelection {
  if (preset === "MULTIPLE") return { preset, ids } as BucketSelection;
  return { preset } as BucketSelection;
}

export const initialFiltersState: FiltersByVariant = {
  expenses: {
    filterCriteria: { ...defaultExpenseCriteria },
    sortCriteria: sortFor("expenses"),
    pagination: paginationFor(),
  },
  expense: {
    filterCriteria: { ...defaultExpenseCriteria },
    sortCriteria: sortFor("expense"),
    pagination: paginationFor(),
  },
  categories: {
    filterCriteria: { ...defaultCategoryCriteria },
    sortCriteria: sortFor("categories"),
    pagination: paginationFor(),
  },
  category: {
    filterCriteria: { ...defaultExpenseCriteria },
    sortCriteria: sortFor("category"),
    pagination: paginationFor(),
  },
  buckets: {
    filterCriteria: { ...defaultBucketCriteria },
    sortCriteria: sortFor("buckets"),
    pagination: paginationFor(),
  },
  bucket: {
    filterCriteria: { ...defaultExpenseCriteria },
    sortCriteria: sortFor("bucket"),
    pagination: paginationFor(),
  },
  logs: {
    filterCriteria: { ...defaultAuditCriteria },
    sortCriteria: sortFor("logs"),
    pagination: paginationFor(),
  },
};

// ponytail: per-variant isolated state — each FilterVariant owns its criteria/sort/pagination
const filtersSlice = createSlice({
  name: "filters",
  initialState: initialFiltersState as FiltersByVariant,
  reducers: {
    setBucketFilter(
      state,
      action: PayloadAction<{
        variant: FilterVariant;
        preset: BucketSelection["preset"];
        ids: string[];
      }>,
    ) {
      const v = action.payload.variant;
      const s = variantState(state, v);
      if (!s || !("bucket" in s.filterCriteria)) return;
      s.filterCriteria.bucket = selectionFor(action.payload.preset, action.payload.ids);
      s.pagination.page = 1;
    },
    setCategoryFilter(
      state,
      action: PayloadAction<{
        variant: FilterVariant;
        preset: CategorySelection["preset"];
        ids: string[];
      }>,
    ) {
      const v = action.payload.variant;
      const s = variantState(state, v);
      if (!s || !("category" in s.filterCriteria)) return;
      s.filterCriteria.category = selectionFor(action.payload.preset, action.payload.ids);
      s.pagination.page = 1;
    },
    setOwnerFilter(
      state,
      action: PayloadAction<{
        variant: FilterVariant;
        preset: OwnerSelection["preset"];
        ids: string[];
      }>,
    ) {
      const v = action.payload.variant;
      const s = variantState(state, v);
      if (!s || !("owner" in s.filterCriteria)) return;
      s.filterCriteria.owner = selectionFor(action.payload.preset, action.payload.ids);
      s.pagination.page = 1;
    },
    setDateFilter(
      state,
      action: PayloadAction<{
        variant: FilterVariant;
        date: DateFilter;
      }>,
    ) {
      const v = action.payload.variant;
      const s = variantState(state, v);
      if (!s || !("date" in s.filterCriteria)) return;
      s.filterCriteria.date = action.payload.date;
      s.pagination.page = 1;
    },
    setSort(
      state,
      action: PayloadAction<{
        variant: FilterVariant;
        field: string;
        direction: SortDirection;
      }>,
    ) {
      const v = action.payload.variant;
      const s = variantState(state, v);
      if (!s) return;
      s.sortCriteria = { field: action.payload.field, direction: action.payload.direction };
      s.pagination.page = 1;
    },
    setPage(state, action: PayloadAction<{ variant: FilterVariant; page: number }>) {
      const v = action.payload.variant;
      const s = variantState(state, v);
      if (!s) return;
      s.pagination.page = action.payload.page;
    },
    setHasNotes(
      state,
      action: PayloadAction<{ variant: FilterVariant; value: boolean | undefined }>,
    ) {
      const v = action.payload.variant;
      const s = variantState(state, v);
      if (!s) return;
      if (v === "expenses" || v === "expense" || v === "category" || v === "bucket") {
        s.filterCriteria.hasNotes = action.payload.value;
        s.pagination.page = 1;
      }
    },
    setHasLocation(
      state,
      action: PayloadAction<{ variant: FilterVariant; value: boolean | undefined }>,
    ) {
      const v = action.payload.variant;
      const s = variantState(state, v);
      if (!s) return;
      if (v === "expenses" || v === "expense" || v === "category" || v === "bucket") {
        s.filterCriteria.hasLocation = action.payload.value;
        s.pagination.page = 1;
      }
    },
    setSearch(state, action: PayloadAction<{ variant: FilterVariant; q: string | undefined }>) {
      const v = action.payload.variant;
      const s = variantState(state, v);
      if (!s) return;
      s.filterCriteria.q = action.payload.q;
      s.pagination.page = 1;
    },
    clearBucketFilter(state, action: PayloadAction<{ variant: FilterVariant }>) {
      const v = action.payload.variant;
      const s = variantState(state, v);
      if (!s || !("bucket" in s.filterCriteria)) return;
      // personal default was previous clear -> now ALL for generic
      if (v === "expenses" || v === "expense" || v === "category" || v === "bucket") {
        s.filterCriteria.bucket = { preset: "PERSONAL" };
      } else {
        s.filterCriteria.bucket = { preset: "ALL" };
      }
      s.pagination.page = 1;
    },
    clearCategoryFilter(state, action: PayloadAction<{ variant: FilterVariant }>) {
      const v = action.payload.variant;
      const s = variantState(state, v);
      if (!s || !("category" in s.filterCriteria)) return;
      s.filterCriteria.category = { preset: "ALL" };
      s.pagination.page = 1;
    },
    clearOwnerFilter(state, action: PayloadAction<{ variant: FilterVariant }>) {
      const v = action.payload.variant;
      const s = variantState(state, v);
      if (!s || !("owner" in s.filterCriteria)) return;
      if (v === "buckets") {
        s.filterCriteria.owner = undefined;
      } else {
        s.filterCriteria.owner = { preset: "ALL" };
      }
      s.pagination.page = 1;
    },
    clearDateFilter(state, action: PayloadAction<{ variant: FilterVariant }>) {
      const v = action.payload.variant;
      const s = variantState(state, v);
      if (!s || !("date" in s.filterCriteria)) return;
      s.filterCriteria.date = { preset: "THIS_MONTH" };
      s.pagination.page = 1;
    },
    clearSort(state, action: PayloadAction<{ variant: FilterVariant }>) {
      const v = action.payload.variant;
      const s = variantState(state, v);
      if (!s) return;
      s.sortCriteria = sortFor(v);
      s.pagination.page = 1;
    },
    clearAdditionalFilters(state, action: PayloadAction<{ variant: FilterVariant }>) {
      const v = action.payload.variant;
      const s = variantState(state, v);
      if (!s) return;
      if ("hasNotes" in s.filterCriteria) s.filterCriteria.hasNotes = undefined;
      if ("hasLocation" in s.filterCriteria) s.filterCriteria.hasLocation = undefined;
      s.pagination.page = 1;
    },
    clearAllFilters(state, action: PayloadAction<{ variant: FilterVariant }>) {
      const s = variantState(state, action.payload.variant);
      const initial = initialFiltersState[action.payload.variant];
      if (!s || !initial) return;
      s.filterCriteria = { ...initial.filterCriteria };
      s.sortCriteria = { ...initial.sortCriteria };
      s.pagination = { ...initial.pagination };
    },
    clearAllVariants() {
      return { ...initialFiltersState } as FiltersByVariant;
    },
  },
});

export const {
  setBucketFilter,
  setCategoryFilter,
  setOwnerFilter,
  setDateFilter,
  setSort,
  setPage,
  setHasNotes,
  setHasLocation,
  setSearch,
  clearBucketFilter,
  clearCategoryFilter,
  clearOwnerFilter,
  clearDateFilter,
  clearSort,
  clearAdditionalFilters,
  clearAllFilters,
  clearAllVariants,
} = filtersSlice.actions;
export default filtersSlice.reducer;
