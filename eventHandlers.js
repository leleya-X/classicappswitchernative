'use strict';

import Clutter from 'gi://Clutter';
import Shell from 'gi://Shell';

import * as ContextMenu from './contextMenu.js';
import * as WindowManager from './windowManager.js';

/**
 * Handle pointer buttons. Primary clicks are left to PanelMenu.Button's
 * click gesture, which toggles the menu natively.
 *
 * @param {import('./indicator.js').ClassicAppSwitcher} switcher
 * @param {Clutter.Event} event
 * @returns {boolean}
 */
export function handleButtonPress(switcher, event) {
    switch (event.get_button()) {
        case Clutter.BUTTON_PRIMARY:
            toggleSwitcherMenu(switcher);
            return Clutter.EVENT_STOP;
        case Clutter.BUTTON_SECONDARY:
            toggleContextMenu(switcher);
            return Clutter.EVENT_STOP;
        case Clutter.BUTTON_MIDDLE:
            WindowManager.openNewWindow(switcher);
            return Clutter.EVENT_STOP;
        default:
            return Clutter.EVENT_PROPAGATE;
    }
}

/**
 * Keyboard access to both menus without a pointer.
 *
 * @param {import('./indicator.js').ClassicAppSwitcher} switcher
 * @param {Clutter.Event} event
 * @returns {boolean}
 */
export function handleIndicatorKeyPress(switcher, event) {
    const symbol = event.get_key_symbol();
    const state = event.get_state();

    if (
        symbol === Clutter.KEY_Menu ||
        (symbol === Clutter.KEY_F10 &&
            (state & Clutter.ModifierType.SHIFT_MASK) !== 0)
    ) {
        toggleContextMenu(switcher);
        return Clutter.EVENT_STOP;
    }

    if (symbol === Clutter.KEY_Return || symbol === Clutter.KEY_space) {
        toggleSwitcherMenu(switcher);
        return Clutter.EVENT_STOP;
    }

    return Clutter.EVENT_PROPAGATE;
}

/**
 * Scroll through the applications on the current workspace.
 *
 * @param {import('./indicator.js').ClassicAppSwitcher} switcher
 * @param {Clutter.Event} event
 * @returns {boolean}
 */
export function handleScrollEvent(switcher, event) {
    const direction = event.get_scroll_direction();
    const workspace = global.workspace_manager.get_active_workspace();
    const apps = WindowManager.getWorkspaceApps(workspace).filter(app =>
        app
            .get_windows()
            .some(
                win =>
                    win.get_workspace() === workspace &&
                    !win.minimized &&
                    WindowManager.isAppWindow(win)
            )
    );

    if (apps.length <= 1)
        return Clutter.EVENT_PROPAGATE;

    const focusedApp = Shell.WindowTracker.get_default().focus_app;
    let index = apps.indexOf(focusedApp);

    if (index === -1) {
        WindowManager.activateApplication(switcher, apps[0], workspace);
        return Clutter.EVENT_STOP;
    }

    if (
        direction === Clutter.ScrollDirection.UP ||
        direction === Clutter.ScrollDirection.LEFT
    ) {
        index = (index - 1 + apps.length) % apps.length;
    } else if (
        direction === Clutter.ScrollDirection.DOWN ||
        direction === Clutter.ScrollDirection.RIGHT
    ) {
        index = (index + 1) % apps.length;
    } else {
        return Clutter.EVENT_PROPAGATE;
    }

    WindowManager.activateApplication(switcher, apps[index], workspace);
    return Clutter.EVENT_STOP;
}

/**
 * @param {import('./indicator.js').ClassicAppSwitcher} switcher
 */
export function toggleSwitcherMenu(switcher) {
    switcher._contextMenu?.close();
    switcher.menu.toggle();
}

/**
 * @param {import('./indicator.js').ClassicAppSwitcher} switcher
 */
function toggleContextMenu(switcher) {
    const menu = switcher._contextMenu;

    if (menu.isOpen) {
        menu.close();
        return;
    }

    const app = Shell.WindowTracker.get_default().focus_app;
    if (!app)
        return;

    switcher.menu.close();
    ContextMenu.buildContextMenuContent(switcher, app);
    menu.open();
}
