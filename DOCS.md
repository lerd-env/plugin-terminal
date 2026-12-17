# Terminal

![The Terminal tab](docs/terminal.png)

Adds a **Terminal** tab to every site. It opens with a shell in the site's PHP container, in the site's folder, the same shell `lerd shell` opens: the site's PHP version, composer, its extensions and lerd's zsh prompt. On a worktree's tab the shell starts in the worktree's folder. With an instance picked, both shells run as that instance, so a migration typed there reaches its database (from lerd 2.1), and each instance keeps its own terminals.

The bar across the top holds the tabs. **+** on the left opens another terminal, **×** on a tab or a middle-click on it closes it, and double-clicking the empty end of the bar opens one too. Shift+Left and Shift+Right move to the tab beside the open one. Each tab is named after who its shell runs as, `root@php8.5` in the container and your user and host on this machine, and hovering it shows the folder.

The **Container | Host** switch on the right says where the open tab runs. Flipping it closes that tab's shell and starts one on the other side, and **+** opens new tabs on the side it shows. **Host** is your own login shell on this machine, in the site's folder, with all your tools and settings.

On a Mac with Lerd's [native runtime](https://lerd.sh/features/native-runtime), PHP runs on the Mac itself and the site has no container to open. The tab then opens your login shell and leaves the switch out. A site that still has a PHP container of its own, such as a FrankenPHP one, keeps both.

**A−** and **A+** change the text size, as do Ctrl+- and Ctrl+=, and Ctrl+0 goes back to the default; the size is kept for every site. The eraser clears the screen, and the arrow starts the open tab's shell again. The last button maximizes the terminal over the whole dashboard and brings it back; Escape stays with the shell, so programs like vim keep it.

A tab you have typed in keeps running when you leave the Terminal tab, switch site or reload the dashboard, and comes back with its recent output when you return. A tab you opened and never typed in is dropped when you leave. Every terminal ends a few seconds after the last dashboard window closes, and when its shell exits the tab says so and starts a new one on the next key you press.

The tab only works from the dashboard on this machine, not from another device on the LAN, unless remote full access is on.

## Known limits

- A terminal keeps the last 256 KB of its output for when you come back, so a long build's start may be gone.
- Restarting lerd's dashboard service, as an update does, ends every terminal.
- Ctrl+Shift+T and Ctrl+Shift+W belong to the browser, so tabs open and close with the mouse and the bar.
