'use strict';

import St from 'gi://St';

import {gettext as _} from 'resource:///org/gnome/shell/extensions/extension.js';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import * as PopupMenu from 'resource:///org/gnome/shell/ui/popupMenu.js';

/**
 * Wrap a menu section in a scroll view and insert it into a menu.
 *
 * @param {PopupMenu.PopupMenu} menu
 * @param {number} position
 * @param {PopupMenu.PopupMenuSection} content
 * @param {string} styleClass
 * @returns {PopupMenu.PopupMenuSection} the scrollable outer section
 */
export function addScrolledSection(menu, position, content, styleClass) {
    const scrollView = new St.ScrollView({
        style_class: styleClass,
        hscrollbar_policy: St.PolicyType.NEVER,
        vscrollbar_policy: St.PolicyType.EXTERNAL,
        x_expand: true,
    });
    scrollView.add_child(content.actor);

    // Size the list to its content once, capped relative to the work area.
    // With y_expand the list always filled the menu's max-height, so
    // expanding the workspace submenu had to shrink it frame by frame.
    const workArea = Main.layoutManager.getWorkAreaForMonitor(
        Main.layoutManager.primaryIndex
    );
    const scaleFactor = St.ThemeContext.get_for_stage(
        global.stage
    ).scale_factor;
    const maxHeight = Math.round((workArea.height * 0.45) / scaleFactor);
    const [, naturalHeight] = content.actor.get_preferred_height(-1);
    scrollView.height = Math.min(naturalHeight || maxHeight, maxHeight);

    const section = new PopupMenu.PopupMenuSection();
    section.box.add_child(scrollView);
    menu.addMenuItem(section, position);

    return section;
}

/**
 * Fill a "Move to Workspace" submenu with one item per workspace.
 *
 * @param {PopupMenu.PopupSubMenuMenuItem} submenu
 * @param {(index: number) => void} onSelect
 */
export function populateWorkspaceSubmenu(submenu, onSelect) {
    const workspaceManager = global.workspace_manager;
    const currentWorkspace = workspaceManager.get_active_workspace();

    // Never rebuild the items while the submenu is open: removing them under
    // the pointer makes the submenu resize/reposition on every update.
    if (submenu.menu.isOpen)
        return;

    submenu.menu.removeAll();
    submenu.visible = workspaceManager.n_workspaces > 1;
    if (!submenu.visible)
        return;

    for (let i = 0; i < workspaceManager.n_workspaces; i++) {
        const workspace = workspaceManager.get_workspace_by_index(i);
        const item = new PopupMenu.PopupMenuItem(
            _('Workspace %d').format(i + 1)
        );

        item.setOrnament(
            workspace === currentWorkspace
                ? PopupMenu.Ornament.DOT
                : PopupMenu.Ornament.NO_DOT
        );
        item.connect('activate', () => onSelect(i));
        submenu.menu.addMenuItem(item);
    }
}
