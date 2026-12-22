import { SEARCH_KEYWORD_SEEDS } from "@/data/searchKeywordSeeds";
import { Button } from "@/components/ui/button";

type SearchKeywordChipsProps = {
  onSelect: (seed: { q: string; facet?: "q" | "ingredient" }) => void;
};

export function SearchKeywordChips({ onSelect }: SearchKeywordChipsProps) {
  return (
    <div className="space-y-2">
      <p className="text-xs font-medium text-muted-foreground">Popular searches</p>
      <div className="flex flex-wrap gap-2">
        {SEARCH_KEYWORD_SEEDS.map((seed) => (
          <Button
            key={seed.label}
            type="button"
            size="sm"
            variant="outline"
            className="h-8 rounded-full text-xs"
            onClick={() => onSelect(seed)}
          >
            {seed.label}
          </Button>
        ))}
      </div>
    </div>
  );
}
