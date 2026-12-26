import type { Metadata } from "next";
import Link from "next/link";
import type { CSSProperties } from "react";
import { DeskStage } from "@/components/passport/desk-stage";
import { CoverFoilEmblem } from "@/components/passport/passport-pages-faces";
import { Avatar } from "@/components/ui/avatar";
import { Logo } from "@/components/ui/logo";
import { StarButton } from "@/components/ui/star-button";
import { ShareButtons } from "@/app/compare/share-buttons";
import { comparePassports, type Side } from "@/lib/compare";
import { isAppError } from "@/lib/errors";
import { getWrappedData } from "@/lib/github/fetch-wrapped";
import { logError } from "@/lib/logger";
import { maxYear, MIN_YEAR, wrappedPath } from "@/lib/site";
import type { WrappedData } from "@/lib/types";
import { cn, formatNumber } from "@/lib/utils";
import { usernameSchema, yearSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

interface PageProps {
  searchParams: Promise<{ a?: string | string[]; b?: string | string[]; year?: string | string[] }>;
}

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value)?.trim() ?? "";

/** A pasted link shows the result as its preview picture. */
export async function generateMetadata({ searchParams }: PageProps): Promise<Metadata> {
  const query = await searchParams;
  const a = usernameSchema.safeParse(first(query.a));
  const b = usernameSchema.safeParse(first(query.b));
  const year = yearSchema.safeParse(first(query.year));
  const description = "Put two GitHub years side by side and see who comes out ahead.";
  if (!a.success || !b.success || !year.success) return { title: "Compare two passports", description };

  const title = `@${a.data} vs @${b.data}, ${year.data}`;
  const params = new URLSearchParams({ a: a.data, b: b.data, year: String(year.data), format: "og" });
  const images = [{ url: `/api/compare-card?${params}`, width: 1200, height: 630 }];
  return {
    title,
    description,
    openGraph: { title, description, images },
    twitter: { card: "summary_large_image", title, description, images },
  };
}

/** Public figures only, for both, so that signing in gives neither side an advantage. */
async function load(username: string, year: number): Promise<{ data: WrappedData } | { error: string }> {
  try {
    return { data: await getWrappedData(username, year) };
  } catch (error) {
    logError("compare.load_failed", error, { username, year });
    return { error: `@${username}: ${isAppError(error) ? error.message : "Something went wrong. Please try again."}` };
  }
}

async function compare(a: string, b: string, year: number) {
  const names = [a, b].map((name) => usernameSchema.safeParse(name.replace(/^@/, "")));
  const [left, right] = names;
  if (!left?.success || !right?.success) return { errors: ["Enter two valid GitHub usernames."] };
  if (left.data.toLowerCase() === right.data.toLowerCase()) return { errors: ["Pick two different people."] };
  if (!yearSchema.safeParse(year).success) return { errors: [`Pick a year from ${MIN_YEAR} to ${maxYear()}.`] };

  const [one, two] = await Promise.all([load(left.data, year), load(right.data, year)]);
  if ("data" in one && "data" in two) {
    return { a: one.data, b: two.data, result: comparePassports(one.data, two.data) };
  }
  return { errors: [one, two].flatMap((side) => ("error" in side ? [side.error] : [])) };
}

const field =
  "mt-1.5 h-11 w-full rounded-[8px] border border-[#1b1a18]/15 bg-white px-3 font-mono text-sm text-[#1a1917]";
const label = "font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#68645c]";

function CompareForm({ a, b, year }: { a: string; b: string; year: number }) {
  return (
    <form action="/compare" className="grid gap-3 sm:grid-cols-[1fr_1fr_7rem_auto] sm:items-end">
      <label className={label}>
        First friend
        <input name="a" defaultValue={a} required maxLength={40} placeholder="octocat" autoCapitalize="none" spellCheck={false} className={field} />
      </label>
      <label className={label}>
        Second friend
        <input name="b" defaultValue={b} required maxLength={40} placeholder="torvalds" autoCapitalize="none" spellCheck={false} className={field} />
      </label>
      <label className={label}>
        Year
        <input name="year" type="number" defaultValue={year} min={MIN_YEAR} max={maxYear()} required className={field} />
      </label>
      <button type="submit" className="end-poster-start-btn h-11 cursor-pointer !py-0 px-6">
        Compare
      </button>
    </form>
  );
}

