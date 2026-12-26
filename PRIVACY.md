# Privacy policy for Contributed to GitHub

This independent browser extension uses GitHub to show contributions by repository. It runs on github.com and reads the profile username or signed-in dashboard username to place the contribution controls and request matching results.

## What leaves the browser

When you open Contributed or Latest contributions, the extension sends GitHub a username and search parameters such as activity type and page. GitHub returns repository names, links, activity titles, dates and status. The text you type to filter loaded contributions stays in the browser.

Optional sign-in uses GitHub’s device flow. The browser sends the device code to GitHub and uses the resulting token to request your account name and search data. The extension writes the one-time code to your clipboard for pasting. It never reads your clipboard. Your system may retain clipboard history.

The GitHub App requests read-only metadata, contents, issues and pull requests for repositories where it is installed. Private results are limited by the permissions of the app and your account. Extension sign-in is separate from website sign-in.

## Storage and control

Guest results are cached in memory for up to five minutes. The extension skips that cache for signed-in searches. Account name and token are held in browser session storage and cleared on extension sign-out, expiration or end of the session. Click the toolbar icon to sign out. You can also revoke authorization and manage installations on GitHub. Remove the extension to stop it running.

No developer analytics, advertising, sale of data or separate backend. The extension sends its requests directly to GitHub. See [GitHub’s privacy statement](https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement).

For questions [open an issue](https://github.com/ineedhelpseriously/Contributed-to-GitHub/issues). Reports are public. Never include verification codes, tokens, or private repository details.
