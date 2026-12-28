# <img src="icons/merge-48.png" width="40" align="absmiddle" alt=""> Contributed to GitHub

**Find the projects people work on beyond the repositories they own.**

**[Install from the Chrome Web Store](https://chromewebstore.google.com/detail/contributed-to-github/hpdhhminkmohiipcajkcmgmdmbckoenp)** · **[Install from Microsoft Edge Add-ons](https://microsoftedge.microsoft.com/addons/detail/contributed-to-github/nilekidnpdpamlbnpddnanhoobidobef)**

Open a GitHub profile, choose **Repositories → Contributed**, and expand a project to see the work behind it. Each result links to the original commit, issue or pull request.

[Try a profile after installation](https://github.com/thdxr?tab=repositories) · [Privacy](PRIVACY.md) · [Report a bug](https://github.com/ineedhelpseriously/Contributed-to-GitHub/issues/new?template=bug.yml)

![Example of the Contributed tab with labeled activity](store/profile.png)

## Two places to find work

| Where | What you can do |
| --- | --- |
| **Profile → Repositories** | Switch between **Owned** and **Contributed**. Filter by repository name, activity type or merged PRs. Sort loaded projects by recency or activity count. |
| **Home → left sidebar** | Switch **Top repositories** to **Latest contributions**. Open any of the ten most recent matching projects in one click. Switch back for GitHub’s original list. |

**All** combines commits, pull requests, issues and reviews. Colored labels distinguish merged and closed PRs. Reviewing someone else’s PR still counts as a review after it merges.

## Try it locally

1. Download the [source](https://github.com/ineedhelpseriously/Contributed-to-GitHub/archive/refs/heads/main.zip) or clone this repository. Extract the archive if necessary.
2. In Chrome, Edge, Brave or Opera, open the extensions manager, enable developer mode and choose **Load unpacked**. Select the project folder containing `manifest.json`.
3. For Firefox 142+, run `pwsh -File ./build.ps1`. In `about:debugging#/runtime/this-firefox`, choose **Load Temporary Add-on** and select `builds/firefox/manifest.json`.
4. Refresh existing GitHub tabs. Choose **Continue as guest** to browse public results.

The build script refreshes the unpacked folders in place. These are development builds. Firefox temporary installs last until the browser restarts.

## Optional GitHub sign-in

Open the merge icon in the toolbar and choose **Sign in with GitHub**. The extension tries to copy a one-time code. Paste it on GitHub and approve only the request you initiated. Never share that code. Select **Continue** to open your contributions.

For private results, install the GitHub App on selected repositories. It requests read-only access to metadata, code, issues and pull requests. Both you and the app must have access. Sign out from the toolbar before switching accounts. [How data is handled](PRIVACY.md)

## Understanding the results

GitHub search limits each query to 1,000 matches. Results load 100 at a time and can be incomplete because of indexing, visibility or rate limits. Profile dates use issue and PR updates or commit dates. The dashboard samples up to 100 items per activity type and uses creation dates for authored issues and PRs. Review recency uses the PR’s last update as an approximation.

## Source and permissions

The extension uses JavaScript and a [Blood sorting module](rank/main.blood) compiled to WebAssembly. [Build and test notes](DEVELOPMENT.md)

Read the [custom source-available license](LICENSE) before modifying anything. [Request approval](https://github.com/ineedhelpseriously/Contributed-to-GitHub/issues/new?template=permission.yml) and wait for written permission **before editing**, including private changes. Do not submit project code to Claude, use Claude for modifications or train Claude on the project. Third-party components retain their own terms.

Independent project by [@ineedhelpseriously](https://github.com/ineedhelpseriously). Unaffiliated with GitHub.
