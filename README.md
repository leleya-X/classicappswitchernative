# Classic App Switcher Native

A simplified, system-native fork of
[Classic App Switcher](https://github.com/mr-pixel-dev/classic-app-switcher)
for GNOME Shell.

The panel button shows the focused application and opens a menu for switching
apps, minimizing them, and moving them between workspaces.

## Why this fork

The upstream extension is feature-rich, but it also patches several GNOME Shell
internals and rewrites system keybindings while it is enabled. This fork keeps
the workflow and drops the hacks:

- Uses the standard `PanelMenu.Button` menu instead of manually creating and
  positioning a separate popup menu.
- Uses the shell theme for menu backgrounds, borders and the boxpointer.
  Blur My Shell's popup blur now applies to both menus.
- Never writes to `org.gnome.shell.keybindings` or any other GNOME-wide
  settings. The upstream `toggle-message-tray` reset on lock/unlock is gone.
- No prototype patches for the overview, the dash, or the window menu.

## Features

- Panel indicator with the focused app's icon and optional name.
- Left-click menu:
  - Hide (minimize) the current application
  - Hide all other applications on the workspace
  - Show all minimized windows
  - Quit the current application
  - Running application list with window counts, per workspace
  - Move the current application to another workspace
- Right-click context menu:
  - Application actions from its desktop file
  - App Settings
  - Window list with per-window activation
  - Move the focused window to another workspace
- Scroll the panel button to cycle through apps on the current workspace.
- Middle-click the panel button to open a new window of the focused app.
- `Super+F` toggles the switcher menu (`toggle-switcher` keybinding).
- Panel area/offset preferences and an optional icon-only mode.

## Removed from upstream

- Mac-style keyboard shortcuts (`Super+H/M/U/Q/W`, etc.) and the keybinding
  overrides they required.
- Overview desaturation effects for hidden/minimized windows.
- Filtering hidden windows out of Activities Overview.
- The `DashIcon.activate` override.
- Renaming entries in GNOME's window menu.
- Custom hide/fade animations and custom boxpointer styling.

## Requirements

- GNOME Shell 46–51 (developed and tested on GNOME Shell 51, Wayland).
- No third-party dependencies.

## Install

From source:

```bash
git clone git@github.com:leleya-X/classicappswitchernative.git
cd classicappswitchernative
make install
```

Then log out and back in: GNOME Shell caches extension modules for the whole
session, so a Wayland session cannot hot-reload them.

## Publishing to extensions.gnome.org

`make pack` produces the upload package:

```bash
make pack
# build/classic-app-switcher-native@leleya-X.shell-extension.zip
```

The package intentionally does not contain `schemas/gschemas.compiled`;
extensions.gnome.org builds the schema itself for GNOME 45+ packages. Upload
the zip plus at least one screenshot in the EGO submission form.

## Notes

- The extension uses its own UUID (`classic-app-switcher-native@leleya-X`),
  settings schema and GResource path, so it can be installed alongside the
  upstream Classic App Switcher without conflicting with it.
- The extension does not change GNOME-wide settings. Notification-list and
  clipboard shortcuts are left for the user to configure.
- The menus are standard `PopupMenu`s, so shell themes and Blur My Shell work
  as they do for native menus.

## License

GNU General Public License v3.0. See [LICENSE](LICENSE) and [CREDITS](CREDITS).

This is a derivative work based on Classic App Switcher by Mr Pixel.
