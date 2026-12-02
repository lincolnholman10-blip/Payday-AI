# Payday AI

A standalone AI chatbot website built with GitHub Pages + Supabase. It is separate from Linket.

## What's included

- Dark, responsive chat interface
- Email sign-up and sign-in using Supabase Auth
- Saved conversations and message history
- Homework-friendly assistant personality
- Secure Supabase Edge Function proxy for the AI API (the AI secret is never placed in browser code)

## 1. Create a Supabase project

Create a new project at https://supabase.com/dashboard. Do not reuse the Linket project.

In **Project Settings → API**, copy:
- Project URL
- Publishable key (or legacy anon public key)

Edit `index.html` and replace:
- `YOUR_SUPABASE_URL`
- `YOUR_SUPABASE_ANON_KEY`

The publishable/anon key is intended for browser use. Never put a service-role key or AI provider secret in `index.html`.

## 2. Create the database tables

In Supabase, open **SQL Editor → New query**, paste the complete contents of `supabase/schema.sql`, and run it.

## 3. Configure email authentication

In Supabase **Authentication → URL Configuration**, add your deployed website URL to Site URL and Redirect URLs. For local testing, you can also add `http://localhost:8000`.

For the first test, email confirmation can remain enabled. A new user may need to confirm their email before signing in.

## 4. Configure the AI function

You need an AI API key from your chosen provider. The starter function currently uses the OpenAI Chat Completions API.

Install the Supabase CLI, sign in, and link your local project:

```bash
supabase login
supabase link --project-ref YOUR_PROJECT_REF
```

Set the server-side secret (never commit this value to GitHub):

```bash
supabase secrets set OPENAI_API_KEY=YOUR_API_KEY
```

Optional model override:

```bash
supabase secrets set OPENAI_MODEL=gpt-4o-mini
```

Deploy:

```bash
supabase functions deploy payday-chat
```

The function validates the signed-in user and keeps the AI API key on the server.

## 5. Publish with GitHub Pages

In the GitHub repository, open **Settings → Pages**. Under Build and deployment, choose **Deploy from a branch**, select **main** and **/ (root)**, then Save.

Your website will appear at:

`https://lincolnholman10-blip.github.io/Payday-AI/`

It can take a few minutes for the first deployment.

## 6. Test

1. Open the published website.
2. Create an account.
3. Confirm your email if requested.
4. Sign in and start a chat.
5. Confirm that the conversation appears in the sidebar and remains after refreshing.

## Notes

- This is a starter implementation, not a finished production service.
- The browser sends only the last 20 messages to the AI function for context. Persistent chat history is stored in Supabase; automatic long-term memory summaries are a future upgrade.
- Configure usage limits and billing alerts with your AI provider before sharing the site widely.
- Never commit secrets, service-role keys, or private API keys to this repository.