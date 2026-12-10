'use strict';

import Meta from 'gi://Meta';
import Shell from 'gi://Shell';

import * as Main from 'resource:///org/gnome/shell/ui/main.js';

/**
 * A normal, taskbar-relevant window (not a dialog, not a skip-taskbar window).
 * @param {Meta.Window} win
 * @returns {boolean}
 */
export function isAppWindow(win) {
    return (
        win.get_window_type() === Meta.WindowType.NORMAL &&
        !win.is_skip_taskbar() &&
        win.get_transient_for() === null
    );
}

/**
 * Windows on a workspace that the switcher cares about.
 * @param {Meta.Workspace} workspace
 * @returns {Meta.Window[]}
 */
export function getWorkspaceWindows(workspace) {
    return global.display
        .get_tab_list(Meta.TabList.NORMAL, workspace)
        .filter(isAppWindow);
}

/**
 * Applications with at least one window on a workspace.
 * @param {Meta.Workspace} workspace
 * @returns {Shell.App[]}
 */
export function getWorkspaceApps(workspace) {
    const tracker = Shell.WindowTracker.get_default();
    const apps = new Set();

    for (const win of getWorkspaceWindows(workspace)) {
        const app = tracker.get_window_app(win);
        if (app)
            apps.add(app);
    }

    return [...apps];
}

/**
 * Activate the most recently used window of an application.
 * @param {import('./indicator.js').ClassicAppSwitcher} switcher
 * @param {Shell.App} app
 * @param {Meta.Workspace} workspace
 */
export function activateApplication(switcher, app, workspace) {
    switcher.closeMenus();

    const windows = app
        .get_windows()
        .filter(win => win.get_workspace() === workspace && isAppWindow(win))
        .sort((a, b) => b.get_user_time() - a.get_user_time());

    if (windows.length === 0) {
        app.activate();
        return;
    }

    const target = windows[0];
    if (target.minimized)
        target.unminimize();

    Main.activateWindow(target, global.get_current_time());
    switcher._scheduleUpdate();
}

/**
 * Minimize every window of the focused app on the current workspace.
 * @param {import('./indicator.js').ClassicAppSwitcher} switcher
 */
export function hideCurrentApp(switcher) {
    const app = Shell.WindowTracker.get_default().focus_app;
    if (!app)
        return;

    const workspace = global.workspace_manager.get_active_workspace();
    for (const win of app.get_windows()) {
        if (win.get_workspace() === workspace && isAppWindow(win))
            win.minimize();
    }

    switcher.closeMenus();
    switcher._scheduleUpdate();
}

/**
 * Minimize every other app's windows on the current workspace.
 * @param {import('./indicator.js').ClassicAppSwitcher} switcher
 */
export function hideOthers(switcher) {
    const tracker = Shell.WindowTracker.get_default();
    const app = tracker.focus_app;
    if (!app)
        return;

    const workspace = global.workspace_manager.get_active_workspace();
    for (const win of getWorkspaceWindows(workspace)) {
        const winApp = tracker.get_window_app(win);
        if (winApp && winApp !== app)
            win.minimize();
    }

    switcher.closeMenus();
    switcher._scheduleUpdate();
}

/**
 * Restore every minimized window on the current workspace.
 * @param {import('./indicator.js').ClassicAppSwitcher} switcher
 */
export function showAll(switcher) {
    const workspace = global.workspace_manager.get_active_workspace();
    const windows = getWorkspaceWindows(workspace).filter(win => win.minimized);
    if (windows.length === 0)
        return;

    windows.sort((a, b) => b.get_user_time() - a.get_user_time());
    for (const win of windows)
        win.unminimize();

    Main.activateWindow(windows[0], global.get_current_time());
    switcher.closeMenus();
    switcher._scheduleUpdate();
}

/**
 * @param {import('./indicator.js').ClassicAppSwitcher} switcher
 */
export function quitCurrentApp(switcher) {
    Shell.WindowTracker.get_default().focus_app?.request_quit();
    switcher.closeMenus();
}

/**
 * Open a new window of the focused app.
 * @param {import('./indicator.js').ClassicAppSwitcher} switcher
 */
export function openNewWindow(switcher) {
    const app = Shell.WindowTracker.get_default().focus_app;
    if (app?.can_open_new_window()) {
        app.open_new_window(-1);
        switcher.closeMenus();
    }
}

/**
 * Move all windows of the focused app to a workspace and switch to it.
 * @param {import('./indicator.js').ClassicAppSwitcher} switcher
 * @param {number} index
 */
export function moveAppToWorkspace(switcher, index) {
    const app = Shell.WindowTracker.get_default().focus_app;
    const workspace = global.workspace_manager.get_workspace_by_index(index);
    if (!app || !workspace)
        return;

    for (const win of app.get_windows()) {
        if (isAppWindow(win))
            win.change_workspace(workspace);
    }

    switcher.closeMenus();
    workspace.activate(global.get_current_time());
}

/**
 * Move the focused window to a workspace and switch to it.
 * @param {import('./indicator.js').ClassicAppSwitcher} switcher
 * @param {number} index
 */
export function moveWindowToWorkspace(switcher, index) {
    const win = global.display.focus_window;
    const workspace = global.workspace_manager.get_workspace_by_index(index);
    if (!win || !workspace)
        return;

    win.change_workspace(workspace);
    workspace.activate(global.get_current_time());
    switcher.closeMenus();
}
