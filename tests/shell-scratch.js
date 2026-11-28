// Runs only in the private compositor created by run-shell-scroll.sh.
import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import { Scratch, Tiling } from '../imports.js';

function assert(condition, message) {
    if (!condition)
        throw new Error(message);
}

function wait(ms = 400) {
    return new Promise(resolve => GLib.timeout_add(GLib.PRIORITY_DEFAULT, ms, () => {
        resolve();
        return GLib.SOURCE_REMOVE;
    }));
}

export async function run() {
    const dir = GLib.getenv('PAPERWM_TEST_DIR');
    assert(dir && GLib.getenv('XDG_RUNTIME_DIR') === `${dir}/runtime`, 'Requires an isolated Shell');
    const launcher = new Gio.SubprocessLauncher({ flags: Gio.SubprocessFlags.NONE });
    launcher.setenv('GDK_BACKEND', 'wayland', true);
    launcher.setenv('WAYLAND_DISPLAY', 'paperwm-test', true);
    launcher.setenv('GTK_A11Y', 'none', true);
    const uri = GLib.uri_resolve_relative(import.meta.url, './scroll-client.js', GLib.UriFlags.NONE);
    const client = launcher.spawnv(['gjs', '-m', GLib.filename_from_uri(uri)[0]]);
    try {
        await wait(1000);
        Main.overview.hide();
        await wait(1000);
        const window = global.get_window_actors().map(actor => actor.meta_window)
            .find(w => w.title === 'PaperWM scroll test client');
        assert(window && Tiling.isTiled(window), 'Wayland client starts tiled');
        const workspace = window.get_workspace();
        const extension = Main.extensionManager.lookup('paperwm@paperwm.github.com').stateObj;
        const reload = async () => {
            extension.disable();
            extension.enable();
            await wait(1000);
        };

        window.make_fullscreen();
        await wait();
        assert(window.fullscreen && window.is_above(), 'Fullscreen tile is temporarily above');
        await reload();
        assert(Tiling.isTiled(window), 'Fullscreen tile stays tiled after reload');
        assert(!Scratch.isScratchWindow(window) && !window.is_on_all_workspaces(),
            'Fullscreen tile stays on its workspace after reload');
        window.unmake_fullscreen();
        await wait();

        window.minimize();
        await wait();
        assert(window._tiled_on_minimize, 'Minimized tile retains restoration intent');
        await reload();
        window.unminimize();
        await wait();
        assert(Tiling.isTiled(window) && !Scratch.isScratchWindow(window), 'Minimized tile restores after reload');
        assert(window.get_workspace() === workspace && !window.is_on_all_workspaces(), 'Restored tile remains on original workspace');

        window.minimize();
        await wait();
        window.unminimize();
        await reload();
        assert(Tiling.isTiled(window) && !window.is_on_all_workspaces(), 'Pending restoration survives reload');

        Scratch.makeScratch(window);
        window.minimize();
        await wait();
        await reload();
        window.unminimize();
        await wait();
        assert(Scratch.isScratchWindow(window) && window.is_on_all_workspaces(), 'Explicit scratch choice survives reload');
        const result = 'PASS: fullscreen workspace isolation, minimized and pending tile restoration, and deliberate scratch across reloads';
        print(result);
        GLib.file_set_contents(`${dir}/result`, result);
    } finally {
        client.force_exit();
    }
}
