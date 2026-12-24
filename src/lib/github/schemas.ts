import { z } from "zod";

export const githubUserSchema = z
  .object({
    login: z.string(),
    id: z.number(),
    name: z.string().nullable().optional(),
    avatar_url: z.string().url(),
    html_url: z.string().url(),
    bio: z.string().nullable().optional(),
    company: z.string().nullable().optional(),
    location: z.string().nullable().optional(),
    blog: z.string().nullable().optional(),
    twitter_username: z.string().nullable().optional(),
    followers: z.number(),
    following: z.number(),
    public_repos: z.number(),
    public_gists: z.number().optional().default(0),
    created_at: z.string(),
    updated_at: z.string().optional(),
  })
  .loose();

export const githubRepoSchema = z
  .object({
    id: z.number(),
    name: z.string(),
    full_name: z.string(),
    html_url: z.string().url(),
    description: z.string().nullable().optional(),
    fork: z.boolean(),
    private: z.boolean().optional(),
    created_at: z.string(),
    pushed_at: z.string().nullable().optional(),
    updated_at: z.string().nullable().optional(),
    stargazers_count: z.number().default(0),
    forks_count: z.number().default(0),
    watchers_count: z.number().default(0),
    open_issues_count: z.number().default(0),
    language: z.string().nullable().optional(),
    topics: z.array(z.string()).optional().default([]),
    archived: z.boolean().optional().default(false),
    disabled: z.boolean().optional().default(false),
    size: z.number().default(0),
    homepage: z.string().nullable().optional(),
    license: z.object({ spdx_id: z.string().nullable() }).nullable().optional(),
    owner: z.object({ login: z.string() }).optional(),
  })
  .loose();

export type GithubUser = z.infer<typeof githubUserSchema>;
export type GithubRepo = z.infer<typeof githubRepoSchema>;

export const githubEventsSchema = z.array(
  z
    .object({
      id: z.string(),
      type: z.string(),
      created_at: z.string(),
      repo: z.object({ id: z.number(), name: z.string(), url: z.string() }),
      payload: z
        .object({
          size: z.number().optional(),
          distinct_size: z.number().optional(),
          action: z.string().optional(),
        })
        .loose()
        .optional(),
    })
    .loose(),
);
export type GithubEvent = z.infer<typeof githubEventsSchema>[number];

export const languageBytesSchema = z.record(z.string(), z.number());
export const searchCountSchema = z.object({ total_count: z.number(), incomplete_results: z.boolean().optional() }).loose();

const repositoryVisibilitySchema = z.object({ repository: z.object({ isPrivate: z.boolean() }) });

const graphqlRepositorySchema = z.object({
  name: z.string(),
  nameWithOwner: z.string(),
  url: z.string(),
  stargazerCount: z.number(),
  forkCount: z.number(),
  description: z.string().nullable().optional(),
  isFork: z.boolean().optional().default(false),
  isPrivate: z.boolean(),
  createdAt: z.string(),
  pushedAt: z.string().nullable().optional(),
  primaryLanguage: z.object({ name: z.string(), color: z.string().nullable() }).nullable().optional(),
});

export const graphqlContributionsSchema = z.object({
  data: z
    .object({
      user: z
        .object({
          login: z.string(),
          name: z.string().nullable().optional(),
          avatarUrl: z.string(),
          bio: z.string().nullable().optional(),
          location: z.string().nullable().optional(),
          company: z.string().nullable().optional(),
          url: z.string(),
          createdAt: z.string(),
          followers: z.object({ totalCount: z.number() }),
          following: z.object({ totalCount: z.number() }),
          repositories: z.object({ totalCount: z.number() }),
          contributionsCollection: z.object({
            totalCommitContributions: z.number(),
            totalIssueContributions: z.number(),
            totalPullRequestContributions: z.number(),
            totalPullRequestReviewContributions: z.number(),
            restrictedContributionsCount: z.number(),
            contributionCalendar: z.object({
              totalContributions: z.number(),
              weeks: z.array(
                z.object({
                  contributionDays: z.array(
                    z.object({
                      date: z.string(),
                      contributionCount: z.number(),
                      contributionLevel: z.string().optional(),
                    }),
                  ),
                }),
              ),
            }),
            commitContributionsByRepository: z.array(
              z.object({
                repository: graphqlRepositorySchema,
                contributions: z.object({ totalCount: z.number() }),
              }),
            ),
            issueContributionsByRepository: z.array(repositoryVisibilitySchema),
            pullRequestContributionsByRepository: z.array(repositoryVisibilitySchema),
            pullRequestReviewContributionsByRepository: z.array(repositoryVisibilitySchema),
            repositoryContributions: z.object({ nodes: z.array(repositoryVisibilitySchema.nullable()).nullable() }),
          }),
        })
        .nullable(),
      errors: z.array(z.object({ message: z.string(), type: z.string().optional() })).optional(),
    })
    .optional(),
  errors: z.array(z.object({ message: z.string(), type: z.string().optional() })).optional(),
});

export type GraphqlContributions = z.infer<typeof graphqlContributionsSchema>;
