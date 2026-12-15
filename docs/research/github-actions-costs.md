# GitHub Actions + GHCR costs and limits for a hobby deploy pipeline

Researched 2026-12-04. Pipeline under consideration: push to `main` → GitHub Actions builds a Next.js + Payload CMS Docker image (~300–500 MB uncompressed) → push to a registry → SSH into a Hetzner VPS → `docker compose pull && docker compose up -d`.

Sources are primary only (docs.github.com, github.com/pricing, GitHub changelog/resources, docker.com/pricing). Anything not confirmed by a primary source is marked **UNVERIFIED**.

## Answers

- **1a. Public repos:** Yes. Standard GitHub-hosted runners are free and unlimited in public repos, and they do not use up the included compute. Larger runners are billed.
- **1b. Private repos (Free plan):** You get $12/month of included compute. At $0.006/min for Linux 2-core x64, that is about 2,000 minutes, and github.com/pricing still says "2,000 CI/CD minutes/month". Beyond that, Linux 2-core x64 costs $0.006/min, arm64 $0.005/min and 1-core $0.002/min.
- **1c. 2026 changes:**
  - Hosted-runner prices were cut by up to 39% on 2026-01-01. This took effect; Linux 2-core went to $0.006.
  - A $0.002/min self-hosted "cloud platform charge" planned for 2026-03-01 was **postponed** with no new date.
  - In Oct 2026 the included allowance became a dollar-based shared pool. GitHub says its value is the same.
- **1d. At the limit:** With no payment method on file, usage is **blocked**. With a payment method, overage is billed unless a budget with "Stop usage when budget limit is reached" is set. Default budget values are UNVERIFIED.
- **2a. GHCR storage and transfer:**
  - Public packages are free.
  - On the Free plan, private packages get 500 MB storage (shared with Actions artifacts) and 1 GB/month transfer.
  - However, GHCR storage and bandwidth are "currently free", with at least one month's notice before that changes.
- **2b. Transfer to Actions and to the VPS:** Downloads in Actions with `GITHUB_TOKEN` are free. Pulls from the VPS are outbound transfer that would count for private packages, but GHCR is currently free either way.
- **2c. Layers:** How layers count toward storage is UNVERIFIED. The only documented layer number is a 10 GB per-layer size limit.
- **3. Build time and cache:**
  - Build time is UNVERIFIED. A rough estimate is 3–8 min cold and 1–4 min with a warm cache.
  - The Actions cache limit is 10 GB per repo by default, with eviction after 7 days unused. Usage beyond that is billed at $0.07/GB-month.
- **4. Alternatives:**
  - Docker Hub Personal gives 100 pulls/hr and 1 private repo.
  - Building on the VPS has no registry or Actions-minute costs, but it uses the VPS's CPU and RAM.
- **5. Security:**
  - Store the SSH key as a repository secret.
  - On the Free plan, environment required reviewers and environment secrets work only in **public** repos.
  - `workflow_dispatch` gives a manual trigger to users with write access.

## 1. GitHub Actions on the Free plan

### 1a. Public repositories

- The Actions billing page lists the following as free:
  - Standard GitHub-hosted runners in public repositories
  - Self-hosted runners
  - GitHub Pages
  - Dependabot

  It also says "Larger runners are billed for public repositories." — https://docs.github.com/en/billing/concepts/product-billing/github-actions

- The github.com/pricing comparison table says "Free for public repositories" for Actions. — https://github.com/pricing
- The 2026-01-01 changelog confirms: "Standard hosted runner usage in public repositories remains free." — https://blog.github.com/changelog/2026-01-01-reduced-pricing-for-github-hosted-runners-usage/
- Runners in public repos have bigger hardware: standard Linux runners get 4 CPU, 16 GB RAM and 14 GB SSD. Private repos get 2 CPU, 8 GB RAM and 14 GB SSD. — https://docs.github.com/en/actions/reference/runners/github-hosted-runners
- Free-plan concurrency is 20 jobs on standard hosted runners. A job can run for at most 6 hours. — https://docs.github.com/en/actions/reference/limits

### 1b. Private repositories: included usage and overage

