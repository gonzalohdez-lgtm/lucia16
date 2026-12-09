<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Embed the external racing game in a full-screen calendar dialog so its own game logic stays on the source site and players remain in this app.
- Keep day 13 combat rules in a browser-safe pure module, shared by solo play and server-authoritative multiplayer, so health and round rules cannot diverge.
- Store multiplayer rooms in Cloud with no direct browser grants; scoped hashed player capabilities, expiry and optimistic version checks protect reads, joins and attacks without requiring accounts.
- src/components/DayContent.tsx is @ts-nocheck: its legacy games use unchecked index access; put new day games in their own typed component files.

- ProfileGate restores an allowlisted local game snapshot before mounting calendar games; hashed scoped sessions protect Cloud progress, and version-checked patches preserve other games across devices.
- New game state uses validated local persistence so the common profile synchronizer can save it without rewriting legacy games.
