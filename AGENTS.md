# MG Cleaners maintenance

- Keep plain HTML, CSS, and JavaScript unless the requested feature calls for a different approach. No build step is currently required.
- Read README.md for local preview and release steps.
- Inspect Git status and the repository root before changing Git configuration. The parent folder contains unrelated logo and reference work.
- Preserve user work and the hosted repository's history. Compare local and remote versions before integrating changes.
- Preserve the live URL, relative asset paths, and local-storage key mg-cleaners-walkthrough-v1. Changes to saved state should handle existing data.
- When shipping app-asset changes, increment CACHE in sw.js; retain the mg-tally- prefix used for cache cleanup.
- Calculate discounts on the main cleaning only: every 4 weeks 5%, every 2 weeks 10%, weekly 15%. All extras remain at full price. Average fridge cleaning defaults to $60; leave unconfirmed light/heavy rates blank and support overrides.
- Verify affected behavior. For counter or saved-state changes, also check undo, reload persistence, custom items, document snapshots, exported estimates, and backups. The service worker also registers on loopback HTTP for offline testing.
- Report what changed, what was verified, and whether changes are local, committed, pushed, or live. Check publishing before reporting it complete.
