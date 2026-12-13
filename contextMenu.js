'use strict';

import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import Pango from 'gi://Pango';
import St from 'gi://St';

import {gettext as _} from 'resource:///org/gnome/shell/extensions/extension.js';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import * as PopupMenu from 'resource:///org/gnome/shell/ui/popupMenu.js';

import * as WindowManager from './windowManager.js';
import {addScrolledSection, populateWorkspaceSubmenu} from './menuUtils.js';

const RESOURCE_BASE =
    'resource:///org/gnome/shell/extensions/classic-app-switcher-native/icons';

/**
 * Create the right-click context menu.
 * @param {import('./indicator.js').ClassicAppSwitcher} switcher
 */
export function createContextMenu(switcher) {
    const menu = new PopupMenu.PopupMenu(switcher, 0.5, St.Side.TOP);
    switcher._contextMenu = menu;

    menu.actor.add_style_class_name(
        'panel-menu classic-app-switcher-context-menu'
    );
    menu.actor.hide();
    Main.uiGroup.add_child(menu.actor);

    // Keep the context menu out of Main.panel.menuManager: that manager opens
    // the menu it finds for a panel button on hover. With both menus registered
    // under the same source actor, sweeping over the button opened the context
    // menu without its content (only the persistent workspace submenu).
    switcher._contextMenuManager = new PopupMenu.PopupMenuManager(switcher);
    switcher._contextMenuManager.addMenu(menu);

    menu.connectObject(
        'open-state-changed',
        (_menu, open) => {
            if (open) {
                switcher.add_style_pseudo_class('active');
                const workArea = Main.layoutManager.getWorkAreaForMonitor(
                    Main.layoutManager.primaryIndex
                );
                const scaleFactor = St.ThemeContext.get_for_stage(
                    global.stage
                ).scale_factor;
                const verticalMargins =
                    menu.actor.margin_top + menu.actor.margin_bottom;
                menu.actor.style = `max-height: ${Math.round(
                    (workArea.height - verticalMargins) / scaleFactor
                )}px;`;
            } else {
                switcher.remove_style_pseudo_class('active');
            }
        },
        switcher
    );

    switcher._contextActionsSection = new PopupMenu.PopupMenuSection();
    menu.addMenuItem(switcher._contextActionsSection, 0);

    switcher._contextSeparator = new PopupMenu.PopupSeparatorMenuItem();
    menu.addMenuItem(switcher._contextSeparator, 2);

    switcher._contextWorkspaceSection = new PopupMenu.PopupMenuSection();
    menu.addMenuItem(switcher._contextWorkspaceSection, 3);

    switcher._contextWorkspaceSubmenu = new PopupMenu.PopupSubMenuMenuItem(
        _('Move to Workspace')
    );
    switcher._contextWorkspaceSection.addMenuItem(
        switcher._contextWorkspaceSubmenu
    );
}

/**
 * Build the context menu for an app.
 * @param {import('./indicator.js').ClassicAppSwitcher} switcher
 * @param {Shell.App} app
 */
export function buildContextMenuContent(switcher, app) {
    switcher._contextActionsSection.removeAll();

    const appInfo = app.get_app_info();
    const actions = appInfo ? appInfo.list_actions() : [];

    for (const action of actions) {
        const item = new PopupMenu.PopupMenuItem(
            appInfo.get_action_name(action) ?? action
        );
        item.connect('activate', () => {
            app.launch_action(action, global.get_current_time(), -1);
            switcher.closeMenus();
        });
        switcher._contextActionsSection.addMenuItem(item);
    }

    if (actions.length > 0) {
        switcher._contextActionsSection.addMenuItem(
            new PopupMenu.PopupSeparatorMenuItem()
        );
    }

    const settingsItem = new PopupMenu.PopupMenuItem(_('App Settings'));
    settingsItem.connect('activate', () => {
        const appId = app.get_id();
        if (appId) {
            GLib.spawn_command_line_async(
                `gnome-control-center applications ${GLib.shell_quote(appId)}`
            );
        }
        switcher.closeMenus();
    });
    switcher._contextActionsSection.addMenuItem(settingsItem);

    populateWorkspaceSubmenu(switcher._contextWorkspaceSubmenu, index =>
        WindowManager.moveWindowToWorkspace(switcher, index)
    );
    switcher._contextSeparator.visible =
        switcher._contextWorkspaceSubmenu.visible;

    buildWindowList(switcher, app);
}

/**
 * @param {import('./indicator.js').ClassicAppSwitcher} switcher
 * @param {Shell.App} app
 */
function buildWindowList(switcher, app) {
    switcher._windowListSection?.destroy();
    switcher._windowListSection = null;

    const workspace = global.workspace_manager.get_active_workspace();
    const windows = app
        .get_windows()
        .filter(
            win =>
                win.get_workspace() === workspace &&
                WindowManager.isAppWindow(win)
        )
        .sort((a, b) => b.get_user_time() - a.get_user_time());

    const content = new PopupMenu.PopupMenuSection();
    content.addMenuItem(
        new PopupMenu.PopupSeparatorMenuItem(_('Open Windows'))
    );

    if (windows.length === 0) {
        const item = new PopupMenu.PopupMenuItem(_('No Windows'));
        item.sensitive = false;
        content.addMenuItem(item);
    }

    for (const win of windows) {
        const icon = Gio.icon_new_for_string(
            `${RESOURCE_BASE}/${
                win.minimized
                    ? 'diamond-outline-thick-symbolic.svg'
                    : 'diamond-filled-symbolic.svg'
            }`
        );
        const item = new PopupMenu.PopupImageMenuItem(
            win.get_title() || _('Untitled'),
            icon
        );

        item.label.clutter_text.ellipsize = Pango.EllipsizeMode.END;
        if (win === global.display.focus_window)
            item.setOrnament(PopupMenu.Ornament.CHECK);
        else if (win.minimized)
            item.label.set_opacity(128);

        item.connect('activate', () => {
            if (win.minimized)
                win.unminimize();
            Main.activateWindow(win, global.get_current_time());
            switcher.closeMenus();
        });
        content.addMenuItem(item);
    }

    switcher._windowListSection = addScrolledSection(
        switcher._contextMenu,
        1,
        content,
        'window-list-scrollview'
    );
}

/**
 * @param {import('./indicator.js').ClassicAppSwitcher} switcher
 */
export function destroyContextMenu(switcher) {
    const menu = switcher._contextMenu;
    if (!menu)
        return;

    switcher._contextMenuManager?.removeMenu(menu);
    switcher._contextMenuManager = null;
    menu.destroy();
    switcher._contextMenu = null;
}
