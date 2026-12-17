# Terminal for Lerd

> A terminal on every [Lerd](https://lerd.sh) site's tab in the dashboard, in
> the site's PHP container or on this machine, with tabs that stay open while
> you move around.

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Lerd plugin](https://img.shields.io/badge/lerd-plugin-ff2d20)](https://plugins.lerd.sh)
[![Lerd 1.40+](https://img.shields.io/badge/lerd-1.40%2B-ff2d20)](https://lerd.sh)
[![Reddit](https://img.shields.io/badge/Reddit-r%2Flerd-ff2d20?logo=reddit)](https://reddit.com/r/lerd)
[![Discord](https://img.shields.io/badge/Discord-Join-5865F2?logo=discord&logoColor=white)](https://discord.gg/5JK54s7xCC)

![The Terminal tab with a container shell and a host shell open side by side as tabs](docs/terminal.png)

Running a quick command for a site usually means switching to another window, finding the project folder and remembering which PHP container serves it. This plugin puts the shell on the site itself: open the **Terminal** tab and you are in the site's folder, either inside its PHP container with the same PHP, composer and extensions the site runs on, or on this machine with your own tools.

## Install

```bash
lerd plugin install terminal
```

## Use

Open a site in the dashboard and pick the **Terminal** tab. It opens a shell in the site's PHP container straight away.

- **Tabs:** **+** opens another terminal, **×** or a middle-click closes one, and Shift+Left and Shift+Right move between them. Double-click the empty end of the bar for a new tab.
- **Container or host:** the **Container | Host** switch says where the open tab runs. Flipping it moves that tab to the other side, and **+** opens new tabs on whichever side it shows. On a Mac with Lerd's native runtime there is no container, so the tab opens on the host and the switch is left out.
- **Text size:** **A−** and **A+**, or Ctrl+- and Ctrl+=, with Ctrl+0 to go back to the default. The size is kept for every site.
- **Clear and restart:** the eraser clears the screen, the arrow starts the tab's shell again.
- **Maximize:** the last button makes the terminal cover the whole dashboard, and brings it back.
- **Coming back:** a tab you have typed in keeps running when you leave the Terminal tab or reload the dashboard, and is there again with its output when you return. Tabs you never typed in are dropped. Everything ends a few seconds after you close the last dashboard window.

The full instructions are on the plugin's **Documentation** tab in the dashboard.

![The terminal maximized over the whole dashboard](docs/maximized.png)

## What it adds to Lerd

A **Terminal** tab on each site, and four API endpoints the tab calls, all answering only the dashboard on this machine: `container` and `host`, which are the two kinds of terminal, `info`, which names who each shell runs as, and `settings`, which keeps the text size. No commands, hooks, MCP tools, notifications, services or frameworks.

## What it does

- Opens the container shell with `lerd shell` in the site's folder, or a worktree's when the tab is on one, so it is the same shell `lerd shell` gives you in a terminal.
- Opens the host shell as your login shell in the same folder.
- Names each tab after who the shell runs as: `root@php8.5` for the container, which shares this machine's hostname and so is named by its PHP version, and your user and host for this machine.
- Draws the terminal with [xterm.js](https://xtermjs.org), shipped in the plugin, in the dashboard's own colours, light or dark.
- Ships the icons of [Nerd Fonts](https://www.nerdfonts.com), so prompts such as starship's show them without a font to install.

## What it reads, changes and sends

A terminal runs whatever you type in it, as you, with everything you can do, in the site's container or on this machine. The plugin itself reads only who you are and the site's folder, to name the tabs, and keeps the text size in its data folder. Lerd treats both terminals as host only, so a dashboard opened from another device does not reach them unless remote full access is on, and a site's own pages never do. Nothing leaves your machine.

## Requirements

- Lerd 1.40 or newer

## Development

```bash
npm install
npm run vendor
npm run symbols
lerd plugin install .
npx playwright install chromium
npm test
```

The terminal is drawn by [xterm.js](https://github.com/xtermjs/xterm.js) and its fit and unicode11 addons, at the versions `package.json` pins. `ui/vendor/` holds their published builds as npm ships them, copied by `npm run vendor`, so they can be checked against the hashes in `package-lock.json`. `ui/vendor/symbols.css` is the Nerd Fonts symbols font, built by `npm run symbols` from the release and checksum pinned in `scripts/symbols.sh`; that step needs `pyftsubset` from fonttools and is only for changing the font.

## License

MIT, and xterm.js under its own MIT license in `ui/vendor/LICENSE-xterm`. The Nerd Fonts icons are under the licenses in `ui/vendor/LICENSE-symbols`.
