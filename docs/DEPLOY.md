# Deployment

## Git → GitHub → Vercel (Web)

Pipeline: **local → Git push → GitHub → Vercel auto-deploy**.

- `main` branch push → **Production** deployment.
- Feature/fix branch push → **Preview** deployment (unique URL per branch).
- Vercel project **Root Directory** = `web/`.
- **Always run `cd web && npm run lint && npm run build` locally before pushing.**

Environment variables for production: **Vercel Dashboard > Project Settings > Environment Variables**.

## Git → GitHub → Heroku (API)

- `git subtree push --prefix api heroku main` 으로 api/ 디렉토리만 배포.
- Environment variables: **Heroku Dashboard > Settings > Config Vars** 또는 `heroku config:set KEY=VALUE`.

## Vercel MCP

Vercel MCP is configured globally in Claude Code. Use it to:
- Check deployment status and build logs after pushing.
- Debug deployment failures (read error logs).

Note: Vercel MCP is **read-only** — deployments happen automatically via Git push.

## Pre-Deploy Checklist

Before pushing to `main` (production deploy):
1. `cd web && npm run lint` passes.
2. `cd web && npm run build` passes.
3. All env vars are set in Vercel/Heroku dashboards.
4. Supabase types are up to date (`types/supabase.ts`).
5. All new tables have RLS policies.
6. No `.env` or `.mcp.json` files staged in git.
