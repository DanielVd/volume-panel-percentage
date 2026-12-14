# Volume Panel Percentage

A minimal GNOME Shell extension that displays the output volume percentage next to the native volume icon in the top panel.

The original icon, theme and Quick Settings menu are preserved. The percentage follows the default output device and updates automatically when the volume or mute state changes.

## Compatibility

- GNOME Shell 46 (Ubuntu 24.04).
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

The tests use GNOME Shell API mocks. Validate the actual panel indicator and extension lifecycle in a GNOME Shell 46 session as well.

## Contributing

Use [Conventional Commits](https://www.conventionalcommits.org/) for commit messages. Keep changes focused and follow the [GNOME Shell extension review guidelines](https://gjs.guide/extensions/review-guidelines/review-guidelines.html).

## License

[GPL-2.0-or-later](LICENSE).