- Included compute is $12 USD/month for Free, $18 for Pro, $12 for Free for organizations and $18 for Team. The docs say "The included compute usage is expressed as a monetary amount, not a fixed number of minutes." — https://docs.github.com/en/billing/concepts/product-billing/github-actions (the $12 also appears on https://docs.github.com/en/actions/reference/limits)
- github.com/pricing still lists "2,000 CI/CD minutes/month" for Free. That matches $12 ÷ $0.006 = 2,000 Linux 2-core minutes. — https://github.com/pricing
- Linux per-minute rates in USD (https://docs.github.com/en/billing/reference/actions-runner-pricing and https://docs.github.com/en/billing/concepts/product-billing/github-actions):

  | Runner                                                    | Price per minute |
  | --------------------------------------------------------- | ---------------- |
  | 1-core x64 (`actions_linux_slim`)                         | $0.002           |
  | 2-core x64 (`actions_linux`, the default `ubuntu-latest`) | $0.006           |
  | 2-core arm64                                              | $0.005           |

  For comparison, Windows is $0.010 and macOS is $0.062.

- Artifact storage on Free is 500 MB, shared with Packages. Overage is $0.25/GB-month. — https://docs.github.com/en/billing/concepts/product-billing/github-actions
- For scale, at roughly 5 min per build and a few pushes a day, a hobby repo would use a few hundred minutes a month. That is well under the ~2,000-minute allowance. The per-build minutes are UNVERIFIED; see section 3.

### 1c. 2025–2026 pricing changes and their status

- **Announcement, 2025-12-16:**
  - Hosted-runner prices would drop by up to 39% on 2026-01-01.
  - A new "GitHub Actions cloud platform charge" of **$0.002/min for self-hosted runners** would start on 2026-03-01.
  - Free usage quotas would stay the same, and public-repo runner usage would stay free.

  Source: https://blog.github.com/changelog/2025-12-16-coming-soon-simpler-pricing-and-a-better-experience-for-github-actions/

- **Postponement:** The same changelog entry was updated: "We're postponing the announced billing change for self-hosted GitHub Actions to take time to re-evaluate our approach." It gives no new date. The hosted-runner reduction on 2026-01-01 went ahead as planned. — https://blog.github.com/changelog/2025-12-16-coming-soon-simpler-pricing-and-a-better-experience-for-github-actions/ and https://github.com/resources/insights/2026-pricing-changes-for-github-actions
  - The FAQ on the resources page still describes the March 1 charge, so that FAQ is stale.
  - The current billing docs still list self-hosted runners as free and show no platform charge. — https://docs.github.com/en/billing/concepts/product-billing/github-actions, https://docs.github.com/en/billing/reference/actions-runner-pricing
  - Status as of 2026-12-04: **postponed, not in effect**. I found no later changelog entry that reinstates it. This rests on a search of github.blog; I may have missed an announcement, so it is UNVERIFIED that none exists.
- **Hosted price cut, 2026-01-01:** "Reduced costs for GitHub-hosted runners are now in effect", with reductions of up to 39% depending on machine type. — https://blog.github.com/changelog/2026-01-01-reduced-pricing-for-github-hosted-runners-usage/
  - The current Linux 2-core rate is $0.006/min (https://docs.github.com/en/billing/reference/actions-runner-pricing).
  - The previous rate of $0.008 comes from a secondary source (the github/roadmap issue). That number is UNVERIFIED from a primary page.
- **Dollar-based entitlement, Oct 2026:** The included allowance is now "one shared, dollar-based compute entitlement, instead of a fixed number of standard runner minutes". GitHub says it has the same value.
  - The pool is shared with Copilot cloud sandboxes. Sandbox billing starts 2026-11-23.
  - This only matters if you also use Copilot cloud agents on the same account.

  Source: https://blog.github.com/changelog/2026-10-28-work-from-anywhere-with-a-new-connected-copilot-cloud-experience/

- **Copilot code review:** It started consuming Actions minutes on 2026-06-01, according to the changelog title. I did not read the body. — https://blog.github.com/changelog/2026-04-27-github-copilot-code-review-will-start-consuming-github-actions-minutes-on-june-1-2026/

### 1d. What happens at the limit

- With no payment method: "If your account does not have a valid payment method on file, usage is blocked once you consume the included compute usage." — https://docs.github.com/en/billing/concepts/product-billing/github-actions
- With a payment method: "spending may be limited by one or more budgets". Alerts go out at 90% and 100% of included usage. — https://docs.github.com/en/billing/concepts/product-billing/github-actions
- Budgets block usage only if you tick "Stop usage when budget limit is reached". Otherwise "you will be notified by email if you exceed your budget, but usage **will not** be stopped." — https://docs.github.com/en/billing/how-tos/set-up-budgets
- **UNVERIFIED:** Whether new accounts get a default $0 Actions budget. I found no primary page that states a default budget value. Practical advice:
  - Keep no payment method on file, so usage hard-stops at the allowance.
  - Or create an Actions budget with the stop option ticked.

## 2. GitHub Packages / GHCR

### 2a. Storage and data-transfer allowances

- Public packages: "GitHub Packages usage is free for public packages." — https://docs.github.com/en/billing/concepts/product-billing/github-packages
- Private packages: Free gets **500 MB storage and 1 GB/month data transfer**. Pro gets 2 GB / 10 GB, and Team gets 2 GB / 10 GB. Storage is shared with Actions artifacts. — https://docs.github.com/en/billing/concepts/product-billing/github-packages
- github.com/pricing also lists "500MB of Packages storage" for Free, and "Free for public repositories". — https://github.com/pricing
- **GHCR specifically:** "Container image storage and bandwidth for the Container registry is currently free." GitHub will give at least one month's notice before this changes. — https://docs.github.com/en/billing/concepts/product-billing/github-packages
  - In practice, a private 300–500 MB image on GHCR costs nothing today, even though it would exceed the 500 MB quota if that quota applied.
- Metering method: storage is metered hourly as GB-hours ÷ 744 and rounded to the nearest MB. Transfer is rounded to the nearest GB. — https://docs.github.com/en/billing/concepts/product-billing/github-packages
- Overage $/GB: the Packages page gives no rate and points to the pricing calculator. The Actions page lists shared artifact and Packages storage overage at $0.25/GB-month. — https://docs.github.com/en/billing/concepts/product-billing/github-actions
- Visibility: a newly published container package is **private by default**. Public images can be pulled anonymously. — https://docs.github.com/en/packages/working-with-a-github-packages-registry/working-with-the-container-registry

### 2b. Data transfer: Actions vs. the VPS

- "data transferred in from any source is free", so pushes are free. — https://docs.github.com/en/billing/concepts/product-billing/github-packages
- When a workflow downloads a package with `GITHUB_TOKEN`, the transfer "does not count against the usage for the hosting repository". This holds on both hosted and self-hosted runners. With a personal access token it is free on hosted runners but billed on self-hosted runners. — https://docs.github.com/en/billing/concepts/product-billing/github-packages
- **Pulls from the VPS** use a personal access token, not `GITHUB_TOKEN`, from outside Actions. So they are ordinary outbound transfer, which counts toward the 1 GB/month for _private_ packages. Two exceptions apply:
  - Public packages are free.
  - GHCR is currently free anyway.

  Source: https://docs.github.com/en/billing/concepts/product-billing/github-packages. Applying the rules to this exact VPS case is my reading of the page, not a sentence on it.

- **VPS authentication:** "GitHub Packages only supports authentication using a personal access token (classic)." Use the `read:packages` scope for pulling. — https://docs.github.com/en/packages/working-with-a-github-packages-registry/working-with-the-container-registry
  - Use a dedicated PAT (classic) with only `read:packages`.
  - Or make the image public, so no token is needed on the VPS.
- **Pushing from Actions:**
  - Use `docker/login-action` with `GITHUB_TOKEN`.
  - Give the job `packages: write` permission.
  - The official example then uses `docker/metadata-action` and `docker/build-push-action`.

  Source: https://docs.github.com/en/actions/how-tos/use-cases-and-examples/publishing-packages/publishing-docker-images

### 2c. How image layers count against storage

- **UNVERIFIED:** The GitHub docs do not explain whether storage is counted per unique layer (deduplicated across tags and versions) or per image version. The only documented layer numbers are:
  - "The Container registry has a 10 GB size limit for each layer"
  - a 10-minute upload timeout

  Source: https://docs.github.com/en/packages/working-with-a-github-packages-registry/working-with-the-container-registry

- Storage counts compressed pushed bytes, not uncompressed size. Old untagged versions accumulate until you delete them. Both points are general registry behavior and UNVERIFIED for GHCR billing.
  - This does not matter while GHCR storage is free.
  - If billing ever starts, prune old versions. The registry would get at least one month's notice.

## 3. Build time and caching

- **UNVERIFIED (no primary source):** For a Next.js + Payload image on a standard 2-core private-repo runner, a rough estimate is 3–8 minutes cold, covering `npm ci`, `next build` and the image export/push. With a warm BuildKit cache, an estimate is about 1–4 minutes, depending on how much changed.
  - Public repos get 4-CPU runners (https://docs.github.com/en/actions/reference/runners/github-hosted-runners), which should be faster.
  - Measure on the first few runs.
- **Actions cache limits:**
  - "By default, the limit is 10 GB per repository."
  - Entries not accessed in over 7 days are evicted.
  - At the limit, the least-recently-accessed entries are evicted first.
  - Repo admins can raise the limit, and "Any usage beyond 10 GB is billed to your account". Examples: $2.80/month for 50 GB.

  Source: https://docs.github.com/en/actions/reference/workflows-and-actions/dependency-caching

- Cache overage rate: $0.07/GB-month, with 10 GB per repository included on all plans. — https://docs.github.com/en/billing/concepts/product-billing/github-actions
- Cache API rate limits: 200 uploads/min, 1,500 downloads/min and 400 deletes/min. — https://docs.github.com/en/actions/reference/limits
- **UNVERIFIED (Docker docs were out of scope):**
  - `docker/build-push-action` with `cache-from: type=gha` and `cache-to: type=gha,mode=max` stores BuildKit layers in the same GitHub Actions cache, so it counts toward the 10 GB.
  - A single Next.js app's cache should fit comfortably.
  - `mode=max` caches intermediate stages too, which makes it larger.

## 4. Alternatives

### Docker Hub (Personal/free)

- "100 Docker Hub pulls/hr", and "Pulls pause until the hour resets". — https://www.docker.com/pricing/
- "1 private Docker Hub repo". — https://www.docker.com/pricing/
- Public repo storage is "Unlimited (fair use)". No private-repo storage limit is stated on the pricing page. — https://www.docker.com/pricing/
- **UNVERIFIED:** The separate unauthenticated (per-IP) pull limit. The pricing page does not state it.
- Verdict: this would work for one private image, but GHCR is simpler. It uses the same auth as the repo, needs no extra account, and has free storage and bandwidth for now.

### Build on the VPS itself

- In this approach, Actions only SSHes in, then runs `git pull && docker compose build && docker compose up -d`. Or you skip Actions entirely.
- Pros:
  - No registry is needed.
  - Actions minutes are trivial, because the job only waits on SSH.
- Cons:
  - `next build` is CPU- and RAM-hungry. On a small Hetzner VPS it may be slow, need swap, or get OOM-killed.
  - Build tools, the build cache and source code live on the production host.
  - There is downtime or load during builds.
- These pros and cons are engineering judgement, not from a source, so UNVERIFIED.
- Note: Actions minutes are counted while the SSH step runs. A remote build therefore still uses runner minutes in private repos, though at $0.006/min that is negligible. This is inferred from per-minute billing (https://docs.github.com/en/billing/reference/actions-runner-pricing).

## 5. Security basics for SSH deploys from Actions

### 5a. SSH key as a repository secret

- Secrets can be stored at the organization, repository or environment level. — https://docs.github.com/en/actions/concepts/security/secrets
- Limits: 48 KB per secret, 100 repository secrets and 100 environment secrets. An ed25519 private key fits easily. — https://docs.github.com/en/actions/reference/security/secrets
- Log redaction: secrets printed to logs are redacted automatically, but "this redaction is not guaranteed". So never echo the key. — https://docs.github.com/en/actions/concepts/security/secrets
- Forks: "secrets are not passed to the runner when a workflow is triggered from a forked repository". In fork PRs, `GITHUB_TOKEN` is read-only. — https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows
- Recommended practice (UNVERIFIED, general hardening, not from GitHub docs):
  - Use a dedicated deploy key and a dedicated non-root deploy user on the VPS.
  - Restrict the key in `authorized_keys` with `command=` or `restrict` where possible.
  - Store the host key as a secret too (for `known_hosts`) rather than using `StrictHostKeyChecking=no`.
  - Use a minimal `permissions:` block in the workflow.

### 5b. Environments with required reviewers or manual approval

- Required reviewers:
  - You can list up to 6 users or teams, and one approval is enough.
  - You can prevent self-approval.
  - Wait timers range from 1 to 43,200 minutes, and waiting time is not billed.
  - Deployment branch/tag restrictions are also available.

  Source: https://docs.github.com/en/actions/reference/workflows-and-actions/deployments-and-environments

- Environment secrets are available only to jobs that reference the environment. With protection rules, "a job cannot access environment secrets until one of the required reviewers approves it." — https://docs.github.com/en/actions/reference/workflows-and-actions/deployments-and-environments
- **Plan caveat:** On Free, Pro and Team, "required reviewers are only available for public repositories", and wait timers have the same restriction. On Free, environment secrets are limited to public repositories. Deployment branch restrictions are available for all public repos, and for private repos on Pro and Team. — https://docs.github.com/en/actions/reference/workflows-and-actions/deployments-and-environments
  - So for a **private repo on the Free plan**, an approval gate is not available. Use a repository secret plus `workflow_dispatch` (or branch protection on `main`) as the manual control.

### 5c. `workflow_dispatch` for manual deploys

- The workflow file must be on the default branch. — https://docs.github.com/en/actions/how-tos/manage-workflow-runs/manually-run-a-workflow
- Write access to the repository is required to run it. — https://docs.github.com/en/actions/how-tos/manage-workflow-runs/manually-run-a-workflow
- A workflow can define up to 25 inputs. — https://docs.github.com/en/actions/how-tos/manage-workflow-runs/manually-run-a-workflow
- It can be triggered from the Actions tab, the GitHub CLI (`gh workflow run`) or the REST API. — https://docs.github.com/en/actions/how-tos/manage-workflow-runs/manually-run-a-workflow
- A common pattern is `on: { push: { branches: [main] }, workflow_dispatch: {} }`. This lets you redeploy or roll back by hand without a new commit. The pattern itself is UNVERIFIED as a documented recommendation.
