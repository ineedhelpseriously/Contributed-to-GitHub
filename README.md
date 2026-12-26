# <img src="icons/merge-48.png" width="36" alt=""> Contributed to GitHub

Browse public GitHub contributions grouped by repository. Signing in is optional.

## Browser builds

Run `pwsh -File ./build.ps1` in this folder. Stable unpacked folders in `builds/chromium`, `builds/firefox` and `builds/safari` refresh in place. Each ZIP under `builds/` contains the extension manifest at its root. The build uses the bundled Blood WebAssembly module and requires no network access.

| Package | Desktop browser | Desktop checks |
| --- | --- | --- |
| chromium | Chrome for Testing, Edge, Brave, Opera | Welcome screen, simulated sign-in and sign-out, live guest results |
| chromium | Vivaldi | Same checks with the custom Vivaldi interface disabled. Normal browser startup remains unverified |
| firefox | Firefox 142+ | Temporary installation in Firefox 162, welcome tab, live guest results, simulated sign-in and tab closure, Mozilla lint |
| safari | Safari | WebKit layout checks with simulated extension APIs only. Requires Apple packaging and device testing |

The ZIPs are development builds. No store signatures are included. Real account approval, private data access and mobile browser support have not been verified.

### Try it locally

Use the matching unpacked folder. Firefox users can open `about:debugging#/runtime/this-firefox`, choose **Load Temporary Add-on** and select the extracted manifest. For Safari use Apple's [packaging guide](https://developer.apple.com/documentation/safariservices/packaging-a-web-extension-for-safari) and test site permissions, sign-in and clipboard behavior on a supported device.

In chrome://extensions enable Developer mode and choose Load unpacked. Pick the directory containing manifest.json. Refresh existing tabs. Visit https://github.com/sindresorhus?tab=repositories and choose Contributed. Expand a result count to inspect activity. Choose Owned to return to GitHub.

Expand a repository to see activity badges. Commits are gray, PRs green, merged PRs purple, closed unmerged PRs red, issues blue and PR reviews amber. A review remains a review even when the author merges the PR.

Search and sort apply to loaded results. Contributed opens on All, sorted by most recent update. All combines public pull requests, issues, reviewed PRs and commits, counting each URL once. Each type loads independently. Public GitHub Search returns up to 1,000 matches per query, 100 at a time. Reviews show reviewed PRs. PR and issue dates reflect last update, commits use committer dates. Search indexing and rate limits apply. If limited, wait and retry.

## Optional GitHub sign-in

The welcome tab opens on first installation. Choose **No, continue as guest** for public data. Use the merge icon or the reminder under **Contributed** to sign in later.

1. Choose **Yes, sign in with GitHub**. Keep the extension tab open.
2. The extension tries to copy the one-time code to your clipboard, replacing its previous contents. It never reads your clipboard. Open GitHub from the code screen and paste with Ctrl+V or ⌘V. If copying is blocked, use **Copy code** or copy it manually. Only approve **Contributed to GitHub**. Never share your code.
3. After approval, the extension closes the GitHub device tab it opened if it is still on the device page. On the **You’re all set!** screen, choose **Continue** to open your own **Repositories → Contributed** view. For private data, choose repositories on GitHub and refresh the profile after installation. The app requests read-only access to contents, metadata, issues and pull requests. Organization approval may be required. Signing in cannot reveal activity outside your permissions.

## Privacy

The extension sends searches for the selected profile to GitHub. Guest searches use no credentials and are cached in memory for up to five minutes. Signed-in searches use a GitHub App token and skip this cache. Results are shown under Contributed for the extension account, which may differ from the GitHub website account. Sign out with the merge icon before sharing your screen or switching users.

The token is kept in browser session storage until expiration, sign-out or browser shutdown. Signing out clears local access. You can also revoke authorization or manage installations on GitHub from the account screen. No analytics or external backend.

## Development

JavaScript handles browser integration. rank/main.blood implements sorting, compiled with Blood 0.0.23 into bundled rank.wasm. To rebuild from rank/ with Blood and LLVM WebAssembly tools on PATH run

    blood build --emit cdylib --target wasm32-unknown-unknown -o ../rank.wasm

After edits reload the extension and refresh GitHub.

## Feedback

[Report a bug](https://github.com/ineedhelpseriously/Contributed-to-GitHub/issues/new?template=bug.yml) or [check existing issues](https://github.com/ineedhelpseriously/Contributed-to-GitHub/issues). Please omit private information. To propose a fix, fork the project and open a pull request describing what changed and how you tested it.

## Regression tests

Run the build first. Install Playwright, selenium-webdriver and adm-zip in a separate Node test directory on NODE_PATH, with Playwright Chromium, Firefox and WebKit installed. Set GECKODRIVER to the path to geckodriver.

- `node tests/badges.cjs` tests the six filters with fixture data in Chromium, Firefox and WebKit, including narrow layouts and dark and light colors.
- `node tests/sign-in.cjs` checks simulated authorization, device tab cleanup and Continue in Chrome for Testing. Set TEST_NAVIGATED=1 to check that unrelated tabs stay open.
- `node tests/firefox.cjs` checks simulated sign-in and tab cleanup using a disposable instrumented copy of the Firefox package.
- For the first two tests, pass explicit browser names and set EDGE_EXE, BRAVE_EXE, OPERA_EXE and VIVALDI_EXE as needed. VIVALDI_BASIC=1 runs without the custom Vivaldi interface.

These tests do not authorize an account. WebKit checks do not establish Safari extension compatibility.

## Dashboard

On GitHub Home, use the dropdown in the left sidebar to switch from **Top repositories** to **Latest contributions**. Select a name to open its repository. The original list stays the default. No dashboard search runs until you choose Latest contributions.

The list shows up to ten repositories outside your own account from the first 100 results per activity type. It uses creation dates for authored issues and pull requests, committer dates for commits, and the reviewed pull request’s last update as an approximation for review activity. Visibility restrictions, indexing and search limits can affect the list.

Run `node tests/dashboard.cjs` alongside the other regression tests. See the [privacy policy](PRIVACY.md).
