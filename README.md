# <img src="icons/merge-48.png" width="36" alt=""> Contributed to GitHub

In chrome://extensions enable Developer mode and choose Load unpacked. Pick the directory containing manifest.json. Refresh existing tabs. Visit https://github.com/sindresorhus?tab=repositories and choose Contributed. Expand a result count to inspect activity. Choose Owned to return to GitHub.

Search and sort apply to loaded results. Contributed opens on All, sorted by most recent update. All combines public pull requests, issues, reviewed PRs and commits, counting each URL once. Each type loads independently. Public GitHub Search returns up to 1,000 matches per query, 100 at a time. Reviews show reviewed PRs. PR and issue dates reflect last update, commits use committer dates. Search indexing and rate limits apply. If limited, wait and retry.

## Optional GitHub sign-in

The welcome tab opens on first installation. Choose **No, continue as guest** for public data. Use the merge icon or the reminder under **Contributed** to sign in later.

1. Choose **Yes, sign in with GitHub**. Keep the extension tab open.
2. The extension copies the one-time code to your clipboard, replacing its previous contents. It never reads your clipboard. Open GitHub from the code screen and paste with Ctrl+V or ⌘V. If copying is blocked, use **Copy code** or copy it manually. Only approve **Contributed to GitHub**. Never share your code.
3. Return to the extension tab and choose **Continue** to open your own **Repositories → Contributed** view. For private data, choose repositories on GitHub and refresh the profile after installation. The app requests read-only access to contents, metadata, issues and pull requests. Organization approval may be required. Signing in cannot reveal activity outside your permissions.

## Privacy

The extension sends searches for the selected profile to GitHub. Guest searches use no credentials and are cached in memory for up to five minutes. Signed-in searches use a GitHub App token and skip this cache. Results are shown under Contributed for the extension account, which may differ from the GitHub website account. Sign out with the merge icon before sharing your screen or switching users.

The token is kept in Chrome session storage until expiration, sign-out or browser shutdown. Signing out clears local access. You can also revoke authorization or manage installations on GitHub from the account screen. No analytics or external backend.

## Development

JavaScript handles Chrome integration. rank/main.blood implements sorting, compiled with Blood 0.0.23 into bundled rank.wasm. To rebuild from rank/ with Blood and LLVM WebAssembly tools on PATH run

    blood build --emit cdylib --target wasm32-unknown-unknown -o ../rank.wasm

After edits reload the extension and refresh GitHub.

## Feedback

[Report a bug](https://github.com/ineedhelpseriously/Contributed-to-GitHub/issues/new?template=bug.yml) or [check existing issues](https://github.com/ineedhelpseriously/Contributed-to-GitHub/issues). Please omit private information. To propose a fix, fork the project and open a pull request describing what changed and how you tested it.
