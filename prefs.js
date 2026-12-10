'use strict';

import Gdk from 'gi://Gdk';
import Gio from 'gi://Gio';
import Gtk from 'gi://Gtk';

import {ExtensionPreferences} from 'resource:///org/gnome/Shell/Extensions/js/extensions/prefs.js';

import {AboutPage} from './settings/aboutPage.js';
import {PanelPage} from './settings/panelPage.js';

export default class ClassicAppSwitcherPrefs extends ExtensionPreferences {
    fillPreferencesWindow(window) {
        const resource = Gio.Resource.load(`${this.path}/resources.gresource`);
        Gio.resources_register(resource);

        const iconTheme = Gtk.IconTheme.get_for_display(
            Gdk.Display.get_default()
        );
        iconTheme.add_resource_path(
            '/org/gnome/shell/extensions/classic-app-switcher-native/icons'
        );

        window._settings = this.getSettings();

        window.add(new AboutPage(window._settings, this.metadata));
        window.add(new PanelPage(window._settings));
    }
}
