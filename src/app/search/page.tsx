import { SearchClient, type SearchFilter } from "./search-client";

interface SearchPageProps {
  searchParams: Promise<{
    q?: string | string[];
    filter?: string | string[];
  }>;
}

function firstParam(value: string | string[] | undefined): string {
  return Array.isArray(value) ? value[0] ?? "" : value ?? "";
}

export default async function SearchPage({ searchParams }: SearchPageProps) {
  const params = await searchParams;
  const initialQuery = firstParam(params.q);
  const rawFilter = firstParam(params.filter);
  const initialFilter: SearchFilter =
    rawFilter === "long-mixes" || rawFilter === "playlist"
      ? rawFilter
      : "music";

  return (
    <SearchClient
      initialQuery={initialQuery}
      initialFilter={initialFilter}
    />
  );
}
