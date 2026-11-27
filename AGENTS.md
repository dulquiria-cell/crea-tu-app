<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## App architecture
- Keep the guest preview public; signed-in state is stored in the caller-owned profile under RLS, so accounts never import another device’s demo data.
- Save account state with a revision comparison and refresh on focus; concurrent edits must report a conflict rather than silently replace another device’s changes.
- Keep one auth listener in StoreProvider inside the root; identity transitions refresh navigation and caches without refetching after sign-out.
- Centralize palette names and habit goal rules in shared modules to keep creation, editing and completion consistent.
- Define the store context in a separate, non-component module so hot updates of store logic do not disconnect mounted providers from consumers.
- Companion art lives as per-stage images in src/assets/companions named <id>-<stage>; growth logic stays in src/lib/companions.ts so home, stats and settings agree.
- Keep emotion identifiers and options in src/lib/moods.ts; stable identifiers preserve previously saved check-ins across visual redesigns.
