<p align="center">
  <img src="assets/icon.png" alt="Volume Panel Percentage icon" width="192">
</p>

<h1 align="center">Volume Panel Percentage</h1>

<p align="center">A minimal volume percentage indicator for the native GNOME Shell top panel.</p>

<p align="center">
  <img alt="Version 1.0.1" src="https://img.shields.io/badge/version-1.0.1-blue">
  <img alt="GNOME Shell 46 and 50" src="https://img.shields.io/badge/GNOME%20Shell-46%20%7C%2050-blue">
  <a href="LICENSE"><img alt="License GPL-2.0-or-later" src="https://img.shields.io/badge/license-GPL--2.0--or--later-green"></a>
</p>

The original icon, theme and Quick Settings menu are preserved. The percentage follows the default output device and updates automatically when the volume or mute state changes.

## Preview

<p align="center">
  <img src="assets/screenshot.png" alt="GNOME top panel showing the volume at 48% alongside native system indicators" width="192">
</p>

## Compatibility

- GNOME Shell 46 (Ubuntu 24.04) and 50 (Ubuntu 26.04).
- No additional runtime dependencies.

The extension uses internal GNOME Shell components; compatibility with other major versions is not assumed.

## Installation

From the repository root, build and install the extension for the current user:

```sh
gnome-extensions pack --force --extra-source=LICENSE .
gnome-extensions install --force volume-panel-percentage@danielvedovato.it.shell-extension.zip
```

Log out and back in if GNOME Shell does not detect the new extension. Then enable it:

```sh
gnome-extensions enable volume-panel-percentage@danielvedovato.it
```

Muted output is displayed as 0%. The percentage is hidden when the native output indicator is hidden.

## Uninstallation

```sh
gnome-extensions disable volume-panel-percentage@danielvedovato.it
gnome-extensions uninstall volume-panel-percentage@danielvedovato.it
```

Disabling the extension restores the original panel.

## Testing

Run the automated tests with Node.js 22 or later:

```sh
node --experimental-vm-modules --test tests/extension.test.cjs
```

The tests use GNOME Shell API mocks. Validate the actual panel indicator and extension lifecycle in GNOME Shell 46 and 50 sessions as well.

## Contributing

Use [Conventional Commits](https://www.conventionalcommits.org/) for commit messages. Keep changes focused and follow the [GNOME Shell extension review guidelines](https://gjs.guide/extensions/review-guidelines/review-guidelines.html).

## License

[GPL-2.0-or-later](LICENSE).
