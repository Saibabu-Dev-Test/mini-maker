/* Mini Maker Studio entry: core + feature modules (each registers itself on ST) */
import ST from './app.js';
import './model.js';
import './look.js';
import './anim.js';
import './vfx.js';
import './physics.js';
import './setbuild.js';
import './render.js';
import './layout.js';
import './edrow.js';
ST.start().catch(e => { console.error(e); ST.toast('Studio failed to start: ' + e.message, 6000); });
