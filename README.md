# Herdr Power Tools

## Stay close to the code while agents write it.

Power Tools adds an editor, project search and Git review to [Herdr](https://herdr.dev), so you can stop switching to VS Code to see what the agents did. Install the whole workspace or pick the tools you need.

It is not an IDE. It covers what a session with an agent needs: reading the code, reviewing the change, making a small fix and committing it. If you write most of your code by hand, keep your IDE open. If you never read what an agent writes, you won't need this.

![Herdr Power Tools showing a weekly usage forecast, project folders and a Git graph](docs/images/power-tools.webp)

**Agent support.** Agent Usage reads Claude Code, Codex, GitHub Copilot CLI, OpenCode, oh-my-pi and Hermes, and the optional Git commit-message writer can use Claude or Codex. The file editor, search, Git tools and the Spaces sidebar work with ordinary terminals. You can mark agents unread when Herdr recognizes their status.

[See the whole window](docs/images/overview.webp) · [Install and update](#install) · [Upgrading an earlier install](#upgrading-an-earlier-install)

*Every picture is the real app in a demo workspace with fictional projects, sessions and figures.*

## What's here

Each feature has a page with everything it does: every key, limit and edge case.

| Feature | In short | Mod IDs |
|---|---|---|
| [Agent Usage](docs/usage.md) | Whether the agents' limits last the week, and where the usage went | `agent-usage` |
| [Spaces Sidebar](docs/spaces-sidebar.md) | Group spaces, see agent activity and open local DDEV services | `spaces-sidebar` |
| [Machine Stats](docs/machine-stats.md) | CPU, GPU, RAM, disk, power and temperature of every machine, under its name in the sidebar | `machine-stats` |
| [Mark Agents Unread](docs/unread-agents.md) | Flag idle agents to come back to later | `mark-agents-unread` |
| [Git Panel](docs/git-panel.md) | Commit history, refs, branch review and everyday Git actions | `git-panel` |
| [Git Diff](docs/git-diff.md) | A diff pane, side by side, with the changed words marked | `git-diff` |
| [File Editor](docs/file-editor.md) | Edit and preview files in a pane, also from a path Cmd-clicked in a terminal | `file-editor`, `editor-links` |
| [Project Search](docs/project-search.md) | Search and replace in every file of the project | `project-search` |
| [Back and Forward](docs/back-forward.md) | Return to the tab and pane you left | `back-and-forward` |
| [Power Tools Settings](docs/powertools-settings.md) | Configure external apps, Quick Actions and Agent Usage from the command palette | `powertools-settings` |
| [Quick Actions](docs/quick-actions.md) | Run saved commands for the current project | `quick-actions` |
| [Spotify Mini](docs/spotify-mini.md) | Control the Mac's Spotify player, open a song to save it and open pinned playlists | `spotify-mini` |
| [Go to File](docs/go-to-file.md) | Any file of the project, by some of its name | `go-to-file` |
| [File Explorer](docs/file-actions.md) | The Files panel with icons, change marks, drag and drop and search shortcuts | `file-explorer` |
| [Hide Names](docs/hide-names.md) | Made-up names around the content, for a screenshot or a screen share | `hide-names`, `tabs-names`, `pane-names`, `side-names`, `toast-names` |

The `herdr-powertools` layout puts Editor, Files, Search and Git together on the tab bar and shows all of the above, with the panes you're not in faded and the dividers lit on hover. The repository also includes my key bindings and settings, notes for coding agents, and the [scripts that take these pictures](docs/screenshots/README.md).

## The tour

### Agent Usage

**Will the weekly limit last?** Claude and Codex each get a forecast, and Copilot one for its month. Their rulers show which projects are spending each limit.

![The Usage dialog: a forecast and ruler for each agent split by project, and the Claude and Codex weekly charts and Copilot monthly chart, with the sidebar widget over it](docs/images/usage.webp)

- **The week as a chart:** what was used against an even pace, and where this pace ends.
- **Burning now:** the projects that used an agent in the last hour, and how fast.
- **Where it went:** tokens and cost by project, model, session and machine, and the year as a calendar.

<kbd>Cmd</kbd>+<kbd>Shift</kbd>+<kbd>U</kbd> opens it, and a widget above Spaces keeps the limits in view. [Everything about usage](docs/usage.md)

### Spaces Sidebar

See each space’s branch, agents and containers. Drag a space into a folder and the next space opened on that project joins it.

![The Spaces sidebar with its folders open, and the same folders folded to their counts](docs/images/spaces-sidebar.webp)

- **Agents on the avatar:** a number counts a space's agents, in the color of the most urgent one.
- **Containers on the row:** a button starts and stops the project's DDEV or Docker Compose containers. Right-click a running local DDEV project to open its site, Mailpit or Adminer when available.
- **The order is real:** `space.next` and `space.prev` follow what is drawn.

[Everything about the Spaces sidebar](docs/spaces-sidebar.md)

### Machine Stats

Under each machine in the sidebar, how busy it is: CPU, GPU, RAM and disk, with power and temperature. This computer and every connected machine, macOS, Linux or Windows, read every 10 seconds while Herdr is in front, with nothing installed on the other machines. [What each figure is, and the limits](docs/machine-stats.md)

![The Spaces sidebar with CPU, GPU, RAM and SSD figures, power and temperature under This computer](docs/images/machine-stats.webp)

### Mark Agents Unread

**Mark an agent as unread.** Click the ring on an idle agent's row and it goes back under Done, until you come back to it or it starts working again.

![The Agents list before and after an idle agent is marked unread: it moves from Idle to Done](docs/images/unread-agents.webp)

<kbd>Cmd</kbd>+<kbd>Alt</kbd>+<kbd>1</kbd> to <kbd>9</kbd> jump to the first nine agents, in the order drawn. [Everything about unread agents](docs/unread-agents.md)

### Git Panel

**The repository you are in, as a graph.** Every branch as lines of commits with what is not committed on top, and a second view of branches, remotes, tags and stashes.

![The Git panel: the graph of commits and branches, and the Refs view](docs/images/git-panel.webp)

- **Everyday git, by click:** stage, commit, fetch, pull, push, switch, branch, tag and stash.
- **A message written for you:** ask Claude or Codex for the commit message, then edit it.
- **GitHub at a glance:** with [`gh`](https://cli.github.com), a branch shows its pull request and a commit its checks. Open a failed check to read and copy the job log.
- **Go to Open Checkout** takes you from a checked-out branch to its open space.
- **Nothing drastic:** it never rebases, merges, resets or forces. Those stay in a terminal.

[Everything about the Git panel](docs/git-panel.md)

### Git Diff

**Read a change, file by file.** Click a file in the Git panel and its diff opens in a pane: side by side when it fits, with the changed words marked and the unchanged lines folded away.

![The diff pane: a change side by side, with the changed words marked and one file ticked as viewed](docs/images/git-diff.webp)

<kbd>J</kbd> and <kbd>K</kbd> walk the files, <kbd>V</kbd> marks one as viewed and moves on, and <kbd>S</kbd> switches between Split and Unified. Expand a gap for more context or stage an individual hunk. Choose **Review branch…** to compare against a base, save feedback on changed lines and return to the changes since your last review. [Everything about the diff pane](docs/git-diff.md)

### File Editor

**An editor beside the terminals.** Single-click files in the Files panel to browse them in one italicized tab. Press Enter in Files or start editing to keep its tab open. Double-click also keeps it open by default. <kbd>Cmd</kbd>+<kbd>S</kbd> saves, nothing is saved by itself, and unsaved text survives a restart.

![A Markdown file in the editor, and its rendered preview](docs/images/file-editor.webp)

- **From a terminal:** Cmd-click `src/app.ts:42:7` and it opens at that line and column.
- **Previews:** Markdown, images, PDF, CSV, SVG and HTML, with file details in the footer.
- **Two files at once:** <kbd>Cmd</kbd>+<kbd>\\</kbd> or a dragged tab puts a file on a second side, beside the first or under it. Markdown can show its preview there while you type.
- **Since the last commit:** a strip beside the text marks the lines added, changed and deleted.
- **The usual tools:** find and replace, several cursors, line and comment commands.

[Everything about the file editor](docs/file-editor.md)

### Project Search

**Search and replace across the project.** <kbd>Cmd</kbd>+<kbd>Shift</kbd>+<kbd>F</kbd> switches between Search and Files. Search runs as you type in a repository. Open the replace row and every match shows what it becomes. [Powered by ripgrep](https://github.com/BurntSushi/ripgrep)

![The search panel beside the editor: matches grouped by file, each showing its replacement](docs/images/project-search.webp)

- **Narrow it:** match case, whole words, regular expressions, files to include and exclude.
- **Replace** one match, a file or all of them, and undo the last replace.
- **Walk the results** from anywhere with <kbd>F4</kbd> and <kbd>Shift</kbd>+<kbd>F4</kbd>.

[Everything about project search](docs/project-search.md)

### Go to File

**Any file, a few letters away.** <kbd>Cmd</kbd>+<kbd>O</kbd>, then some of the name: words in any order, `gp main` finds `git-panel/main.js`, and `:12` goes to a line. With nothing typed, the files opened lately come first.

![The Go to File popup with two words typed and the files that match](docs/images/go-to-file.webp)

[Everything about go to file](docs/go-to-file.md)

### File Explorer

**The Files panel, as a file manager.** Right-click for new, rename, duplicate, copy, paste and Trash, drag to move, and <kbd>Cmd</kbd>+<kbd>Z</kbd> takes back the last move, rename or Trash.

![The Files panel with its right-click menu, beside the editor](docs/images/file-actions.webp)

- **At a glance:** each type's icon, a dot on folders with changes inside, and the file in the editor highlighted.
- **To a terminal:** drag a file onto a terminal to paste its path, a quick way to hand it to an agent.
- **In and out.** Drop files in from Finder, open one in a [configured external app](docs/external-apps.md), or show it in your desktop’s file manager.
- **Search:** the header opens Project Search, and the folder menu can narrow it to that folder.

[Everything about File Explorer](docs/file-actions.md)

### Hide Names

**A screenshot without your project names.** <kbd>Cmd</kbd>+<kbd>Shift</kbd>+<kbd>H</kbd> gives every space, folder, tab, branch and machine around the content a plausible made-up name, the same one every time. What the panes show stays real: that is the content you chose to show.

![The same window twice: with its real names, and with made-up names](docs/images/hide-names.webp)

[Everything about hide names](docs/hide-names.md)

### Workspace controls

Use the status bar arrows, <kbd>Cmd</kbd>+<kbd>Shift</kbd>+<kbd>←</kbd>/<kbd>→</kbd> or a mouse side button over a terminal to return to the tab, pane and side panel you left, even after a restart. Right-click either arrow to jump to a recent workspace. **Quick Actions** opens with <kbd>Alt</kbd>+<kbd>Q</kbd> or the adjacent status button. Save a project command once and run it in a new terminal tab on that project’s machine.

![Quick Actions with saved DDEV commands, the recent workspaces menu, and the Back and Forward arrows in the status row](docs/images/workspace-tools.webp)

[Back and Forward](docs/back-forward.md) · [Quick Actions](docs/quick-actions.md)

### Spotify Mini

The status equalizer moves while Spotify plays. Pause keeps the song, artist and controls in place. Long names scroll. **Ctrl+Cmd+P** plays or pauses from a terminal, and **Ctrl+Cmd+M** opens the player with artwork, volume and pinned playlists. Works with the Spotify desktop app on macOS and a Free account. [Spotify Mini controls and setup](docs/spotify-mini.md)

![Spotify Mini with pinned playlists, and its controls in the status row while playing and paused](docs/images/spotify-mini.webp)

## The same everywhere

Three things hold for every feature, so the pages don't repeat them:

- **Other machines.** A space on another machine works the same way: files, search, git and the editor run there through Herdr, with nothing installed. What needs this Mac (opening in an app, Finder, the clipboard, the Trash) is offered only for files here.
- **Nothing is overwritten or lost quietly.** A file operation onto a name that exists is refused, a save over a change made elsewhere asks first, discarded git changes become a stash, and the Git panel checks that what it showed is still true before it changes anything.
- **Quiet in the background.** The panels read while they are on screen and Herdr is the active app, and catch up when you come back.

## Keys

All in `keys.json`. A feature's page says what each key does; this is what to copy into a `keys.json` of your own.

| For | Copy |
|---|---|
| Undo in the Files panel | `"cmd-z": "file-explorer.undo"` in `global` |
| Copy Path, Copy Relative Path and Move to Trash in the Files panel | the section `mod:file-explorer` |
| The editor | the sections `mod:file-editor` and `mod:file-editor > Input`, plus `cmd-shift-e` from `global` to toggle its pane with the Power Tools tab bar |
| Git Panel | `ctrl-cmd-g` from `global` to toggle Git with the Power Tools tab bar |
| Project Search | the sections `mod:project-search` and `mod:project-search > Input`, and `cmd-shift-f`, `f4`, `shift-f4` from `global` |
| Go to File | the section `mod:go-to-file > Input`, and `cmd-o` from `global` |
| Back and Forward | `cmd-shift-left` and `cmd-shift-right` from `global` |
| Quick Actions | `alt-q` from `global` |
| Spotify Mini | The `spotify-mini` actions in `global` (Ctrl+Cmd with M, P, arrows or L) |
| Hide Names | `cmd-shift-h` from `global` |
| Usage | `cmd-shift-u` from `global` |
| Jumping to an agent | `cmd-alt-1` to `cmd-alt-9` from `global` |

Commands without a key (folders, the Git panel's, the diff's, more of the editor's) are in the command palette, Cmd+Shift+P, and listed on each page.

## Install

### Install and update with herdr-pkg

Start Herdr once. From a clone of this repository, install the community [herdr-pkg manager](https://github.com/manastalukdar/herdr-pkg#install) if you do not already use it. The full install below uses `gh` and `jq`. Sign in with `gh auth login` because the file icons alone exceed GitHub's anonymous hourly download quota.

```sh
git clone https://github.com/manastalukdar/herdr-pkg.git ../herdr-pkg
python3 ../herdr-pkg/scripts/install.py --no-adopt
```

From this repository's checkout, install every mod package, then install and select the layout.

```sh
(
  set -e
  repo=$(gh repo view --json nameWithOwner --jq .nameWithOwner)
  pkg="${HERDR_APP_HOME:-$HOME/.config/herdr-app}/mods/pkg/pkg.py"
  install_package() {
    python3 "$pkg" --json install "$1" --yes | jq -er '
      if .ok then
        (.items[] | "Installed \(.kind) \(.name)"),
        (.skipped_keys[] | "Shortcut already in use: \(.key) (\(.section))")
      else error(.reason)
      end'
  }
  for directory in packages/*/mods; do
    install_package "$repo/${directory%/mods}"
  done
  install_package "$repo"
  herdr-app do layout.switch '{"name":"herdr-powertools"}'
)
```

For one feature, install its folder under [packages/](packages). If you installed Space Folders previously, follow the [Spaces Sidebar upgrade instructions](docs/spaces-sidebar.md#upgrading-from-space-folders).

```sh
repo=$(gh repo view --json nameWithOwner --jq .nameWithOwner)
pkg="${HERDR_APP_HOME:-$HOME/.config/herdr-app}/mods/pkg/pkg.py"
python3 "$pkg" install "$repo/packages/agent-usage" --yes
```

The feature recipes explain where to place the mods and which companion tools they open. Resolve any shortcut conflicts the manager reports.

Open **Packages** and choose **Update all** to update installed mods and layouts. Newly added tools and future shortcut changes are handled separately. To see daily update status, add a layout block with `{"mod":"pkg","props":{"bar":true}}`.

**On Windows.** These notes come from a report on Windows 11 with Herdr 0.1.20 ([#14](https://github.com/stefanoginella/herdr-powertools/issues/14)); I have no Windows machine to try them on. Run the scripts above in Git Bash, with `py -3` in place of `python3`, which on Windows is often only the Microsoft Store's alias. `jq` and ripgrep install with winget (`jqlang.jq`, `BurntSushi.ripgrep.MSVC`). The `file-explorer` package takes about ten minutes, because its roughly 1,280 files are fetched one by one. Spotify Mini works on macOS only, and the layout does without its package (see the dependencies below).

**On Windows, from a clone.** Install [Git for Windows](https://git-scm.com/download/win), Node.js and ripgrep (`rg.exe` on the PATH; winget's `BurntSushi.ripgrep.MSVC`, or the zip from its releases where there is no winget), start Herdr once, then from a clone of this repository run `py -3 docs\install-windows.py`. It copies every mod but Spotify Mini into the Herdr home, adds `keys.windows.json`'s shortcuts where your `keys.json` has the key free (the old file is kept as `keys.json.bak-powertools`), checks each mod and switches to the layout. Run it again after a `git pull`. On Windows:

- The mods run their file and Git scripts with Git for Windows' `sh.exe`: Herdr's own `exec` finds no `sh` on the Windows PATH (`sh.js`).
- Move to Recycle Bin, its undo, and Copy and Paste of files go through File Explorer's Recycle Bin and clipboard. On a drive with no Recycle Bin (a network drive, a USB stick) Move to Recycle Bin refuses, rather than have Windows delete the file for good, and a file too big for the bin gets Windows' own question, as in File Explorer.
- The shortcuts are `keys.windows.json`: Alt+O Go to File, Alt+E Editor, Alt+G Git, Alt+Shift+F Search (F4 and Shift+F4 step through matches), Alt+Shift+U Usage, Ctrl+Shift+H hide names, Alt+Shift+Left and Right Back and Forward, Alt+Shift+Z undo in Files, Alt+Shift+C and Alt+Shift+R Copy Path and Copy Relative Path in Files, Delete to move the selected entries to the Recycle Bin in Files, Alt+Shift+1 to 9 an agent, Alt+Q Quick Actions; in the editor Ctrl+S, Ctrl+F, Ctrl+H, F3, Ctrl+D and the rest as in VS Code. Ctrl+Enter commits in the Git panel. Herdr's own Windows keys are left as they are.
- Not on Windows yet: the editor's image and PDF previews and the pictures in Markdown previews (they run `mktemp`, `rm`, `find` and `sh` directly), and Hide Names showing names again when Herdr starts (its check uses `ps`): names hidden when Herdr closed stay hidden until you switch them back.

### Dependencies and layout placement

- The collection was built against Herdr 0.1.21. The layout needs 0.1.19 or later (its options and the program-colored tabs and pane headers).
- `file-explorer`, `project-search`, `go-to-file`, `editor-links` and `git-panel` open files in `file-editor`. `git-panel` needs `git-diff`, which is what a click on a file opens.
- `project-search` and `go-to-file` need [ripgrep](https://github.com/BurntSushi/ripgrep) (`brew install ripgrep`), also on another machine whose project is searched. `agent-usage` needs `node`. The Git panel's GitHub marks need [`gh`](https://cli.github.com), and its message writer `claude` or `codex`.
- `editor-links` is turned on by the layout's `"link_handlers": ["editor-links"]` (Herdr adds it to a layout of your own the first time it sees the mod).
- `go-to-file` and the `agent-usage` dialog are in no layout: their keys open them.
- `machine-stats` draws nothing itself in the layout: `spaces-sidebar` draws its rows. The layout does without it, as with Spotify Mini: its **Machine stats** switch hides the collector's block. On a Mac, temperature and power need [macmon](https://github.com/vladkens/macmon); GPU figures on Linux and Windows need `nvidia-smi`.
- `spotify-mini` works on macOS only. The layout does without it: leave the package out and the status row has nothing in its place, with the layout's **Spotify Mini** switch in Settings → Look off. I tried that on a Mac without the package, not on Windows or Linux. On a Mac the same switch takes Spotify Mini out of the status row.
- The four hide names mods, `spaces-sidebar`, `mark-agents-unread`, `agent-usage` and `machine-stats` share the mode: with only some of them, only those hide their names. `hide-names` holds the command that switches it.

To place an individual mod in your layout, set the `spaces` block to `{ "mod": "spaces-sidebar" }`, the `agents` block to `{ "mod": "mark-agents-unread" }`, the `files` block to `{ "mod": "file-explorer" }`, or the `changes` block to `{ "mod": "git-panel" }`. The usage widget takes a 62 px block with `{ "mod": "agent-usage", "props": { "role": "side" } }`. Machine stats takes a 0 px block with `{ "mod": "machine-stats", "props": { "headless": true } }`, and `spaces-sidebar` draws the rows. As shown in `herdr-powertools.json`, `project-search` needs the panel and an always-visible block with props `{ "keys": true, "show": { ... } }`. That block can be 0 px tall and handles Cmd+Shift+F. Clone a shipped layout before editing it.

```sh
herdr-app do layout.clone '{"name":"main","as":"my-layout"}'
```

The layout and the cloned mods are copies of Herdr's `main`, `spaces`, `agents`, `files`, `tabs`, `pane`, `workspace-status` and `toast`, so they don't pick up changes Herdr makes to those later.

## How the repository works

The mod sources live under `packages/<feature>/mods/` and the layout in `layouts/`. Herdr runs the copies in its own folder, the Herdr home (`~/.config/herdr-app`, or `HERDR_APP_HOME`). Clone this repository anywhere else and run `python3 docs/sync-mods.py` to copy the mods and the layout into the home. Add `--watch` to keep those copies synced while you edit, so Herdr can hot-reload them. The script needs `rsync`. To test in a separate app home, pass the same path as `--home` to the script and `HERDR_APP_HOME` to Herdr. Use the copies, not symlinks: Herdr does not reload a mod it reaches through a link.

After each sync the script runs the home's own `post-sync`, when there is an executable of that name: the place to build a personal layout on top of this one. The root `keys.json` is the reference keymap that the package shortcuts are generated from. Your own `keys.json` stays in the home, and `--check` lists the shortcuts it binds differently.

If your checkout was your Herdr home, which an earlier version of this page allowed, move the repository out before you pull. Your branches come along, and your settings, keys and Herdr's state stay where they are:

```sh
mkdir ~/herdr-powertools
mv ~/.config/herdr-app/.git ~/herdr-powertools/
cd ~/herdr-powertools && git restore . && git pull
python3 docs/sync-mods.py
```

The `packages/`, `docs/` and other repository files left in the home can then be deleted.

To keep those copies in step with git, turn on the repository's hooks once in each clone: `git config core.hooksPath .githooks`. After a pull, a checkout or a rebase they sync the home. Before a push they check that the home holds what the checkout does (`python3 docs/sync-mods.py --check`), that shared helper copies match (`python3 docs/check-shared.py`), that the tests of every package the push changes pass, and that the gallery files are up to date; `git push --no-verify` skips the checks. The home holds the main checkout's copies: in a linked worktree (`git worktree add`) the hooks neither sync it nor compare it, unless `POWERTOOLS_SYNC=1` is set.

The gallery check needs Pillow. Set it up once from the repository root so Herdr and your terminal use the same Python for the gallery check.

```sh
python3 -m venv .venv
.venv/bin/python -m pip install Pillow
```

The hook uses `python3` from its PATH when there is no `.venv/bin/python`.

To send a fix or propose a feature, read [CONTRIBUTING.md](CONTRIBUTING.md) first.

## License

Herdr Power Tools and the parts derived from Herdr are Apache-2.0. The bundled Material Icon Theme icons, Back and Forward, Quick Actions and the macOS notification listener adapted for Spotify Mini are MIT. [LICENSE](LICENSE) · [NOTICE](NOTICE)
