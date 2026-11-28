// Run with PAPERWM_TEST_MODULE=shell-panel.js ./tests/run-shell-scroll.sh.
import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import { Scratch, Tiling, Topbar } from '../imports.js';

function assert(condition, message) {
    if (!condition)
        throw new Error(message);
}

function wait(ms = 500) {
    return new Promise(resolve => GLib.timeout_add(GLib.PRIORITY_DEFAULT, ms, () => {
        resolve();
        return GLib.SOURCE_REMOVE;
    }));
}

export async function run() {
    const dir = GLib.getenv('PAPERWM_TEST_DIR');
    assert(dir && GLib.getenv('XDG_RUNTIME_DIR') === `${dir}/runtime`, 'Requires an isolated Shell');
    const layout = Main.layoutManager;
    const primary = layout.primaryMonitor;
    const secondary = layout.monitors.find(monitor => monitor !== primary);
    assert(secondary, 'Requires two monitors');

    Main.overview.hide();
    await wait();
    // Move the real GNOME panel the way the Just Perfection patch does.
    const panel = layout.panelBox;
    panel.set_position(secondary.x, secondary.y + secondary.height - panel.height);
    await wait();
    assert(layout.findMonitorForActor(panel) === secondary, 'Panel is physically on the secondary monitor');

    const launcher = new Gio.SubprocessLauncher({ flags: Gio.SubprocessFlags.NONE });
    launcher.setenv('WAYLAND_DISPLAY', 'paperwm-test', true);
    launcher.setenv('GTK_A11Y', 'none', true);
    const path = Gio.File.new_for_uri(import.meta.url).get_parent().get_path();
    const client = launcher.spawnv(['gjs', '-m', `${path}/scroll-client.js`]);
    try {
        await wait(1000);
        const window = global.get_window_actors().map(actor => actor.meta_window)
            .find(w => w.title === 'PaperWM scroll test client');
        assert(window && Tiling.isTiled(window), 'Client starts tiled');
        window.move_to_monitor(primary.index);
        await wait();
        window.make_fullscreen();
        await wait();
        assert(primary.inFullscreen && !secondary.inFullscreen, 'Only the primary monitor is fullscreen');
        assert(panel.visible, 'Entering fullscreen in place leaves the other monitor’s panel visible');
        // Exercise the visibility refresh that also runs when a fullscreen client receives focus.
        Topbar.fixTopBar();
        const tiledVisible = panel.visible;

        Scratch.makeScratch(window);
        window.activate(global.get_current_time());
        await wait();
        assert(window.fullscreen && global.display.focus_window === window && Scratch.isScratchWindow(window),
            'The fullscreen scratch window on the primary monitor has focus');
        Topbar.fixTopBar();
        const scratchVisible = panel.visible;
        assert(tiledVisible && scratchVisible,
            `Panel stays visible for fullscreen on the primary monitor (tiled=${tiledVisible}, scratch=${scratchVisible})`);

        window.unmake_fullscreen();
        await wait();
        window.move_to_monitor(secondary.index);
        await wait();
        window.make_fullscreen();
        await wait();
        assert(secondary.inFullscreen && !primary.inFullscreen, 'Only the panel monitor is fullscreen');
        assert(!panel.visible, 'Shell hides the panel when its monitor enters fullscreen');
        Topbar.fixTopBar();
        assert(!panel.visible, 'Fullscreen on the panel monitor hides the panel');

        window.unmake_fullscreen();
        await wait();
        assert(panel.visible, 'Panel reappears when fullscreen ends');
        const result = 'PASS: moved panel visibility follows fullscreen on its own monitor';
        print(result);
        GLib.file_set_contents(`${dir}/result`, result);
    } finally {
        client.force_exit();
    }
}
