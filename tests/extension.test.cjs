// SPDX-License-Identifier: GPL-2.0-or-later

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {test} = require('node:test');
const vm = require('node:vm');

class SignalEmitter {
    constructor() {
        this.handlers = new Map();
        this.nextId = 1;
    }

    connect(signal, callback) {
        const id = this.nextId++;
        this.handlers.set(id, {signal, callback});
        return id;
    }

    disconnect(id) {
        assert.ok(this.handlers.delete(id));
    }

    connectObject(signal, callback, owner) {
        const id = this.connect(signal, callback);
        this.handlers.get(id).owner = owner;
    }

    disconnectObject(owner) {
        for (const [id, handler] of this.handlers) {
            if (handler.owner === owner)
                this.disconnect(id);
        }
    }

    emit(signal, ...args) {
        for (const handler of this.handlers.values()) {
            if (handler.signal === signal)
                handler.callback(this, ...args);
        }
    }
}

class Label {
    constructor(properties) {
        Object.assign(this, properties);
    }

    destroy() {
        this.destroyed = true;
        this.parent.children.splice(this.parent.children.indexOf(this), 1);
    }
}

class Icon extends SignalEmitter {
    constructor() {
        super();
        this.visible = true;
    }

    setVisible(visible) {
        if (this.visible === visible)
            return;
        this.visible = visible;
        this.emit('notify::visible');
    }
}

class Output extends SignalEmitter {
    constructor(level) {
        super();
        this.level = level;
        this.muted = false;
    }

    getLevel() {
        return this.level;
    }

    getIcon() {
        if (this.level === null)
            return null;
        return this.muted || this.level === 0
            ? 'audio-volume-muted-symbolic'
            : 'audio-volume-high-symbolic';
    }

    update(level, muted = false) {
        this.level = level;
        this.muted = muted;
        this.emit('stream-updated');
    }
}

class Indicator {
    constructor(level, visible) {
        this._indicator = new Icon();
        this._output = new Output(level);
        this.children = [this._indicator];
        this._indicator.visible = visible;
        this._indicator.connect('notify::visible', () => this._syncIndicatorsVisible());
        this._output.connect('stream-updated',
            () => this._indicator.setVisible(this._output.getIcon() !== null));
        this._syncIndicatorsVisible();
    }

    insert_child_above(child, sibling) {
        assert.ok(this.children.includes(sibling));
        child.parent = this;
        this.children.splice(this.children.indexOf(sibling) + 1, 0, child);
    }

    _syncIndicatorsVisible() {
        this.visible = this.children.some(child => child.visible);
    }
}

const source = fs.readFileSync(path.join(__dirname, '..', 'extension.js'), 'utf8');

async function setup(level = 0.456, visible = true, delayed = false) {
    const indicator = new Indicator(level, visible);
    const quickSettings = {
        _volumeOutput: delayed ? undefined : indicator,
        _indicators: new SignalEmitter(),
    };
    const context = vm.createContext({});
    const imports = new Map([
        ['gi://Clutter', {default: {ActorAlign: {CENTER: 1}}}],
        ['gi://St', {default: {Label}}],
        ['resource:///org/gnome/shell/extensions/extension.js',
            {Extension: class {}}],
        ['resource:///org/gnome/shell/ui/main.js',
            {panel: {statusArea: {quickSettings}}}],
    ]);

    const module = new vm.SourceTextModule(source, {context});
    await module.link(specifier => {
        const exports = imports.get(specifier);
        assert.ok(exports, specifier);
        return new vm.SyntheticModule(Object.keys(exports), function () {
            for (const [key, value] of Object.entries(exports))
                this.setExport(key, value);
        }, {context});
    });
    await module.evaluate();

    const extension = new module.namespace.default();
    extension.enable();

    return {extension, indicator, icon: indicator._indicator, output: indicator._output, quickSettings};
}

test('adds the initial percentage after the native icon', async () => {
    const {extension, indicator, icon} = await setup();
    assert.deepEqual(indicator.children, [icon, extension._label]);
    assert.equal(extension._label.text, '46%');
    assert.equal(extension._label.visible, true);
    assert.equal(extension._label.y_align, 1);
});

