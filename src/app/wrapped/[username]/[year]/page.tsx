import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getWrappedData } from "@/lib/github/fetch-wrapped";
import { readSession } from "@/lib/auth/session";
import { usernameSchema, yearSchema } from "@/lib/validation";
import { isAppError, type AppErrorCode } from "@/lib/errors";
import { WrappedExperience } from "@/components/wrapped/wrapped-experience";
import { WrappedFailure } from "@/components/wrapped/wrapped-failure";
import { SITE, absoluteUrl, wrappedPath } from "@/lib/site";
import { logError } from "@/lib/logger";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ username: string; year: string }>;
}

async function resolveParams(params: PageProps["params"]) {
  const resolved = await params;
  let decodedUsername: string;
  try {
    decodedUsername = decodeURIComponent(resolved.username);
  } catch {
    return null;
  }
  const username = usernameSchema.safeParse(decodedUsername);
  const year = yearSchema.safeParse(resolved.year);
  if (!username.success || !year.success) return null;
  return { username: username.data, year: year.data };
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const resolved = await resolveParams(params);
  if (!resolved) notFound();

  const fallback: Metadata = {
    title: { absolute: `@${resolved.username} — GitHub Wrapped ${resolved.year}` },
    description: `A cinematic look back at @${resolved.username}'s ${resolved.year} on GitHub.`,
  };

  try {
    const data = await getWrappedData(resolved.username, resolved.year, {});
    const title = `${data.profile.name ?? data.profile.login} — GitHub Wrapped ${resolved.year}`;
    const description = `${data.personality.title}. ${data.contributions ? `${data.contributions.total.toLocaleString("en-US")} contributions` : "A year of code"} across ${data.year} on GitHub.`;
    return {
      ...fallback,
      title: { absolute: title },
      description,
      alternates: { canonical: wrappedPath(data.username, resolved.year) },
      openGraph: {
        title,
        description,
        type: "article",
        url: absoluteUrl(wrappedPath(data.username, resolved.year)),
        siteName: SITE.name,
      },
      twitter: { card: "summary_large_image", title, description },
    };
  } catch (error) {
    if (isAppError(error) && error.code === "not_found") notFound();
    return fallback;
  }
}

export default async function WrappedPage({ params }: PageProps) {
  const resolved = await resolveParams(params);
  if (!resolved) notFound();

  const session = await readSession();
  const isOwnProfile = session?.login.toLowerCase() === resolved.username.toLowerCase();

  let data: Awaited<ReturnType<typeof getWrappedData>> | null = null;
  let failure: { code: AppErrorCode; message: string; retryAfter?: number } | null = null;

  try {
    data = await getWrappedData(resolved.username, resolved.year, {
      token: session?.token,
      includePrivate: Boolean(isOwnProfile),
    });
  } catch (error) {
    if (isAppError(error) && error.code === "not_found") notFound();
    logError("wrapped.render_failed", error, { username: resolved.username, year: resolved.year });
    failure = isAppError(error)
      ? { code: error.code, message: error.message, retryAfter: error.retryAfter }
      : {
          code: "internal",
          message: "Something went wrong while assembling this Wrapped.",
        };
  }

  if (failure) {
    return (
      <WrappedFailure
        code={failure.code}
        message={failure.message}
        username={resolved.username}
        year={resolved.year}
        retryAfter={failure.retryAfter}
      />
    );
  }

  if (!data) notFound();
  return <WrappedExperience data={data} />;
}
