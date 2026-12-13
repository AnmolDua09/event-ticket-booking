import { useState } from "react";
import { EVENT_CATEGORIES, type SearchCriteria } from "../api/types";
import { Button, Field, inputClass } from "./ui";

const EMPTY: Required<SearchCriteria> = { q: "", category: "", from: "", to: "", minPrice: "", maxPrice: "" };

/** Drops empty values so only real filters reach the API. */
const compact = (criteria: SearchCriteria): SearchCriteria =>
  Object.fromEntries(Object.entries(criteria).filter(([, v]) => v !== "" && v !== undefined));

/** Search box plus category, date-range and price-range filters. */
export function EventFilters({ onSearch }: { onSearch: (criteria: SearchCriteria) => void }) {
  const [criteria, setCriteria] = useState(EMPTY);
  const set = (key: keyof SearchCriteria) => (e: { target: { value: string } }) =>
    setCriteria((c) => ({ ...c, [key]: e.target.value }));

  return (
    <form
      role="search"
      className="grid gap-4 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200 sm:grid-cols-2 lg:grid-cols-6"
      onSubmit={(e) => {
        e.preventDefault();
        onSearch(compact(criteria));
      }}
    >
      <div className="sm:col-span-2">
        <Field label="Search">
          {(id) => (
            <input id={id} className={inputClass} placeholder="Name, venue or code" value={criteria.q} onChange={set("q")} />
          )}
        </Field>
      </div>
      <Field label="Category">
        {(id) => (
          <select id={id} className={`${inputClass} capitalize`} value={criteria.category} onChange={set("category")}>
            <option value="">All categories</option>
            {EVENT_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        )}
      </Field>
      <Field label="From">
        {(id) => <input id={id} type="date" className={inputClass} value={criteria.from} onChange={set("from")} />}
      </Field>
      <Field label="To">
        {(id) => <input id={id} type="date" className={inputClass} value={criteria.to} onChange={set("to")} />}
      </Field>
      <div className="grid grid-cols-2 gap-2">
        <Field label="Min price">
          {(id) => (
            <input id={id} type="number" min={0} step="0.01" className={inputClass} value={criteria.minPrice} onChange={set("minPrice")} />
          )}
        </Field>
        <Field label="Max price">
          {(id) => (
            <input id={id} type="number" min={0} step="0.01" className={inputClass} value={criteria.maxPrice} onChange={set("maxPrice")} />
          )}
        </Field>
      </div>
      <div className="flex gap-2 sm:col-span-2 lg:col-span-6 lg:justify-end">
        <Button
          variant="secondary"
          onClick={() => {
            setCriteria(EMPTY);
            onSearch({});
          }}
        >
          Reset
        </Button>
        <Button type="submit">Search</Button>
      </div>
    </form>
  );
}