test('updates the same label as the volume increases and decreases', async () => {
    const {extension, indicator, output} = await setup();
    const label = extension._label;
    for (const [level, expected] of [[0.2, '20%'], [0.8, '80%'], [0.4, '40%']]) {
        output.update(level);
        assert.equal(label.text, expected);
        assert.equal(extension._label, label);
        assert.equal(indicator.children.length, 2);
    }
});

test('handles mute, unmute, zero, maximum and amplified volume', async () => {
    const {extension, output} = await setup();
    for (const [level, muted, expected] of [
        [0.75, true, '0%'], [0.75, false, '75%'], [0, false, '0%'],
        [1, false, '100%'], [1.25, false, '125%'],
    ]) {
        output.update(level, muted);
        assert.equal(extension._label.text, expected);
        assert.equal(extension._label.visible, true);
    }
});

test('hides the percentage without an output and restores it on reconnection', async () => {
    const {extension, indicator, icon, output} = await setup();
    output.update(null);
    assert.equal(icon.visible, false);
    assert.equal(extension._label.visible, false);
    assert.equal(indicator.visible, false);
    output.update(0.65);
    assert.equal(extension._label.text, '65%');
    assert.equal(extension._label.visible, true);
    assert.equal(indicator.visible, true);
});

test('follows native icon visibility independently of stream updates', async () => {
    const {extension, indicator, icon} = await setup();
    icon.setVisible(false);
    assert.equal(extension._label.visible, false);
    assert.equal(indicator.visible, false);
    icon.setVisible(true);
    assert.equal(extension._label.visible, true);
    assert.equal(indicator.visible, true);
});

test('handles hidden initial state and invalid levels', async () => {
    const {extension, indicator, output} = await setup(null, false);
    assert.equal(extension._label.visible, false);
    assert.equal(indicator.visible, false);
    for (const level of [NaN, Infinity, -Infinity]) {
        output.update(level);
        assert.equal(extension._label.visible, false);
    }
    output.update(0.35);
    assert.equal(extension._label.text, '35%');
    assert.equal(extension._label.visible, true);
});

test('removes its label and signals on disable and re-enable', async () => {
    const {extension, indicator, icon, output} = await setup();
    const label = extension._label;
    extension.disable();
    assert.deepEqual(indicator.children, [icon]);
    assert.equal(label.destroyed, true);
    assert.equal(icon.handlers.size, 1);
    assert.equal(output.handlers.size, 1);
    output.update(0.9);
    assert.equal(label.text, '46%');
    extension.enable();
    assert.equal(extension._label.text, '90%');
    assert.equal(indicator.children.length, 2);
    assert.equal(icon.handlers.size, 2);
    assert.equal(output.handlers.size, 2);
    extension.disable();
    assert.deepEqual(indicator.children, [icon]);
    assert.equal(icon.handlers.size, 1);
    assert.equal(output.handlers.size, 1);
});

test('waits for the native output indicator on asynchronous startup', async () => {
    const {extension, indicator, quickSettings} = await setup(0.456, true, true);
    assert.equal(indicator.children.length, 1);
    assert.equal(quickSettings._indicators.handlers.size, 1);
    quickSettings._indicators.emit('child-added', {});
    assert.equal(indicator.children.length, 1);
    quickSettings._volumeOutput = indicator;
    quickSettings._indicators.emit('child-added', indicator);
    assert.equal(extension._label.text, '46%');
    assert.equal(indicator.children.length, 2);
    assert.equal(quickSettings._indicators.handlers.size, 0);
    quickSettings._indicators.emit('child-added', indicator);
    assert.equal(indicator.children.length, 2);
    extension.disable();
    assert.equal(indicator.children.length, 1);
});

test('cancels the pending attachment on disable and attaches on re-enable', async () => {
    const {extension, indicator, quickSettings} = await setup(0.456, true, true);
    extension.disable();
    assert.equal(quickSettings._indicators.handlers.size, 0);
    quickSettings._volumeOutput = indicator;
    quickSettings._indicators.emit('child-added', indicator);
    assert.equal(indicator.children.length, 1);
    extension.enable();
    assert.equal(indicator.children.length, 2);
    extension.disable();
    assert.equal(indicator.children.length, 1);
});
