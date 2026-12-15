// SPDX-License-Identifier: GPL-2.0-or-later

import Clutter from 'gi://Clutter';
import St from 'gi://St';

import {Extension} from 'resource:///org/gnome/shell/extensions/extension.js';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';

export default class VolumePanelPercentageExtension extends Extension {
    enable() {
        const quickSettings = Main.panel.statusArea.quickSettings;
        if (quickSettings._volumeOutput) {
            this._attach(quickSettings._volumeOutput);
            return;
        }

        quickSettings._indicators.connectObject('child-added', (_, child) => {
            if (child === quickSettings._volumeOutput) {
                quickSettings._indicators.disconnectObject(this);
                this._attach(child);
            }
        }, this);
    }

    _attach(indicator) {
        this._indicator = indicator;
        this._icon = this._indicator._indicator;
        this._output = this._indicator._output;

        this._label = new St.Label({
            y_align: Clutter.ActorAlign.CENTER,
            visible: false,
        });
        this._indicator.insert_child_above(this._label, this._icon);

        this._streamUpdatedId = this._output.connect('stream-updated',
            () => this._sync());
        this._iconVisibleId = this._icon.connect('notify::visible',
            () => this._sync());

        this._sync();
    }

    _sync() {
        const level = this._output.getLevel();
        const visible = this._icon.visible && Number.isFinite(level);

        if (visible) {
            const muted = this._output.getIcon() === 'audio-volume-muted-symbolic';
            this._label.text = muted ? '0%' : `${Math.round(level * 100)}%`;
        }

        this._label.visible = visible;
        // The native indicator derives its visibility from all its children.
        this._indicator._syncIndicatorsVisible();
    }

    disable() {
        if (!this._indicator) {
            Main.panel.statusArea.quickSettings._indicators.disconnectObject(this);
            return;
        }
        this._output.disconnect(this._streamUpdatedId);
        this._icon.disconnect(this._iconVisibleId);
        this._label.destroy();
        this._indicator._syncIndicatorsVisible();

        this._streamUpdatedId = null;
        this._iconVisibleId = null;
        this._label = null;
        this._output = null;
        this._icon = null;
        this._indicator = null;
    }
}