/** Each friend's passport, shut, as it looks at the front of the book. Sizes follow the cover's width. */
function Holder({ data, score, won }: { data: WrappedData; score: number; won: boolean }) {
  const name = data.profile.name?.trim() || data.profile.login;

  return (
    <div className="flex flex-col items-center gap-3">
      <Link
        href={wrappedPath(data.username, data.year)}
        aria-label={`Open ${name}'s passport`}
        className="relative block w-full max-w-[300px] transition-transform duration-300 [container-type:inline-size] hover:-translate-y-1"
      >
        <div
          className={cn(
            "passport-leather flex aspect-[0.72] flex-col items-center justify-between overflow-hidden rounded-l-[6px] rounded-r-[18px] pb-[8cqw] pl-[11cqw] pr-[6cqw] pt-[7cqw]",
            won && "outline outline-4 outline-offset-2 outline-[#f4cb46]",
          )}
        >
          {/* Spine crease */}
          <span aria-hidden="true" className="absolute inset-y-0 left-0 w-[8cqw] bg-[linear-gradient(90deg,rgba(12,18,52,0.5)_0%,rgba(120,142,235,0.12)_55%,rgba(8,14,42,0.44)_84%,transparent_100%)]" />

          <div className="w-full">
            <p className="flex justify-between font-mono text-[max(7px,2.6cqw)] font-bold uppercase tracking-[0.16em] text-[#cdd6f2]">
              <span>GitHub</span>
              <span className="tabular-nums">{data.year}</span>
            </p>
            <p className="foil-emboss mt-[3cqw] text-center font-display text-[11.5cqw] uppercase leading-[0.86] tracking-[0.025em]">
              Builder
              <br />
              Passport
            </p>
          </div>

          <CoverFoilEmblem className="!w-[68%]" />

          <p className="foil-emboss w-full truncate text-center font-grotesk text-[max(9px,3.6cqw)] font-semibold uppercase tracking-[0.2em]">
            {name}
          </p>
        </div>
        {won ? (
          <span
            className="arrive-stamp absolute -top-4 left-1/2 -ml-[44px] w-[88px] rounded-[3px] bg-[#f4cb46] py-1 text-center font-display text-[15px] uppercase tracking-[0.06em] text-[#1a1917]"
            style={{ "--i": 6 } as CSSProperties}
          >
            Winner
          </span>
        ) : null}
      </Link>

      <div className="flex items-center gap-2 text-white">
        <Avatar src={data.profile.avatarUrl} name={name} sizes="32px" className="size-8 rounded-full" />
        <span className="max-w-[18ch] truncate font-mono text-[11px]">@{data.profile.login}</span>
      </div>
      <p className="text-center text-white">
        <span className="font-display text-[52px] leading-none tabular-nums">{score}</span>
        <span className="ml-1.5 font-mono text-[9px] uppercase tracking-[0.16em]">points</span>
      </p>
    </div>
  );
}

export default async function ComparePage({ searchParams }: PageProps) {
  const query = await searchParams;
  const a = first(query.a);
  const b = first(query.b);
  const year = Number(first(query.year)) || maxYear();
  const outcome = a || b ? await compare(a, b, year) : null;

  return (
    <DeskStage label="GITHUB WRAPPED" shadowOnTop={false}>
      <header className="flex items-center justify-between gap-2 p-6">
        <Logo />
        <StarButton />
      </header>

      <main id="main" className="mx-auto flex w-full max-w-[720px] flex-col gap-5 px-4 pb-20">
        <div className="paper-cream overflow-hidden rounded-[8px] p-6 shadow-[0_28px_56px_-22px_rgba(6,22,12,0.58)]">
          <div className="relative z-10">
            <h1 className="mb-4 font-display text-[clamp(2rem,6vw,3rem)] uppercase leading-none text-[#1a1917]">
              Compare passports
            </h1>
            <CompareForm a={a} b={b} year={year} />
            {outcome && "errors" in outcome ? (
              <div role="alert" className="mt-4 border-l-2 border-[#f46b68] pl-3 font-mono text-xs text-[#1a1917]">
                {outcome.errors?.map((error) => <p key={error}>{error}</p>)}
              </div>
            ) : null}
          </div>
        </div>

        {outcome && "result" in outcome && outcome.result ? <Result {...outcome} result={outcome.result} /> : null}
      </main>
    </DeskStage>
  );
}

function Result({ a, b, result }: { a: WrappedData; b: WrappedData; result: ReturnType<typeof comparePassports> }) {
  const champion = result.winner === "a" ? a : result.winner === "b" ? b : null;
  const cell = (value: number | null, side: Side, winner: Side | null) => (
    <td className={cn("w-[28%] py-3 text-center font-grotesk text-[20px] tabular-nums", winner === side ? "bg-[#f4cb46]/45 font-bold" : "text-[#68645c]")}>
      {formatNumber(value)}
    </td>
  );

  return (
    <section aria-label="Comparison result" className="flex flex-col gap-5">
      <h2 className="text-center font-serif text-[26px] leading-tight text-white">
        {champion ? `${champion.profile.name ?? champion.profile.login} takes ${a.year}.` : `${a.year} is a dead heat.`}
      </h2>

      <ShareButtons
        query={new URLSearchParams({ a: a.username, b: b.username, year: String(a.year) }).toString()}
        filename={`${a.username}-vs-${b.username}-${a.year}.png`}
      />

      <div className="grid grid-cols-2 gap-4 pt-3 sm:gap-10">
        <Holder data={a} score={result.score.a} won={result.winner === "a"} />
        <Holder data={b} score={result.score.b} won={result.winner === "b"} />
      </div>

      <div className="paper-cream overflow-hidden rounded-[8px] p-4 shadow-[0_28px_56px_-22px_rgba(6,22,12,0.58)] sm:p-6">
        <div className="relative z-10">
          <table className="w-full border-collapse text-[#1a1917]">
            <caption className="sr-only">
              @{a.profile.login} against @{b.profile.login}, {a.year}
            </caption>
            <thead className="sr-only">
              <tr>
                <th>@{a.profile.login}</th>
                <th>Category</th>
                <th>@{b.profile.login}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1a1917]/12">
              {result.rows.map((row) => (
                <tr key={row.label}>
                  {cell(row.a, "a", row.winner)}
                  <th scope="row" className="px-1 py-3 text-center text-[12.5px] font-medium">
                    {row.label}
                    <span className="block font-mono text-[9px] font-normal uppercase tracking-[0.1em] text-[#666159]">
                      {row.a === null || row.b === null ? "not scored" : `${row.points} pt${row.points === 1 ? "" : "s"}`}
                    </span>
                  </th>
                  {cell(row.b, "b", row.winner)}
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-4 font-mono text-[10px] leading-relaxed text-[#666159]">
            The higher figure in each row earns its points. Ties and figures GitHub did not share score nothing. Public
            data only. This measures activity, not the quality of anyone&apos;s work.
          </p>
        </div>
      </div>
    </section>
  );
}
