'use strict';

import Clutter from 'gi://Clutter';
import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import GObject from 'gi://GObject';
import Pango from 'gi://Pango';
import Shell from 'gi://Shell';
import St from 'gi://St';

import {gettext as _} from 'resource:///org/gnome/shell/extensions/extension.js';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import * as PanelMenu from 'resource:///org/gnome/shell/ui/panelMenu.js';

import * as ContextMenu from './contextMenu.js';
import * as EventHandlers from './eventHandlers.js';
import * as SwitcherMenu from './switcherMenu.js';

const RESOURCE_BASE =
    'resource:///org/gnome/shell/extensions/classic-app-switcher-native/icons';

export const ClassicAppSwitcher = GObject.registerClass(
    class ClassicAppSwitcher extends PanelMenu.Button {
        _init(settings) {
            super._init(0.5, _('Classic App Switcher'));

            // PanelMenu's click gesture reacts to every mouse button. Our own
            // button handler decides which menu each button should open.
            this._clickGesture?.set_enabled(false);

            this._settings = settings;
            this._updateTimeoutId = null;

            this._buildUI();
            SwitcherMenu.createSwitcherMenu(this);
            ContextMenu.createContextMenu(this);
            this._connectSignals();
            this._applySettings();
            this._update();
        }

        _buildUI() {
            this._container = new St.BoxLayout({
                style_class: 'classic-switcher-box',
                x_expand: true,
                y_expand: true,
            });

            this._icon = new St.Icon({
                style_class: 'classic-switcher-icon',
                y_expand: true,
                y_align: Clutter.ActorAlign.CENTER,
            });

            this._label = new St.Label({
                style_class: 'classic-switcher-label',
                y_expand: true,
                y_align: Clutter.ActorAlign.CENTER,
            });
            this._label.clutter_text.ellipsize = Pango.EllipsizeMode.MIDDLE;

            this._container.add_child(this._icon);
            this._container.add_child(this._label);
            this.add_child(this._container);

            this.add_style_class_name('classic-app-switcher');
            this.label_actor = this._label;
            this.accessible_name = _('Application Switcher');

            this.connectObject(
                'button-press-event',
                (_actor, event) => EventHandlers.handleButtonPress(this, event),
                this
            );
            this.connectObject(
                'scroll-event',
                (_actor, event) => EventHandlers.handleScrollEvent(this, event),
                this
            );
            this.connectObject(
                'key-press-event',
                (_actor, event) =>
                    EventHandlers.handleIndicatorKeyPress(this, event),
                this
            );
        }

        _connectSignals() {
            global.display.connectObject(
                'notify::focus-window',
                () => this._scheduleUpdate(),
                this
            );
            global.workspace_manager.connectObject(
                'active-workspace-changed',
                () => this._scheduleUpdate(),
                this
            );
            Shell.WindowTracker.get_default().connectObject(
                'tracked-windows-changed',
                () => this._scheduleUpdate(),
                this
            );
            Main.overview.connectObject(
                'showing',
                () => this._scheduleUpdate(),
                this
            );
            Main.overview.connectObject(
                'hidden',
                () => this._scheduleUpdate(),
                this
            );
            this._settings.connectObject(
                'changed',
                () => this._applySettings(),
                this
            );
            this.menu.connectObject(
                'open-state-changed',
                (_menu, open) => {
                    if (open) {
                        this._contextMenu?.close();
                        this._update();
                    }
                },
                this
            );
        }

        _scheduleUpdate() {
            if (this._updateTimeoutId)
                GLib.source_remove(this._updateTimeoutId);

            this._updateTimeoutId = GLib.timeout_add(
                GLib.PRIORITY_DEFAULT,
                100,
                () => {
                    this._updateTimeoutId = null;
                    this._update();
                    return GLib.SOURCE_REMOVE;
                }
            );
        }

        _update() {
            const focusWindow = global.display.focus_window;
            const app = focusWindow
                ? Shell.WindowTracker.get_default().get_window_app(focusWindow)
                : null;

            if (app) {
                this._icon.gicon = app.get_icon();
                this._label.text = app.get_name();
                this.accessible_name = _(
                    'Application Switcher - %s'
                ).format(app.get_name());
            } else {
                const workspace =
                    global.workspace_manager.get_active_workspace();
                const inOverview = Main.overview.visible;

                this._icon.gicon = Gio.icon_new_for_string(
                    `${RESOURCE_BASE}/${
                        inOverview
                            ? 'shell-overview-symbolic'
                            : 'user-desktop-symbolic'
                    }.svg`
                );
                this._label.text = inOverview
                    ? _('Workspace %d').format(workspace.index() + 1)
                    : _('Desktop');
                this.accessible_name = _(
                    'Application Switcher - %s'
                ).format(this._label.text);
            }

            SwitcherMenu.updateMenu(this, app);
            if (!this.menu.isOpen)
                SwitcherMenu.buildApplicationList(this);
        }

        _applySettings() {
            this._label.visible = this._settings.get_boolean('show-label');

            const boxes = {
                left: Main.panel._leftBox,
                center: Main.panel._centerBox,
                right: Main.panel._rightBox,
            };
            const targetBox =
                boxes[this._settings.get_string('panel-box')] ?? boxes.right;
            const position = Math.max(
                0,
                this._settings.get_int('position-in-box')
            );

            const parent = this.container.get_parent();
            if (!parent)
                return;

            if (
                parent === targetBox &&
                parent.get_children().indexOf(this.container) === position
            )
                return;

            parent.remove_child(this.container);
            targetBox.insert_child_at_index(
                this.container,
                Math.min(position, targetBox.get_children().length)
            );
        }

        closeMenus() {
            this.menu.close();
            this._contextMenu?.close();
        }

        destroy() {
            if (this._updateTimeoutId) {
                GLib.source_remove(this._updateTimeoutId);
                this._updateTimeoutId = null;
            }

            ContextMenu.destroyContextMenu(this);
            super.destroy();
        }
    }
);
