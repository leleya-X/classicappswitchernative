'use strict';

import Gio from 'gi://Gio';
import Meta from 'gi://Meta';
import Shell from 'gi://Shell';

import {Extension} from 'resource:///org/gnome/shell/extensions/extension.js';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';

import {toggleSwitcherMenu} from './eventHandlers.js';
import {ClassicAppSwitcher} from './indicator.js';

export default class ClassicAppSwitcherExtension extends Extension {
    enable() {
        this._settings = this.getSettings();

        this._resource = Gio.Resource.load(`${this.path}/resources.gresource`);
        Gio.resources_register(this._resource);

        this._switcher = new ClassicAppSwitcher(this._settings);
        Main.panel.addToStatusArea(
            this.uuid,
            this._switcher,
            Math.max(0, this._settings.get_int('position-in-box')),
            this._settings.get_string('panel-box')
        );

        Main.wm.addKeybinding(
            'toggle-switcher',
            this._settings,
            Meta.KeyBindingFlags.NONE,
            Shell.ActionMode.NORMAL |
                Shell.ActionMode.OVERVIEW |
                Shell.ActionMode.POPUP,
            () => toggleSwitcherMenu(this._switcher)
        );
    }

    disable() {
        Main.wm.removeKeybinding('toggle-switcher');

        this._switcher?.destroy();
        this._switcher = null;

        if (this._resource) {
            Gio.resources_unregister(this._resource);
            this._resource = null;
        }

        this._settings = null;
    }
}
