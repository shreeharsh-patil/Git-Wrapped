import { AppError } from "@/lib/errors";

export class RateLimitError extends AppError {
  constructor(retryAfter = 60) {
    super("rate_limited", "GitHub's API rate limit was reached. Please try again shortly.", {
      status: 429,
      retryAfter,
    });
    this.name = "RateLimitError";
  }
}

export class UserNotFoundError extends AppError {
  constructor(login: string) {
    super("not_found", `We couldn't find a GitHub account named “${login}”.`, { status: 404 });
    this.name = "UserNotFoundError";
  }
}

export class GitHubUnavailableError extends AppError {
  constructor(message = "GitHub didn't respond as expected. Please try again.", cause?: unknown) {
    super("github_unavailable", message, { status: 502, cause });
    this.name = "GitHubUnavailableError";
  }
}
