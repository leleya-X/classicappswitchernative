'use strict';

import St from 'gi://St';

import {gettext as _} from 'resource:///org/gnome/shell/extensions/extension.js';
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
        y_expand: true,
    });
    scrollView.add_child(content.actor);

    const section = new PopupMenu.PopupMenuSection();
    section.box.add_child(scrollView);
    menu.addMenuItem(section, position);

    return section;
}

/**
 * Fill a section with one item per workspace.
 *
 * Using a flat section instead of an inline submenu avoids the shell's
 * submenu height animation fighting with the menu's max-height and the
 * scrollable application list.
 *
 * @param {PopupMenu.PopupMenuSection} section
 * @param {(index: number) => void} onSelect
 */
export function populateWorkspaceSection(section, onSelect) {
    const workspaceManager = global.workspace_manager;
    const currentWorkspace = workspaceManager.get_active_workspace();

    section.removeAll();
    section.visible = workspaceManager.n_workspaces > 1;
    if (!section.visible)
        return;

    section.addMenuItem(
        new PopupMenu.PopupSeparatorMenuItem(_('Move to Workspace'))
    );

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
        section.addMenuItem(item);
    }
}
