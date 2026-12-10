'use strict';

import Clutter from 'gi://Clutter';
import Pango from 'gi://Pango';
import Shell from 'gi://Shell';
import St from 'gi://St';

import {gettext as _} from 'resource:///org/gnome/shell/extensions/extension.js';
import * as PopupMenu from 'resource:///org/gnome/shell/ui/popupMenu.js';

import * as WindowManager from './windowManager.js';
import {addScrolledSection, populateWorkspaceSubmenu} from './menuUtils.js';

/**
 * Build the persistent parts of the switcher menu.
 * @param {import('./indicator.js').ClassicAppSwitcher} switcher
 */
export function createSwitcherMenu(switcher) {
    const menu = switcher.menu;
    menu.actor.add_style_class_name('classic-app-switcher-menu');

    switcher._actionsSection = new PopupMenu.PopupMenuSection();
    menu.addMenuItem(switcher._actionsSection, 0);

    switcher._hideItem = new PopupMenu.PopupMenuItem(_('Hide Application'));
    switcher._hideItem.connect('activate', () =>
        WindowManager.hideCurrentApp(switcher)
    );
    switcher._actionsSection.addMenuItem(switcher._hideItem);

    switcher._hideOthersItem = new PopupMenu.PopupMenuItem(_('Hide Others'));
    switcher._hideOthersItem.connect('activate', () =>
        WindowManager.hideOthers(switcher)
    );
    switcher._actionsSection.addMenuItem(switcher._hideOthersItem);

    switcher._showAllItem = new PopupMenu.PopupMenuItem(_('Show All'));
    switcher._showAllItem.connect('activate', () =>
        WindowManager.showAll(switcher)
    );
    switcher._actionsSection.addMenuItem(switcher._showAllItem);

    switcher._actionsSeparator = new PopupMenu.PopupSeparatorMenuItem();
    switcher._actionsSection.addMenuItem(switcher._actionsSeparator);

    switcher._quitItem = new PopupMenu.PopupMenuItem(_('Quit Application'));
    switcher._quitItem.connect('activate', () =>
        WindowManager.quitCurrentApp(switcher)
    );
    switcher._actionsSection.addMenuItem(switcher._quitItem);

    switcher._separator = new PopupMenu.PopupSeparatorMenuItem();
    menu.addMenuItem(switcher._separator, 2);

    switcher._workspaceSection = new PopupMenu.PopupMenuSection();
    menu.addMenuItem(switcher._workspaceSection, 3);

    switcher._workspaceSubmenu = new PopupMenu.PopupSubMenuMenuItem(
        _('Move to Workspace')
    );
    switcher._workspaceSection.addMenuItem(switcher._workspaceSubmenu);
}

/**
 * Update action labels and visibility for the focused app.
 * @param {import('./indicator.js').ClassicAppSwitcher} switcher
 * @param {Shell.App|null} app
 */
export function updateMenu(switcher, app) {
    const tracker = Shell.WindowTracker.get_default();
    const workspace = global.workspace_manager.get_active_workspace();
    const windows = WindowManager.getWorkspaceWindows(workspace);

    switcher._hideItem.label.text = app
        ? _('Hide %s').format(app.get_name())
        : _('Hide Application');
    switcher._quitItem.label.text = app
        ? _('Quit %s').format(app.get_name())
        : _('Quit Application');

    switcher._hideItem.visible = !!app;
    switcher._quitItem.visible = !!app;
    switcher._actionsSeparator.visible = !!app;
    switcher._hideOthersItem.visible =
        !!app &&
        windows.some(win => {
            const winApp = tracker.get_window_app(win);
            return !win.minimized && winApp && winApp !== app;
        });
    switcher._showAllItem.visible = windows.some(win => win.minimized);

    if (app) {
        populateWorkspaceSubmenu(switcher._workspaceSubmenu, index =>
            WindowManager.moveAppToWorkspace(switcher, index)
        );
    } else {
        switcher._workspaceSubmenu.visible = false;
    }

    switcher._separator.visible = switcher._workspaceSubmenu.visible;
}

/**
 * Rebuild the scrollable list of running applications.
 * @param {import('./indicator.js').ClassicAppSwitcher} switcher
 */
export function buildApplicationList(switcher) {
    switcher._appListSection?.destroy();
    switcher._appListSection = null;

    const tracker = Shell.WindowTracker.get_default();
    const workspace = global.workspace_manager.get_active_workspace();
    const focusedApp = tracker.focus_app;
    const apps = WindowManager.getWorkspaceApps(workspace);

    const content = new PopupMenu.PopupMenuSection();

    if (apps.length === 0) {
        const item = new PopupMenu.PopupMenuItem(_('No Applications'));
        item.sensitive = false;
        content.addMenuItem(item);
    } else {
        content.addMenuItem(
            new PopupMenu.PopupSeparatorMenuItem(_('Open Applications'))
        );

        for (const app of apps) {
            const appWindows = app
                .get_windows()
                .filter(
                    win =>
                        win.get_workspace() === workspace &&
                        WindowManager.isAppWindow(win)
                );
            const visibleCount = appWindows.filter(win => !win.minimized).length;
            const item = new PopupMenu.PopupImageMenuItem(
                app.get_name(),
                app.get_icon()
            );

            item.label.clutter_text.ellipsize = Pango.EllipsizeMode.END;

            if (appWindows.length > 1) {
                item.label.get_parent().add_child(
                    new St.Widget({x_expand: true})
                );
                item.label.get_parent().add_child(
                    new St.Label({
                        text: `${visibleCount}/${appWindows.length}`,
                        style_class: 'window-count',
                        y_align: Clutter.ActorAlign.CENTER,
                    })
                );
            }

            if (app === focusedApp) {
                item.setOrnament(PopupMenu.Ornament.CHECK);
            } else if (appWindows.every(win => win.minimized)) {
                item.set_opacity(128);
            }

            item.connect('activate', () =>
                WindowManager.activateApplication(switcher, app, workspace)
            );
            content.addMenuItem(item);
        }
    }

    switcher._appListSection = addScrolledSection(
        switcher.menu,
        1,
        content,
        'app-list-scrollview'
    );
}
