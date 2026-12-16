/* The model of a work page: /biomedical-mould.html, -guide, -bench, -imtop. One file for
   the four of them because it is the same on each, like mesh-field.js and model-tone.js;
   the two older work pages (artifact, platform) still carry their own copy inline.
   Thirteen blocks, each working on what it finds in the page and silent when it finds nothing:
     1. the stage: click a render to orient, zoom, projection, turntable, the hand (every
        drag: turn on the left or the middle button, carry on the right);
     2. the parts: a chip per group of the model, .mv-part[data-group];
     3. the callouts: numbered pins on the model, .hs, and their legend; or ONE LIST, when
        the chips carry the numbers of the pins (.mv-part[data-spot]) and there is no legend;
     4. the clip: a model that carries an animation, model-viewer[data-clip], and the play
        buttons of the cards that name its stages;
     6. the names: the part under the pointer named beside it;
     7. explode: a switch that takes apart a model that carries an Explode animation;
     5. the reading: the rail of the stages and the stage being read;
     8. facing the view: the nodes named bb-- always face the camera;
     9. the selection: a click, a tap or a chip selects an element, which glows and is
        what a turn goes round (2026-12-10);
    10. the live coordinates: what a clip tracks, with its coordinates in the frame of the
        system tracking it, in small callouts tied to its markers, script.clip-tracks;
    11. try it: the visitor works a mechanism of the model (wheels, screws) with steps,
        a field or a drag, script.try-controls;
    12. what cannot be seen is not drawn: meshes at zero scale or fully transparent are left
        out of each render (2026-12-11);
    13. the thumbwheel: every .try-row of a try, whoever built it, becomes a knurled wheel worked
        by a drag sideways, the mouse wheel, the trackpad or the arrow keys (2026-12-11).
    14. fig-play: a drawing of the page moves in place when its round play button is pressed;
        nothing here touches the scene (REVIEW_5 M, 2026-12-12).
    15. soft beams: a beam exported as nested shells is drawn as its outer shell with the light
        of all of them computed in the shader, continuous, no rings (2026-12-14); it fades out on
        its end or its target, and comes up and goes down in 150 ms at its switches (2026-12-15).
    16. warm up: every shader of the scene is compiled in the idle time after the model is
        drawn, not the first time a part shows in a clip or a try (2026-12-14).
    17. change of clip: when the clip changes or the pose jumps from rest, the nodes go from the
        pose shown to the new one in 250 ms; direct commands stay immediate (2026-12-14).
   Markup of a window:
     <div class="win"> .win-bar  .win-tools (filled here)
       <div class="win-stage stage"><div class="mv-split"><model-viewer>..hotspots..</model-viewer>
         <ul class="shots">..</ul></div> .mv-parts  ul.legend </div>
       .win-status </div>
   (ul.legend only in the pages not yet moved to the one list of PAGE_CONTRACT.md 4.4) */

/* the name on a chip, without the number of its pin (the <b> of the one list, block 3) */
function chipName(c) {
  var t = '';
  Array.prototype.forEach.call(c.childNodes, function (n) {
    if (n.nodeType === 3) t += n.nodeValue;
    else if (n.nodeName !== 'B') t += n.textContent;
  });
  return t.replace(/\s+/g, ' ').trim();
}

/* ---- 1. THE STAGE. Each render beside the model is a button that sends the model to the
   angle it was rendered at, in the near parallel projection of a drawing (model-viewer has
   no orthographic camera, so a 1deg field of view stands in for one). After 8 s, or on a
   second click, the model goes back to the view it loads with. Without JavaScript the
   renders simply stay in place and are not clickable. */
(function () {
  var ANGLES = ['0deg 90deg', '90deg 90deg', '45deg 54.7356deg'];
  var LABELS = ['front view', 'side view', 'isometric view'];
  var FOV_DEF = '30deg', FOV_FLAT = '1deg', RESUME = 8000;
  /* Zoom, the same numbers as the projects page. The zoom and the pan of the element
     are off (disable-zoom and disable-pan), so on its own a drag can only turn the
     piece: the pan is hand() below, and the distance is changed by the two buttons
     under the model, one step per click or continuously while one of them is held
     down, and by Control+wheel through the same zoom(): they rewrite the third
     component of camera-orbit, the radius in percent, and leave the two angles as
     they are. The limits are relative to the radius written in the HTML. */
  var ZOOM_STEP = 1.18;   /* one click moves the camera about 18 percent nearer or farther */
  /* Near limit, calibrated by rendering and not by taste. model-viewer clamps the orbit
     radius at a minimum of its own, measured at 0.422 of the radius written in the HTML
     for eighteen of the twenty models (0.345 on the bearing, 0.518 on the artifact), and
     that clamp is not protection: at it the lathe chuck shows its scroll plate through
     the housing, and the gripper, the lamp, the tape holder, the bearing and the Rzeppa
     are cut open too. Contact sheets at 0.55, 0.50, 0.42, 0.35, 0.30 and 0.26 from three
     angles put the break between 0.50 and 0.42, so 0.50 is the floor: the chuck is whole
     there from front, side and isometric, and so is the gripper, the worst of the others.
     A model that can safely be approached more closely can still say so with a
     data-zoom-near attribute of its own. The far limit has no such constraint. */
  var ZOOM_NEAR = 1.0;    /* the camera never comes nearer than the framing of the HTML */
  var ZOOM_FAR = 9.0;     /* farthest: nine times it, was three, then five */
  /* Past the floor the camera stops moving and the lens takes over. A dolly cannot go
     closer than the surface it is looking at, which is what opened the models up; a
     narrower field of view at the same distance magnifies without ever moving the near
     plane, so from the floor on a zoom step divides the field of view instead of the
     radius. The radius stays written in percent, which model-viewer resolves against the
     ideal distance of the field of view in force, that is against 1/sin(fov/2): the
     percent is therefore scaled by sin(fov/2) so the distance in metres does not move at
     all while the lens closes. */
  var OPTIC_MAX = 20;     /* the lens alone, 30deg down to 1.5deg, twenty times nearer */
  var FOV_FLOOR = 0.2;    /* degrees, never below this, whatever the base */
  /* THE CLOSEST LOOK (2026-12-09). The camera never moves in (below), but the lens alone
     magnified up to twenty times, and the close-up of a clip was multiplied into the zoom
     of the visitor down to the floor of the field of view, 150 times: on the cutting guide,
     whose scene is a whole bench a metre wide, a trackpad pinch (it arrives as Control and
     the wheel) or a few presses of + filled the frame with the wooden base, which reads as
     a camera glued to the model (Federico, 2026-12-09). Measured on that page: at 20 times
     the radius stays 1.863 m and the field at the target is 49 mm. So the magnification
     over the framing written in the HTML, the zoom of the visitor and the close-up of a clip
     together, stays under MAG_MAX, the view the page opens on cut to an eighth, which on
     the largest scene still holds the guide whole with its marker. A close-up a clip asks
     for may go past it; the zoom of the visitor never adds to one. A viewer may set its own
     limit with data-zoom-max. */
  var MAG_MAX = 8;
  /* THE CAMERA NEVER MOVES IN. Not by taste: model-viewer fixes its near plane once, at
     load, and never moves it again. It does not follow the radius and it does not follow
     the field of view (measured: on the artifact viewer near stays 0.33818 m at 105% and
     at 54%, at 30deg and at 3deg). It is also not the same number on two viewers of the
     same model, 0.33818 on one and 0.67636 on the other, so no fraction of the radius
     written in the HTML can be safe everywhere: 0.5 was just about right on a project card
     and cut the board of the artifact open with a black wedge two clicks into the zoom.
     Every dolly floor is therefore a guess about a number the element does not publish.
     So the dolly only ever moves the camera AWAY, which cannot clip anything, and all the
     zooming in is done by the lens: the near plane stays exactly where the framing written
     in the HTML put it, which is the framing the page has always been read at, and no
     geometry can be cut at any level of zoom, on any model, ever. */
  /* Press and hold. A short press stays one single step; keeping the button down past
     HOLD_DELAY starts a continuous glide, until the button is released or a limit is
     reached. The glide is driven by the clock, not by a timer of fixed steps: a
     setInterval of 1.04 every 90 ms was a ladder of eleven visible jumps a second, so
     the same rate is now applied per second and sampled every animation frame. */
  var HOLD_DELAY = 350;   /* how long the button stays down before it starts gliding */
  var HOLD_TICK = 90;     /* the reference tick the rate below was measured on */
  var HOLD_STEP = 1.04;   /* and the factor it used to apply, kept as documentation */
  /* about 1.55, that is plus 54 percent of radius per second, exactly the old rhythm */
  var HOLD_RATE = Math.pow(HOLD_STEP, 1000 / HOLD_TICK);
  /* the camera damper: the value every viewer of this page carries in its markup, and
     the one it is pinned to while a zoom button is held down or a drag is on, where the
     frame loop or the hand already does the smoothing. It is 25 and no longer the 50 of
     the element, and it has to be written here as well as in the markup: this is what
     damper(false) puts back on release, and the element keeps whatever it was handed
     for the rest of the visit. 50 ms of decay was three frames between the cursor and
     the piece, 25 is still one or two, which is why a drag pins it to the minimum. */
  var DECAY_DEF = '25', DECAY_GLIDE = '1';
  /* THE GRIP OF A DRAG. The element turns the orbit by 2 * PI * s / height rad per pixel
     of drag, s being orbit-sensitivity. At a radius of R percent the bounding sphere of
     the piece is projected with a radius of height / (2 * R / 100) px, so for its surface
     to keep pace with the hand one pixel must turn it by 2 * (R / 100) / height rad:
     s = (R / 100) / PI, and once the lens has closed in by zoomAt the projected sphere is
     zoomAt times bigger. Dividing s by that as well kept the surface under the hand at
     any zoom, and it made a turn slower and slower the closer the lens was: Federico
     (2026-12-09) wants a turn to be worth the same at every zoom, so s is the value at
     home and nothing else, whatever the magnification, a close-up of a clip included.
     GRIP is the one number to tune: 1 is exact surface tracking at the framing of the HTML. */
  var GRIP = 1;
  /* THE TURN OF A DRAG, as in Blender (2026-12-16, Federico: «tutti i modelli 3D sono super
     lenti a essere ruotati e inerti come fossero pesanti»). The grip above made a pixel worth
     2 PI s / height rad, which on a tall scene was 0.19 deg: twice the drag Blender asks for.
     A drag now turns the piece by TURN_DEG degrees per CSS pixel, in azimuth and in elevation
     alike, whatever the zoom, the size of the window, the mouse or the finger: 300 px are 120
     deg. orbit-sensitivity is still written from GRIP, for the keyboard of the element. */
  var TURN_DEG = 0.4;
  /* the commands of a model are the toolbar of its window, drawn like every toolbar icon
     of the site (My projects too): a 24-unit grid, stroked and never filled, stroke and
     caps from .ct svg in /assets/css/slant.css */
  var ICON_SPIN =
    '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">' +
    '<path d="M20.8 12a8.8 8.8 0 1 1-3.2-6.8"/><path d="M21.2 2.6v5.2H16"/></svg>';
  var ICON_PROJ =
    '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">' +
    '<path d="M12 2.2 21.2 7v10L12 21.8 2.8 17V7z"/><path d="M12 12.4 21.2 7M12 12.4 2.8 7M12 12.4v9.4"/></svg>';
  var ICON_RESET =
    '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">' +
    '<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/></svg>';

  /* the two zoom glyphs, on the same 12 unit grid as the icons above: a font's plus and
     minus sit on a baseline and never on the centre of a disc, an SVG path does */
  var ICON_PLUS =
    '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">' +
    '<path d="M12 5v14M5 12h14"/></svg>';
  var ICON_MINUS =
    '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">' +
    '<path d="M5 12h14"/></svg>';

  /* ---- THE HAND ON THE PIECE, the same on every viewer of the page ------------------
     A drag must behave as in a CAD viewport: the point under the cursor stays under the
     cursor for as long as the button is down, whether the piece is being turned or
     carried, at any zoom, on the mouse, the pen or the fingers.
     EVERY DRAG IS WRITTEN HERE (2026-12-10, Federico: «the rotation with the middle button,
     always; if I rotate, it must turn about the selected element»). The orbit controls of
     the element only keep the keyboard: every pointerdown on the model is taken in the
     capture phase and stopped there, so the element never starts a drag of its own, and
     the buttons do the same thing on every viewer of the site:
       left button, a pen, one finger: turn. A press that does not travel is a click, and a
         click selects the part under it (block 9, THE SELECTION); a second click on the same
         part lets it go, and two quick clicks bring it to the middle of the view (on the
         empty background they are Reset);
       middle button: turn, always, the CAD habit;
       right button, Shift or Control with the left or the middle: carry (pan);
       two fingers: zoom by the spread of the two (2026-12-15, Federico: «quando uso da
         telefono se provo a zoomare non si zooma»), and carry by their middle: the point of
         the model under the middle of the two stays under it, as in a map. Lifting one
         finger goes on as a turn under the other, from where it is; putting it back pinches
         again from there.
     A left drag keeps turning because a trackpad and a phone have no middle button: if the
     left button carried, half the visitors could not turn the piece at all. A click and a
     turn live together on it by distance: under CLICK_SLOP pixels of travel the press was a
     click. The autoscroll the middle button normally starts is refused three times over, on
     pointerdown, on the compatibility mousedown that follows it and on auxclick, and the
     context menu of the right button is refused on the viewer, because a page that starts
     scrolling, or a menu that opens, under a drag is worse than nothing. A finger waits for
     its first FINGER_SLOP pixels before it is anything: on a viewer whose touch-action lets
     the page scroll (pan-y, as on every page), a swipe that starts more up or down than
     sideways is the page's, the model does not move and the browser scrolls; one that
     starts sideways is a turn, and may then go up and down as it likes.
     THE TURN ABOUT A POINT. The element can only turn its camera about its target. To turn
     about the selected part, the whole rig, camera and target, is turned about the centre P
     of the part: the two angles move as in any turn, and the target travels on a circle
     about P,
         target' = P + Ry(dTheta) Rot(right, dPhi) (target - P)
     right being the horizontal axis of the screen. That rotation is exactly the one that
     takes the old frame of the camera into the new one, so nothing jumps when the pivot
     changes: a selection moves nothing at all, and the first pixel of a drag is the first
     pixel of a turn about the new part. With nothing selected P is the target and this is
     the plain orbit of the element. One pixel turns the piece by 2 PI s / height rad, s
     being orbit-sensitivity, the rate of the element, written from GRIP below, and the
     polar limits are the element's own options, so a turn stops where it always stopped.
     The camera is jumped to its goal on every move, the damper never in the way.
     THE TURNTABLE spins the model and not the camera: in the frame the target is written
     in, the camera stands at theta less turntableRotation, and both the turn and the pan
     read it so (the pan used to ignore it, and went askew after the turntable had run).
     THE MATHS OF THE PAN. The camera sits at target + radius * v with
         v     = (sin(phi) sin(theta), cos(phi), sin(phi) cos(theta))
     so the two axes of the screen, in the frame of the target, are
         right = (cos(theta), 0, -sin(theta))
         up    = (-sin(theta) cos(phi), sin(phi), -cos(theta) cos(phi))
     and one pixel is worth 2 * radius * tan(fov / 2) / height metres on the plane through
     the target, which is what makes the point under the cursor stay under the cursor: the
     further the camera, or the wider the lens, the more world a pixel covers. Dragging
     right must carry the model right, so the target travels the other way, and clientY
     grows downwards, so it does not need a sign of its own:
         target = start - dx * mpp * right + dy * mpp * up
     Everything is measured from where the drag started and never accumulated frame by
     frame, so no rounding can drift and letting go and starting again is exact.
     THE LIMIT, SOFT AND FAR (2026-12-10, Federico: the pan «stops after a while»). It used
     to be a wall at 0.9 of the radius of the scene, which a visitor met before the piece had
     even left the frame. Now the target is free within PAN_SOFT radii of the centre of the
     scene; past that a rubber band gives, at most PAN_GIVE radii more, slower and slower,
     and never stops the hand dead. A pan that starts already past the soft limit (a turn
     about a part far from the centre can carry the target out) takes its own start as the
     limit, so it never jumps. The camera keeps its distance from the target throughout, so
     a pan can never push it into the geometry: it slides, it does not approach. Reset, or
     two clicks on the empty background, puts the target back. */
  var PAN_SOFT = 3;       /* radii of the scene the target may travel freely from its centre */
  var PAN_GIVE = 1;       /* and how much further the rubber band lets it go, at most */
  var CLICK_SLOP = 5;     /* pixels a press may travel and still be a click */
  var TAP_SLOP = 10;      /* the same for a finger, and for the two clicks of a double */
  var TAP_TIME = 500;     /* a finger held longer than this was not a tap */
  var FINGER_SLOP = 6;    /* pixels a finger travels before it is a turn or a scroll */
  var DOUBLE_TIME = 350;  /* two clicks closer in time than this are a double */

  /* what model-viewer keeps behind symbols: its scene and its controls (block 8 reaches the
     scene the same way) */
  function internal(viewer, name) {
    var syms = Object.getOwnPropertySymbols(viewer);
    for (var i = 0; i < syms.length; i++) {
      if (syms[i].description === name) return viewer[syms[i]];
    }
    return null;
  }

  function hand(viewer) {
    var drag = null;     /* the drag in progress: a turn or a carry, one pointer or two fingers */
    var press = null;    /* the press that may still be a click */
    var lastClick = null;
    var fingers = {};    /* the touch pointers on the viewer, by id, with where they are */
    var muted = {};      /* a finger left down after a pair, inert until it lifts */
    var pending = null;  /* one finger down, not yet a turn or a scroll */

    function vec3(v) { return v ? [v.x, v.y, v.z] : null; }
    function ask(name) {
      if (typeof viewer[name] !== 'function') return null;
      try { return viewer[name](); } catch (e) { return null; }
    }
    function jump() {
      if (typeof viewer.jumpCameraToGoal === 'function') viewer.jumpCameraToGoal();
    }
    function damper(on) {
      viewer.setAttribute('interpolation-decay', on ? DECAY_GLIDE : DECAY_DEF);
    }
    function wantsPan(event) {
      return event.button === 2 ||
             ((event.button === 0 || event.button === 1) && (event.shiftKey || event.ctrlKey));
    }
    function parse(text) {
      var p = (text || '').split(/\s+/).map(parseFloat);
      return p.length === 3 && !p.some(isNaN) ? p : null;
    }
    function fmt(p) {
      return p[0].toFixed(5) + 'm ' + p[1].toFixed(5) + 'm ' + p[2].toFixed(5) + 'm';
    }
    function height() {
      var style = window.getComputedStyle(viewer);
      return viewer.clientHeight - parseFloat(style.paddingTop || 0) -
             parseFloat(style.paddingBottom || 0);
    }
    /* where the camera looks from, in the frame camera-target is written in */
    function camera() {
      var orbit = ask('getCameraOrbit');
      if (!orbit) return null;
      return { theta: orbit.theta - (viewer.turntableRotation || 0), phi: orbit.phi,
               world: orbit.theta, radius: orbit.radius };
    }
    function targetNow() {
      return parse(viewer.getAttribute('camera-target')) || vec3(ask('getCameraTarget')) || [0, 0, 0];
    }
    function start(kind, id, x, y) {
      drag = { kind: kind, id: id, x: x, y: y };
      damper(true);
      /* the turntable lets go of the model the moment a hand takes it (block of the stage) */
      viewer.dispatchEvent(new CustomEvent('hand-start'));
    }
    function end() {
      if (!drag) return;
      if (drag.id !== undefined && viewer.releasePointerCapture) {
        try { viewer.releasePointerCapture(drag.id); } catch (e) { /* gone */ }
      }
      drag = null;
      damper(false);
    }
    /* whether a vertical swipe on the model belongs to the page */
    function scrolls() {
      var input = viewer.shadowRoot && viewer.shadowRoot.querySelector('.userInput');
      var ta = input ? window.getComputedStyle(input).touchAction : (viewer.getAttribute('touch-action') || '');
      return !ta || /auto|pan-y|manipulation/.test(ta);
    }
    function capture(id) {
      /* the moves and the release come here whatever they cross; a pointer the browser does
         not know, one raised by a script, is simply not captured */
      try { viewer.setPointerCapture(id); } catch (e) { /* not a live pointer */ }
    }

    /* ---- the turn */
    function beginTurn(id, x, y) {
      var cam = camera(), h = height();
      if (!cam || !(h > 0)) return false;
      var controls = internal(viewer, 'controls');
      var opt = (controls && controls._options) || {};
      var tokens = (viewer.getAttribute('camera-orbit') || '').trim().split(/\s+/);
      start('turn', id, x, y);
      drag.theta = cam.world;
      drag.phi = cam.phi;
      drag.rate = TURN_DEG * Math.PI / 180;
      drag.lo = isFinite(opt.minimumPolarAngle) ? opt.minimumPolarAngle : 0;
      drag.hi = isFinite(opt.maximumPolarAngle) ? opt.maximumPolarAngle : Math.PI;
      drag.radius = tokens[2] || (cam.radius + 'm');
      drag.pivot = viewer.__pick ? viewer.__pick.centre() : null;
      drag.target = targetNow();
      drag.text = null;
      return true;
    }
    function moveTurn(x, y) {
      var dx = x - drag.x, dy = y - drag.y;
      drag.x = x;
      drag.y = y;
      if (!dx && !dy) return;
      var dTheta = -dx * drag.rate;
      var phi = Math.min(drag.hi, Math.max(drag.lo, drag.phi - dy * drag.rate));
      var dPhi = phi - drag.phi;
      if (drag.pivot) {
        /* a target written meanwhile by someone else (the clip, which follows its scene) is
           taken as it stands */
        var now = viewer.getAttribute('camera-target');
        if (now !== drag.text) drag.target = parse(now) || drag.target;
        var P = drag.pivot, T = drag.target;
        var th = drag.theta - (viewer.turntableRotation || 0);
        var a = [Math.cos(th), 0, -Math.sin(th)];
        var d = [T[0] - P[0], T[1] - P[1], T[2] - P[2]];
        /* Rodrigues about the horizontal right axis, then about the vertical */
        var c = Math.cos(dPhi), s = Math.sin(dPhi);
        var ad = a[0] * d[0] + a[2] * d[2];
        var cr = [a[1] * d[2] - a[2] * d[1], a[2] * d[0] - a[0] * d[2], a[0] * d[1] - a[1] * d[0]];
        var r = [d[0] * c + cr[0] * s + a[0] * ad * (1 - c),
                 d[1] * c + cr[1] * s,
                 d[2] * c + cr[2] * s + a[2] * ad * (1 - c)];
        c = Math.cos(dTheta);
        s = Math.sin(dTheta);
        d = [r[0] * c + r[2] * s, r[1], -r[0] * s + r[2] * c];
        drag.target = [P[0] + d[0], P[1] + d[1], P[2] + d[2]];
        drag.text = fmt(drag.target);
        viewer.setAttribute('camera-target', drag.text);
      }
      drag.theta += dTheta;
      drag.phi = phi;
      /* the radius is left as the zoom wrote it, in its own unit */
      var tokens = (viewer.getAttribute('camera-orbit') || '').trim().split(/\s+/);
      viewer.setAttribute('camera-orbit', drag.theta.toFixed(6) + 'rad ' + drag.phi.toFixed(6) +
                          'rad ' + (tokens[2] || drag.radius));
      jump();
    }

    /* ---- the carry: the basis of a pan, read from the camera as it stands when it starts */
    function beginPan(id, x, y) {
      var cam = camera();
      var fov = ask('getFieldOfView');
      var h = height();
      if (!cam || !(fov > 0) || !(h > 0)) return false;
      var size = ask('getDimensions');
      var st = Math.sin(cam.theta), ct = Math.cos(cam.theta);
      var sp = Math.sin(cam.phi), cp = Math.cos(cam.phi);
      var from = targetNow();
      var centre = viewer.__frame ? viewer.__frame.centre : vec3(ask('getBoundingBoxCenter'));
      var rho = size ? (viewer.__frame ? viewer.__frame.k : 1) *
                       Math.sqrt(size.x * size.x + size.y * size.y + size.z * size.z) / 2 : 0;
      start('pan', id, x, y);
      drag.from = from;
      drag.centre = centre;
      drag.give = PAN_GIVE * rho;
      /* free within PAN_SOFT radii of the scene, or as far as the edge of the view when the
         lens is far and the scene small in it: a pan can always take the piece to the border */
      drag.reach = Math.max(PAN_SOFT * rho, rho + cam.radius * Math.tan(fov * Math.PI / 360) *
        Math.max(1, viewer.clientWidth / h));
      if (centre && rho > 0) {
        var ox = from[0] - centre[0], oy = from[1] - centre[1], oz = from[2] - centre[2];
        drag.reach = Math.max(drag.reach, Math.sqrt(ox * ox + oy * oy + oz * oz));
      }
      drag.right = [ct, 0, -st];
      drag.up = [-st * cp, sp, -ct * cp];
      /* the point under the pointer, not the plane of the target, is the one that stays
         under it: one pixel is worth the world a pixel covers at ITS depth. The background,
         or a pinch (which only uses mpp as a unit), takes the plane of the target */
      var depth = id !== undefined ? depthAt(x, y, cam, from) : 0;
      drag.mpp = 2 * (depth || cam.radius) * Math.tan(fov * Math.PI / 360) / h;
      return true;
    }
    /* the distance along the view from the camera to the model under a client point, 0 if
       there is none: camera at T + radius v, v = (sin phi sin theta, cos phi, sin phi cos theta)
       in the frame of the target, the frame the element answers a hit in */
    function depthAt(x, y, cam, T) {
      if (typeof viewer.positionAndNormalFromPoint !== 'function') return 0;
      try {
        var hit = viewer.positionAndNormalFromPoint(x, y);
        if (!hit || !hit.position) return 0;
        var st = Math.sin(cam.theta), ct = Math.cos(cam.theta), sp = Math.sin(cam.phi), cp = Math.cos(cam.phi);
        var v = [sp * st, cp, sp * ct];
        var C = [T[0] + cam.radius * v[0], T[1] + cam.radius * v[1], T[2] + cam.radius * v[2]];
        var d = -((hit.position.x - C[0]) * v[0] + (hit.position.y - C[1]) * v[1] + (hit.position.z - C[2]) * v[2]);
        return d > cam.radius * 0.02 ? d : 0;
      } catch (e) { return 0; }
    }
    /* the first hit on a model builds the bounds of every mesh (75-80 ms on the bench and the
       mould), the next ones take a few: that first one is paid while the page is idle after the
       load, not on the press of a pan or a pinch */
    viewer.addEventListener('load', function () {
      var idle = window.requestIdleCallback || function (f) { return window.setTimeout(f, 200); };
      idle(function () {
        if (typeof viewer.positionAndNormalFromPoint !== 'function') return;
        var r = viewer.getBoundingClientRect();
        try { viewer.positionAndNormalFromPoint(r.left + r.width / 2, r.top + r.height / 2); } catch (e) { /* later */ }
      }, { timeout: 2000 });
    });

    /* the target for a drag of dx, dy pixels from where the pan began */
    function movePan(dx, dy) {
      var to = [0, 0, 0], i;
      for (i = 0; i < 3; i++) {
        to[i] = drag.from[i] + (dy * drag.up[i] - dx * drag.right[i]) * drag.mpp;
      }
      if (drag.centre && drag.give > 0) {
        var ox = to[0] - drag.centre[0], oy = to[1] - drag.centre[1], oz = to[2] - drag.centre[2];
        var away = Math.sqrt(ox * ox + oy * oy + oz * oz);
        if (away > drag.reach) {
          var k = (drag.reach + drag.give * (1 - Math.exp(-(away - drag.reach) / drag.give))) / away;
          to = [drag.centre[0] + ox * k, drag.centre[1] + oy * k, drag.centre[2] + oz * k];
        }
      }
      viewer.setAttribute('camera-target', fmt(to));
      jump();
    }

    /* the page keeps the pinch off the model: model-viewer turns the touch-action of its input
       into manipulation whenever disable-zoom is set (which lets the browser zoom the whole page
       under two fingers, and the pinch above never comes), so the pan-y of the element is put
       back over it, inside its shadow root, once it exists */
    function lockTouch() {
      var root = viewer.shadowRoot;
      if (!root || root.querySelector('style[data-touch]')) return;
      var ta = viewer.getAttribute('touch-action') || 'pan-y';
      if (ta === 'none') return;
      var style = document.createElement('style');
      style.setAttribute('data-touch', '');
      style.textContent = '.userInput{touch-action:' + ta + ' !important}';
      root.appendChild(style);
    }
    lockTouch();
    if (window.customElements && window.customElements.whenDefined) {
      window.customElements.whenDefined('model-viewer').then(function () { window.setTimeout(lockTouch, 0); });
    }
    viewer.addEventListener('load', lockTouch);

    /* ---- the pinch: the zoom is the one of the stage (viewer.__zoom: the same zoom() as -
       and +, the same limits), times the spread of the fingers over their spread when the
       second one landed. The point of the model under the middle of the fingers (its
       depth read from the model, or the plane of the target over the background) is kept
       under the middle wherever it goes: in the frame of the camera at the start, with the
       target moved by a along right and b along up and the camera R - R0 further back,
           x = (qx - a) K / (qd + R - R0),   y = -(qy - b) K / (qd + R - R0)
       K being half the height over tan(vertical fov / 2), so a and b come straight from
       where the middle is now. R follows the radius in percent over sin(fov / 2), as the
       element resolves it, and the vertical fov the one written times the widening the
       element applies to a tall canvas, read once at the start. The carry is the pan's
       own movePan(), rubber band included. */
    function midOf(a, b) { return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)) }; }
    function beginPinch(ids) {
      var Z = viewer.__zoom, cam = camera(), fov = ask('getFieldOfView'), h = height();
      if (!Z || !cam || !(fov > 0) || !(h > 0)) return false;
      if (!beginPan(undefined, 0, 0)) return false;
      var m = midOf(fingers[ids[0]], fingers[ids[1]]);
      var box = viewer.getBoundingClientRect();
      var z0 = Z.get(), o0 = Z.optics(z0);
      var tanV0 = Math.tan(fov * Math.PI / 360);
      drag.ids = ids;
      drag.z0 = z0;
      drag.d0 = m.d;
      drag.cx = box.left + box.width / 2;
      drag.cy = box.top + box.height / 2;
      drag.widen = tanV0 / Math.tan(o0.fov * Math.PI / 360);
      drag.R0 = cam.radius;
      drag.unit = cam.radius * Math.sin(o0.fov * Math.PI / 360) / o0.shown;
      var K0 = h / 2 / tanV0, qd = cam.radius;
      var st = Math.sin(cam.theta), ct = Math.cos(cam.theta), sp = Math.sin(cam.phi), cp = Math.cos(cam.phi);
      if (typeof viewer.positionAndNormalFromPoint === 'function') {
        try {
          var hit = viewer.positionAndNormalFromPoint(m.x, m.y);   /* client pixels: the element subtracts its own box */
          if (hit && hit.position) {
            var T = drag.from, v = [sp * st, cp, sp * ct];
            var C = [T[0] + cam.radius * v[0], T[1] + cam.radius * v[1], T[2] + cam.radius * v[2]];
            var depth = -((hit.position.x - C[0]) * v[0] + (hit.position.y - C[1]) * v[1] + (hit.position.z - C[2]) * v[2]);
            if (depth > cam.radius * 0.02) qd = depth;
          }
        } catch (e) { /* the plane of the target, then */ }
      }
      drag.h = h;
      drag.qd = qd;
      drag.qx = (m.x - drag.cx) * qd / K0;
      drag.qy = -(m.y - drag.cy) * qd / K0;
      return true;
    }
    function movePinch() {
      var Z = viewer.__zoom, m = midOf(fingers[drag.ids[0]], fingers[drag.ids[1]]);
      Z.to(drag.z0 * m.d / drag.d0);
      var o = Z.optics(Z.get());
      var R = drag.unit * o.shown / Math.sin(o.fov * Math.PI / 360);
      var K = drag.h / 2 / (drag.widen * Math.tan(o.fov * Math.PI / 360));
      var qd = drag.qd + R - drag.R0;
      var a = drag.qx - (m.x - drag.cx) * qd / K;
      var b = drag.qy + (m.y - drag.cy) * qd / K;
      movePan(-a / drag.mpp, b / drag.mpp);
    }

    /* ---- the click, and the double */
    function click(x, y, t) {
      var dbl = !!lastClick && t - lastClick.t < DOUBLE_TIME &&
                Math.abs(x - lastClick.x) < TAP_SLOP && Math.abs(y - lastClick.y) < TAP_SLOP;
      lastClick = dbl ? null : { x: x, y: y, t: t };
      if (viewer.__pick) viewer.__pick.click(x, y, dbl);
    }

    viewer.addEventListener('pointerdown', function (event) {
      /* a pin answers for itself, but on a phone its area is wide (block 20): a finger that lands on it may be the
         first or the second of a pinch, so it is counted as a finger; alone it stays the pin's tap */
      var onPin = event.target !== viewer && event.pointerType === 'touch' && event.target.closest && !!event.target.closest('.hs-pin');
      if (event.target !== viewer && !onPin) return;   /* a card: it answers for itself */
      var id = event.pointerId;
      if (event.pointerType === 'touch') {
        fingers[id] = { x: event.clientX, y: event.clientY, pin: onPin };
        var ids = Object.keys(fingers).map(Number);
        if (ids.length === 1) {
          if (onPin) return;
          /* the orbit controls of the element never see a press: they keep the keyboard only */
          event.stopPropagation();
          press = { id: id, x: event.clientX, y: event.clientY, t: event.timeStamp, travel: 0, touch: true };
          pending = { id: id, x: event.clientX, y: event.clientY };
          return;
        }
        /* a second finger: the turn ends and the two zoom and carry the piece together */
        event.stopPropagation();
        press = null;
        pending = null;
        if (ids.length !== 2) return;
        end();
        /* a finger that began on a pin is a pinch now: the tap it would end with is not the pin's */
        ids.forEach(function (k) { if (fingers[k].pin) pinchedPin = true; });
        beginPinch(ids);
        return;
      }
      /* the orbit controls of the element never see a press: they keep the keyboard only */
      event.stopPropagation();
      if (event.button === 1 || wantsPan(event)) event.preventDefault();
      if (wantsPan(event)) {
        if (beginPan(id, event.clientX, event.clientY)) capture(id);
        return;
      }
      if (event.button !== 0 && event.button !== 1) return;
      if (event.button === 0) {
        press = { id: id, x: event.clientX, y: event.clientY, t: event.timeStamp, travel: 0 };
      }
      if (beginTurn(id, event.clientX, event.clientY)) capture(id);
    }, true);

    var pinchedPin = false;
    viewer.addEventListener('click', function (event) {
      if (!pinchedPin) return;
      pinchedPin = false;
      if (event.target.closest && event.target.closest('.hs-pin')) { event.stopPropagation(); event.preventDefault(); }
    }, true);
    viewer.addEventListener('pointermove', function (event) {
      var id = event.pointerId;
      if (fingers[id]) { fingers[id].x = event.clientX; fingers[id].y = event.clientY; }
      if (press && id === press.id) {
        press.travel = Math.max(press.travel,
          Math.abs(event.clientX - press.x) + Math.abs(event.clientY - press.y));
      }
      if (pending && id === pending.id) {
        var mx = event.clientX - pending.x, my = event.clientY - pending.y;
        if (Math.max(Math.abs(mx), Math.abs(my)) < FINGER_SLOP) return;
        var from = pending;
        pending = null;
        if (Math.abs(my) > Math.abs(mx) && scrolls()) { press = null; return; }   /* the page's */
        if (!beginTurn(id, from.x, from.y)) return;
        capture(id);
      }
      if (drag && drag.ids) {
        var a = fingers[drag.ids[0]], b = fingers[drag.ids[1]];
        if (drag.ids.indexOf(id) >= 0 && a && b) movePinch();
        event.preventDefault();
        return;
      }
      if (muted[id] || !drag || id !== drag.id) return;
      if (event.pointerType !== 'touch' && event.buttons === 0) { end(); press = null; return; }   /* the release was lost */
      event.preventDefault();
      if (drag.kind === 'pan') movePan(event.clientX - drag.x, event.clientY - drag.y);
      else moveTurn(event.clientX, event.clientY);
    }, true);

    ['pointerup', 'pointercancel'].forEach(function (type) {
      viewer.addEventListener(type, function (event) {
        var id = event.pointerId;
        if (drag && drag.ids) {
          if (drag.ids.indexOf(id) >= 0) {
            /* one of the two has lifted: the pinch ends and the finger that stays turns the
               piece from where it is, so nothing jumps */
            var stay = drag.ids[0] === id ? drag.ids[1] : drag.ids[0];
            end();
            var f = fingers[stay];
            if (f && event.type === 'pointerup' && beginTurn(stay, f.x, f.y)) capture(stay);
          }
        } else if (drag && id === drag.id) {
          end();
        }
        if (pending && id === pending.id) pending = null;
        if (press && id === press.id) {
          var p = press;
          press = null;
          if (type === 'pointerup' &&
              p.travel < (p.touch ? TAP_SLOP : CLICK_SLOP) &&
              (!p.touch || event.timeStamp - p.t < TAP_TIME)) {
            /* a tap takes the piece as a press of the mouse does */
            if (p.touch) viewer.dispatchEvent(new CustomEvent('hand-start'));
            click(event.clientX, event.clientY, event.timeStamp);
          }
        }
        delete fingers[id];
        if (pinchedPin && !Object.keys(fingers).length) window.setTimeout(function () { pinchedPin = false; }, 400);
        delete muted[id];
      }, true);
    });
    /* once the fingers hold the piece, a turn or a pair carrying it, the browser's scroll,
       which touch-action pan-y allows, must not take a vertical move away from them: it is
       refused on the touchmove, before the scroll starts. A finger still deciding is left
       alone, so a swipe up or down keeps scrolling the page */
    viewer.addEventListener('touchmove', function (event) {
      if (event.cancelable && (drag || event.targetTouches.length >= 2)) event.preventDefault();
    }, { passive: false });
    /* the autoscroll of the browser hangs on the compatibility mouse events of the middle
       button, not on the pointer ones, so those are refused as well */
    viewer.addEventListener('mousedown', function (event) {
      if (event.button === 1) event.preventDefault();
    }, true);
    viewer.addEventListener('auxclick', function (event) {
      if (event.button === 1) event.preventDefault();
    }, true);
    viewer.addEventListener('contextmenu', function (event) { event.preventDefault(); }, true);
  }

  Array.prototype.forEach.call(document.querySelectorAll('.stage'), function (stage) {
    var viewer = stage.querySelector('model-viewer');
    var shots = Array.prototype.slice.call(stage.querySelectorAll('.shots li'));
    /* a stage without a column of renders still gets the controls: the sequence viewer
       has no thumbnails and must answer to the same buttons as the one above it */
    if (!viewer) return;
    var home = viewer.getAttribute('camera-orbit') || '0deg 75deg 135%';
    var radius = home.split(/\s+/)[2] || '135%';
    var homePct = parseFloat(radius);
    var pct = homePct;   /* radius currently asked for, in percent, zoom included */
    var near = parseFloat(viewer.getAttribute('data-zoom-near')) || ZOOM_NEAR;
    var far = parseFloat(viewer.getAttribute('data-zoom-far')) || ZOOM_FAR;
    var magMax = parseFloat(viewer.getAttribute('data-zoom-max')) || MAG_MAX;
    /* one single number drives the zoom now: how much bigger the model is than at home.
       Under 1/near it is the camera that moves, over it the field of view. */
    /* zDolly is 1: at the framing of the HTML the dolly has already done all it may do,
       and everything nearer is the lens. near is kept for the far side and for a viewer
       that one day wants to say something different with data-zoom-near. */
    var floorPct = homePct, zoomAt = 1, zDolly = 1;
    /* a model that plays a clip grows and shrinks as its parts travel: the block of the
       clip, at the end of this file, hands in how many times bigger than at rest the
       piece is, and the radius, the grip and the reach of a pan all follow it */
    var frameK = 1;
    /* and a clip may ask for a close-up as well (a row with k under 1): that is the lens
       again, never the dolly, multiplied into whatever zoom the visitor has chosen */
    var lensK = 1;
    var homeAngles = home.split(/\s+/).slice(0, 2).join(' ');
    function framed(a) { return a + ' ' + (Math.round(homePct * frameK * 1000) / 1000) + '%'; }
    var timer;
    viewer.setAttribute('orbit-sensitivity', grip());
    hand(viewer);

    /* the element ignores a camera-orbit equal to the string it already holds, so the
       same render clicked twice would do nothing: one write with a trailing space makes
       the second write a real change, and both parse the same */
    function setOrbit(orbit) {
      viewer.setAttribute('camera-orbit', orbit + ' ');
      viewer.setAttribute('camera-orbit', orbit);
    }

    function toDefault(hard) {
      window.clearTimeout(timer);
      /* Reset is the only thing that undoes the choice of the visitor: it puts the
         turntable back to the DEFAULT of this viewer, which is now off, and not to on */
      if (hard === true) spin = spinHome;
      shots.forEach(function (s) { s.classList.remove('is-current'); });
      zoomAt = 1;   /* the reset undoes the zoom as well as the projection */
      /* and the pan: with no attribute the target goes back to auto, the centre of the
         model, so Reset is a real reset however far a pan has carried it */
      /* data-home-target (2026-12-16), when the markup gives one, is the target at rest instead of the centre of the
         model: the same in Reset, in the rest of a clip (follow) and in the stage (put) */
      if (viewer.getAttribute('data-home-target')) viewer.setAttribute('camera-target', viewer.getAttribute('data-home-target'));
      else viewer.removeAttribute('camera-target');
      projection(false, false, framed(homeAngles));
      rotate(spin);
      viewer.dispatchEvent(new CustomEvent('stage-reset'));
    }

    shots.forEach(function (shot, i) {
      var image = shot.querySelector('img');
      /* a flat model is better seen from above and from below than from the front and the
         side: a render may name its own angles, data-orbit, and its own name, data-view */
      var angle = shot.getAttribute('data-orbit') || ANGLES[i];
      if (!image || !angle) return;
      var orbit = angle + ' ' + radius;
      var button = document.createElement('button');
      button.type = 'button';
      button.setAttribute('aria-label', 'Turn the model to the ' + (shot.getAttribute('data-view') || LABELS[i]));
      shot.insertBefore(button, image);
      button.appendChild(image);

      button.addEventListener('click', function () {
        window.clearTimeout(timer);
        if (shot.classList.contains('is-current')) { toDefault(); return; }
        shots.forEach(function (s) { s.classList.remove('is-current'); });
        shot.classList.add('is-current');
        rotate(false);
        /* auto-rotate turns the model on its turntable and never puts that rotation
           back: without this reset the camera would sit at the right angle in front of
           a model left at an arbitrary yaw */
        if (typeof viewer.resetTurntableRotation === 'function') {
          viewer.resetTurntableRotation(0);
        }
        /* a view sets the framing of the HTML again, so the zoom starts from there */
        zoomAt = 1;
        projection(true, true, framed(angle));
        if (viewer.updateComplete && typeof viewer.jumpCameraToGoal === 'function') {
          viewer.updateComplete.then(function () { viewer.jumpCameraToGoal(); });
        }
        timer = window.setTimeout(toDefault, RESUME);
      });
    });

    /* Zoom buttons, beside the component toggles in the actions band. The angles are read from the
       camera itself (getCameraOrbit gives radians, a unit camera-orbit accepts), so a
       zoom never straightens a model the visitor has just dragged, and it never touches
       the field of view either, so a view chosen from a render keeps its projection. */
    function angles() {
      if (typeof viewer.getCameraOrbit === 'function') {
        try {
          var o = viewer.getCameraOrbit();
          return o.theta + 'rad ' + o.phi + 'rad';
        } catch (e) { /* the element is not upgraded yet: fall back on the attribute */ }
      }
      var parts = (viewer.getAttribute('camera-orbit') || home).split(/\s+/);
      return parts[0] + ' ' + parts[1];
    }

    /* returns false when the camera was already sitting on the near or the far limit,
       which is what stops a press and hold instead of letting it tick for nothing */
    function fovBase() { return flat ? parseFloat(FOV_FLAT) : parseFloat(FOV_DEF); }
    /* the zoom of the visitor stops where the lens would pass the closest look, the close-up
       of the clip in force included */
    function zCeiling() {
      return Math.min(zDolly * Math.min(OPTIC_MAX, fovBase() / FOV_FLOOR), Math.max(1, magMax / lensK));
    }

    /* how far one pixel of drag turns the piece: the same at every zoom */
    function grip() { return (GRIP * (homePct / 100) / Math.PI).toFixed(4); }

    /* writes the camera for the current zoomAt: the radius while the dolly still has
       room, the field of view once it has not */
    /* the field of view and the radius in percent written for a zoom z: applyView writes
       them, and the pinch of two fingers reads them to keep the point between the fingers
       where it is */
    function optics(z) {
      var zz = Math.min(z * lensK, Math.max(magMax, lensK));
      var base = fovBase();
      var optic = zz <= zDolly ? 1 : Math.min(zz / zDolly, base / FOV_FLOOR);
      var p = optic > 1 ? floorPct : homePct / zz;
      var fov = base / optic;
      /* percent is resolved against 1/sin(fov/2), so this keeps the metres constant */
      var shown = (optic > 1
        ? p * Math.sin(fov * Math.PI / 360) / Math.sin(base * Math.PI / 360)
        : p) * frameK;
      return { optic: optic, pct: p, fov: Math.round(fov * 1000) / 1000, shown: Math.round(shown * 1000) / 1000 };
    }
    function applyView(jump, orbit) {
      var o = optics(zoomAt), optic = o.optic;
      pct = o.pct;
      viewer.setAttribute('field-of-view', o.fov + 'deg');
      var written = orbit || (angles() + ' ' + o.shown + '%');
      /* the pins of this viewer follow the magnification: the power damps it and the two
         limits keep a number readable when the camera is far and modest when it is close */
      viewer.style.setProperty('--sd-k',
        Math.min(3, Math.max(0.6, Math.pow(zoomAt, 0.6))).toFixed(3));
      setOrbit(written);
      if (jump && typeof viewer.jumpCameraToGoal === 'function') { viewer.jumpCameraToGoal(); return; }
      /* a percent is resolved against the field of view in force when it is applied, and
         the two are written in the same tick: outside a glide, where the next frame would
         correct it anyway, the orbit is written once more when the element has taken the
         new field of view in, so the distance in metres is exact */
      if (optic > 1 && viewer.updateComplete) {
        viewer.updateComplete.then(function () { setOrbit(written); });
      }
    }

    /* returns false when the zoom was already sitting on one of its two limits,
       which is what stops a press and hold instead of letting it tick for nothing */
    function zoom(factor, jump) {
      /* the visitor has taken the view over: the 8 s return to the default state is
         dropped, the view stays until Reset is pressed */
      window.clearTimeout(timer);
      var next = Math.min(zCeiling(), Math.max(1 / far, zoomAt / factor));
      var moved = Math.abs(next - zoomAt) > 1e-6;
      zoomAt = next;
      applyView(jump);
      return moved;
    }
    /* the pinch of two fingers (hand() above) zooms through the same zoom(), so it has the
       same limits as - and + and as Control and the wheel */
    viewer.__zoom = {
      get: function () { return zoomAt; },
      to: function (z) { return zoom(zoomAt / z, true); },
      optics: optics
    };

    /* ---- CONTROL AND THE WHEEL: ZOOM ---------------------------------------------------
       The wheel alone still does nothing to the model, so the page keeps scrolling under
       the pointer, which is the one thing a reader must never lose on a page this long:
       Control is what hands the wheel to the model. The drag, turn and pan alike, is
       hand() above, the same on every viewer of the page.

       ZOOM goes through the same zoom() as the two buttons over the model, so it inherits
       everything already calibrated there: the near and far limits, and the rule that the
       camera never dollies in and only the lens closes, which is what keeps the fixed near
       plane from cutting the piece open. The native zoom of the element stays disabled,
       since it knows none of that. preventDefault is what stops the browser from zooming
       the whole page instead, and it is also what makes a trackpad pinch land here: a
       pinch arrives as a wheel event with ctrlKey already set by the browser, so the same
       handler covers it for nothing. */
    var WHEEL_UNIT = { 0: 1 / 100, 1: 1 / 3, 2: 1 };   /* pixels, lines, pages per notch */
    viewer.addEventListener('wheel', function (event) {
      if (!event.ctrlKey) return;   /* no Control: the page scrolls, the model ignores it */
      event.preventDefault();
      var unit = WHEEL_UNIT[event.deltaMode] || WHEEL_UNIT[0];
      /* one notch of a wheel is one step of the buttons, and a trackpad, which sends many
         small deltas instead of one notch, gets a proportionally smaller step each time.
         Away from the reader is nearer, towards the reader is farther, and zoom() takes a
         factor the current magnification is DIVIDED by, hence the sign. */
      var steps = Math.max(-3, Math.min(3, event.deltaY * unit));
      if (!steps) return;
      /* the camera is where the notch says in the same frame, with no tail after the last
         one (2026-12-16, Federico: «come su Blender»): a trackpad sends many small deltas,
         so its zoom is continuous all the same */
      zoom(Math.pow(ZOOM_STEP, steps), true);
    }, { passive: false });

    function control(label, content, action) {
      var button = document.createElement('button');
      button.type = 'button';
      button.setAttribute('aria-label', label);
      button.title = label;
      button.innerHTML = content;
      if (action) button.addEventListener('click', action);
      return button;
    }

    /* One of the two zoom buttons. Pointer events, not mouse events, so a finger and a
       pen behave like the mouse. A tap or a click is one ZOOM_STEP; a press longer than
       HOLD_DELAY becomes a glide at HOLD_RATE per second, recomputed every animation
       frame from the real time elapsed, so the movement is continuous whatever the
       frame rate instead of stepping once every HOLD_TICK. It ends on pointerup, on
       pointerleave, on pointercancel or when the limit is reached. The click that
       follows a long press is swallowed, otherwise the release would add one extra step
       on top of the glide. Keyboard is untouched: Enter and Space raise a plain click,
       so they still move one step. */
    function zoomControl(label, content, dir) {
      var single = dir > 0 ? ZOOM_STEP : 1 / ZOOM_STEP;
      var power = dir > 0 ? 1 : -1;
      var wait = null, frame = null, last = 0, repeated = false;

      function stop() {
        window.clearTimeout(wait);
        if (frame) { window.cancelAnimationFrame(frame); damper(false); }
        wait = frame = null;
      }

      function glide(now) {
        var step = Math.min(0.1, (now - last) / 1000);   /* a dropped frame is capped */
        last = now;
        if (!zoom(Math.pow(HOLD_RATE, power * step), true)) { stop(); return; }
        frame = window.requestAnimationFrame(glide);
      }

      /* The stutter of the old repetition was never the rate of the updates: the
         element damps every camera-orbit it is given, so writing a new goal on each
         frame made the camera chase a target it never reached, which reads as steps.
         During a glide the damper is therefore taken out of the way, interpolation-decay
         to its minimum, and the animation frame loop is the only thing smoothing the
         move; the default is put back on release, so a single click keeps its ease. */
      function damper(on) {
        viewer.setAttribute('interpolation-decay', on ? DECAY_GLIDE : DECAY_DEF);
      }

      var button = control(label, content, null);
      button.addEventListener('pointerdown', function (event) {
        if (event.button && event.button !== 0) return;   /* left button and touch only */
        stop();
        repeated = false;
        wait = window.setTimeout(function () {
          repeated = true;
          damper(true);
          last = window.performance.now();
          frame = window.requestAnimationFrame(glide);
        }, HOLD_DELAY);
      });
      ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (type) {
        button.addEventListener(type, stop);
      });
      button.addEventListener('click', function () {
        if (repeated) { repeated = false; return; }
        zoom(single);
      });
      return button;
    }

    /* the controls are the toolbar of the window the stage stands in, as in the model
       window of the projects page; the viewer is still wrapped in a .mv-wrap, which
       takes over its flex role in the stage. Without JavaScript the wrapper is never
       built, the toolbar stays empty and is not drawn. */

    /* Projection, always available on every model. Perspective is the 30deg field of
       view the page loads with; the parallel one is the 1deg near orthographic already
       used by the renders, which reads as a drawing. The radius stays in percent, so it
       is resolved against the ideal distance of whichever field of view is in force and
       the framing does not change with the projection: that is what removes the jump of
       apparent size the two dampers used to produce. The choice is the visitor's and it
       sticks: it survives a drag, auto-rotate and a zoom, and the timeout that a click
       on a render leaves behind no longer touches it. Only Reset goes back to the
       default projection. */
    var flat = false, projBtn = null, spinBtn = null;
    /* whether the model should be turning at all. It is the visitor's choice and it
       survives everything except Reset: a click on a render stops the turntable to hold
       the pose, and the return to the default view eight seconds later puts the rotation
       back only if it was on when the visitor left it on. */
    /* TWO DIFFERENT THINGS, AND THEY USED TO BE ONE VARIABLE. Whether this viewer is able
       to turn at all is a property of the viewer and is read from rotation-per-second,
       which stays on the element whether the turntable is running or not: it is what says
       "this one knows how to turn" and it is what decides whether the button exists. The
       sequence viewer, which drives its own camera, carries no such attribute and is still
       offered no button. Whether it IS turning is the state below, and its default is now
       off: the page opens on a still model and the button is there, unpressed, waiting. */
    var canSpin = viewer.hasAttribute('rotation-per-second');
    var spin = viewer.hasAttribute('auto-rotate');
    /* the state Reset goes back to: the default of this viewer, and no longer a hard yes */
    var spinHome = spin;

    function rotate(on) {
      spin = on;
      if (on) { viewer.setAttribute('auto-rotate', ''); }
      else { viewer.removeAttribute('auto-rotate'); }
      if (spinBtn) {
        spinBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
        spinBtn.title = on ? 'The model is turning, stop it' : 'The model is still, make it turn';
      }
    }

    function projection(on, jump, orbit) {
      flat = on;
      /* the parallel base is already narrow, so it leaves the lens less room: the zoom
         is brought back inside whatever the new base allows before the view is written */
      zoomAt = Math.min(zCeiling(), zoomAt);
      applyView(false, orbit);
      if (projBtn) {
        projBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
        projBtn.title = on ? 'Parallel projection, switch back to perspective'
                           : 'Perspective, switch to parallel projection';
      }
      if (jump && viewer.updateComplete && typeof viewer.jumpCameraToGoal === 'function') {
        viewer.updateComplete.then(function () { viewer.jumpCameraToGoal(); });
      }
    }
    if (!isNaN(homePct)) {
      var wrap = document.createElement('div');
      wrap.className = 'mv-wrap';
      viewer.parentNode.insertBefore(wrap, viewer);
      wrap.appendChild(viewer);

      var zoomBar = document.createElement('div');
      zoomBar.className = 'mv-zoom';
      zoomBar.appendChild(zoomControl('Zoom in', ICON_PLUS, -1));
      zoomBar.appendChild(zoomControl('Zoom out', ICON_MINUS, 1));
      /* the sequence viewer drives its own camera, so it is not offered a turntable; every
         other viewer gets the button whether it is turning or not, and the label and the
         pressed state are read from the state itself, so they cannot drift from the default */
      if (canSpin) {
        spinBtn = control(spin ? 'The model is turning, stop it'
                               : 'The model is still, make it turn', ICON_SPIN,
                          function () { rotate(!spin); });
        spinBtn.setAttribute('aria-pressed', spin ? 'true' : 'false');
        spinBtn.className = 'mv-spin';
        zoomBar.appendChild(spinBtn);
      }
      projBtn = control('Perspective, switch to parallel projection', ICON_PROJ,
                        function () { projection(!flat, true); });
      projBtn.setAttribute('aria-pressed', 'false');
      projBtn.className = 'mv-proj';
      zoomBar.appendChild(projBtn);
      zoomBar.appendChild(control('Back to the starting view', ICON_RESET,
                                  function () { toDefault(true); }));
      /* the commands are the toolbar of the window the stage stands in (a .ct-set of
         .ct in its .win-tools); a stage outside a window keeps them over the model */
      zoomBar.classList.add('ct-set');
      Array.prototype.forEach.call(zoomBar.children, function (b) { b.classList.add('ct'); });
      var win = stage.closest ? stage.closest('.win') : null;
      var tools = win ? win.querySelector('.win-tools') : null;
      (tools || wrap).appendChild(zoomBar);
    }

    /* what the block of the clip needs from this one: the frame factor, written with
       the view, and a pose to hold (no turntable under a model that is being built) */
    viewer.__stage = {
      frame: function (k) {
        var out = Math.max(1, k), close = 1 / Math.min(1, Math.max(0.02, k));
        if (Math.abs(out - frameK) < 1e-4 && Math.abs(close - lensK) < 1e-4) return;
        var lens = Math.abs(close - lensK) > 1e-4;
        frameK = out;
        lensK = close;
        applyView(true);
        /* a percent is resolved against the field of view in force: when the lens has moved
           the orbit is written again once the element has taken the new one in, or a cursor
           dragged from a close-up to the whole scene would leave the camera at the wrong
           distance */
        if (lens && viewer.updateComplete) {
          viewer.updateComplete.then(function () { applyView(true); });
        }
      },
      hold: function () { window.clearTimeout(timer); if (spin) rotate(false); },
      /* Reset, for the double click on the empty background (block 9) */
      home: function () { toDefault(true); }
    };
    /* a hand on the piece takes the view over: the turntable stops and stays stopped, the
       return to the default view after a render is dropped, and the render is no longer the
       view, exactly as on the projects page */
    viewer.addEventListener('hand-start', function () {
      window.clearTimeout(timer);
      if (spin) rotate(false);
      shots.forEach(function (s) { s.classList.remove('is-current'); });
    });
  });
})();

/* ---- 2. THE PARTS of an assembly, each switched on and off on its own, through the public
   scene graph API of model-viewer. A part is hidden by putting its materials in BLEND and
   taking the alpha of their base colour factor to zero; the original alpha mode and factor
   are kept and written back when the chip comes on again. The export gives every group its
   own copy of the materials, named grp--<group>--<appearance>, so the prefix selects one
   group and nothing else. A pin goes with its part; its legend row stays, dimmed.
   model-tone.js has already toned the colours (capture phase), so what is remembered here
   is the toned colour. */
(function () {
  Array.prototype.forEach.call(document.querySelectorAll('.win'), function (win) {
    var viewer = win.querySelector('model-viewer');
    /* a part chip is a .mv-part with its group: the other capsules of the column (the actions of
       a try, a choice of tool) look the same and are not parts */
    var buttons = Array.prototype.slice.call(win.querySelectorAll('.mv-part[data-group]'));
    if (!viewer || !buttons.length) return;
    var spots = Array.prototype.slice.call(viewer.querySelectorAll('.hs'));
    var rows = Array.prototype.slice.call(win.querySelectorAll('.legend li'));
    var saved = {};

    function materials(group) {
      var model = viewer.model;
      if (!model || !model.materials) return [];
      var p = 'grp--' + group + '--';
      return model.materials.filter(function (m) {
        return m.name && m.name.lastIndexOf(p, 0) === 0;
      });
    }

    /* reading the pbr block of a material the scene never draws throws, the element loads
       its materials lazily: a material that cannot be read is simply left alone */
    function remember(m) {
      if (!saved[m.name]) {
        try {
          saved[m.name] = {
            mode: m.getAlphaMode ? m.getAlphaMode() : 'OPAQUE',
            factor: m.pbrMetallicRoughness.baseColorFactor.slice()
          };
        } catch (e) { return null; }
      }
      return saved[m.name];
    }

    function apply(group, on) {
      materials(group).forEach(function (m) {
        var was = remember(m);
        if (!was) return;
        if (on) {
          m.setAlphaMode(was.mode);
          m.pbrMetallicRoughness.setBaseColorFactor(was.factor);
        } else {
          m.setAlphaMode('BLEND');
          m.pbrMetallicRoughness.setBaseColorFactor(
            [was.factor[0], was.factor[1], was.factor[2], 0]);
        }
      });
      spots.forEach(function (el) {
        if (el.getAttribute('data-group') === group) el.hidden = !on;
      });
      rows.forEach(function (li) {
        if (li.getAttribute('data-group') === group) li.classList.toggle('is-off', !on);
      });
      if (!on && viewer.__hs) viewer.__hs.select(-1);
      viewer.dispatchEvent(new CustomEvent('hs-refresh'));
    }

    /* TWO THINGS ON ONE CHIP (2026-12-10). The chip selects its part (block 9): the part
       lights on the model, the chip takes the fill of what is current, and a turn goes round
       it. The dot on its left cap, which always said whether the part is drawn, is now also
       what switches it: a click on the cap shows or hides the part, as the whole chip did
       before. From the keyboard Enter selects and Space switches, Space being the key of a
       switch (aria-pressed is still the drawn state, which the cutting guide reads too). A
       part that is selected while hidden is shown first; a part hidden while selected is let
       go. The cap answers the pointer on its own (.is-dot), so it can be found. */
    function cap(button, event) {
      var r = button.getBoundingClientRect();
      return event.clientX - r.left < r.height;
    }
    buttons.forEach(function (button) {
      var group = button.getAttribute('data-group');
      var key = null;
      button.title = button.hasAttribute('data-spot')
        ? 'Select this part. Its number shows or hides it'
        : 'Select this part. The dot shows or hides it';
      button.addEventListener('keydown', function (event) { key = event.key; });
      button.addEventListener('click', function (event) {
        var toggle = event.detail === 0 ? key === ' ' || key === 'Spacebar' : cap(button, event);
        var pick = viewer.__pick;
        key = null;
        var shown = button.getAttribute('aria-pressed') === 'true';
        if (toggle || !pick) {
          button.setAttribute('aria-pressed', shown ? 'false' : 'true');
          apply(group, !shown);
          if (shown && pick && pick.key() === 'grp:' + group) pick.select(null);
          return;
        }
        if (!shown) {
          button.setAttribute('aria-pressed', 'true');
          apply(group, true);
        }
        pick.toggle('grp:' + group);
      });
      button.addEventListener('pointermove', function (event) {
        button.classList.toggle('is-dot', event.pointerType !== 'touch' && cap(button, event));
      });
      button.addEventListener('pointerleave', function () { button.classList.remove('is-dot'); });
    });

    /* a chip that is off in the markup, or was switched off before the model arrived */
    function sync() {
      saved = {};
      buttons.forEach(function (button) {
        apply(button.getAttribute('data-group'),
              button.getAttribute('aria-pressed') === 'true');
      });
    }
    viewer.addEventListener('load', sync);
    if (viewer.loaded) sync();
  });
})();

/* ---- 3. THE CALLOUTS. The dot is the callout, always drawn and always on its point; its
   card opens on demand, one at a time, from the pin or from its row in the legend, so the
   model never carries a thicket of boxes and lines. A card is sent towards the side of the
   viewer with more room and then clamped inside it, since model-viewer clips whatever
   leaves its box. The elbow is drawn here: the SVG is a 600 unit square centred on the
   anchor, one unit per CSS pixel, and the path runs from the rim of the pin to the edge of
   the card wherever the card is, so a card can be dragged and its line follows. Without
   JavaScript the legend still names every part.
   A model that plays a clip has its pins only while it is whole (the viewer carries
   .is-apart otherwise): a row of the legend clicked then puts the model together first. */
(function () {
  /* ONE LIST (2026-12-11 evening, Federico: the chips of the parts and the numbered key under
     the model were two lists of the same things, «voglio una unica cosa tra le due che includa
     tutto»). When the chips of a window carry the number of their pin, .mv-part[data-spot],
     there is no key under the model and no card on it: the chip is the whole entry of its part
     (the number in its left cap, the name, the switch) and the pin is its mark on the model,
     tied to it by data-group. The two are one thing seen twice. The pointer or the keyboard
     focus on either lights the other; a click on either selects the part (block 9), and the
     pin of the part selected stays lit. The sentence of a part (data-note on its chip) stands
     in the status bar of the window while the part is pointed at or selected, in place of the
     sentence of the window, which keeps its room and comes back after: the bar never changes
     height. Nothing else in the window is numbered. */
  function oneList(win, viewer, spots, parts) {
    var chipOf = {}, hot = null;
    parts.forEach(function (b) { chipOf[b.getAttribute('data-group')] = b; });

    var bar = win.querySelector('.win-status .status-text');
    var rest = null, say = null, sayName = null, sayNote = null;
    if (bar) {
      rest = document.createElement('span');
      rest.className = 'status-rest';
      while (bar.firstChild) rest.appendChild(bar.firstChild);
      say = document.createElement('span');
      say.className = 'status-part';
      say.hidden = true;
      sayName = document.createElement('b');
      sayNote = document.createTextNode('');
      say.appendChild(sayName);
      say.appendChild(sayNote);
      bar.appendChild(rest);
      bar.appendChild(say);
      bar.classList.add('has-part');
    }

    function selected() {
      var k = viewer.__pick ? viewer.__pick.key() : null;
      return k && k.lastIndexOf('grp:', 0) === 0 ? k.slice(4) : null;
    }
    function paint() {
      var sel = selected();
      spots.forEach(function (el) {
        var g = el.getAttribute('data-group');
        el.classList.toggle('is-open', !el.hidden && !!g && (g === hot || g === sel));
      });
      parts.forEach(function (b) {
        b.classList.toggle('is-lit', b.getAttribute('data-group') === hot);
      });
      if (!say) return;
      var chip = chipOf[hot || sel];
      var note = chip ? chip.getAttribute('data-note') : '';
      if (note) {
        sayName.textContent = chipName(chip);
        sayNote.nodeValue = ' ' + note;
      }
      say.hidden = !note;
      rest.classList.toggle('is-away', !!note);
    }
    function point(group) {
      if (hot === group) return;
      hot = group;
      paint();
    }
    function tie(el, group, keyboardOnly) {
      el.addEventListener('pointerenter', function (event) {
        if (event.pointerType !== 'touch') point(group);   /* a finger has no hover */
      });
      el.addEventListener('pointerleave', function () { if (hot === group) point(null); });
      el.addEventListener('focus', function () {
        if (!keyboardOnly || el.matches(':focus-visible')) point(group);
      });
      el.addEventListener('blur', function () { if (hot === group) point(null); });
    }

    /* a chip pressed with the mouse keeps the focus: only the keyboard focus points */
    parts.forEach(function (b) { tie(b, b.getAttribute('data-group'), true); });
    spots.forEach(function (el) {
      var pin = el.querySelector('.hs-pin');
      var group = el.getAttribute('data-group');
      if (!pin || !group || !chipOf[group]) return;
      tie(pin, group, true);
      /* the press must not reach camera-controls, which would turn the model under it */
      pin.addEventListener('pointerdown', function (event) { event.stopPropagation(); });
      pin.addEventListener('click', function (event) {
        event.stopPropagation();
        if (viewer.__pick) viewer.__pick.toggle('grp:' + group);
      });
    });

    /* blocks 2 and 4 let go of the open callout through this: here, of what is pointed at */
    viewer.__hs = { select: function (index) { if (index < 0) { hot = null; paint(); } } };
    viewer.addEventListener('pick-change', paint);
    viewer.addEventListener('hs-refresh', paint);
    viewer.addEventListener('load', paint);
    paint();
  }

  Array.prototype.forEach.call(document.querySelectorAll('.win'), function (win) {
    var viewer = win.querySelector('model-viewer');
    if (!viewer) return;
    var spots = Array.prototype.slice.call(viewer.querySelectorAll('.hs'));
    if (!spots.length) return;
    var numbered = Array.prototype.slice.call(win.querySelectorAll('.mv-part[data-group][data-spot]'));
    if (numbered.length) { oneList(win, viewer, spots, numbered); return; }
    var rows = Array.prototype.slice.call(win.querySelectorAll('.legend button'));
    var waiting = false, arm = 18;

    function measure() {
      var value = window.getComputedStyle(spots[0]).getPropertyValue('--hs-arm');
      arm = parseFloat(value) || 18;
    }
    function apart() { return viewer.classList.contains('is-apart'); }

    function open(el, on) {
      el.classList.toggle('is-open', on);
      var pin = el.querySelector('.hs-pin');
      if (pin) pin.setAttribute('aria-expanded', on ? 'true' : 'false');
    }

    /* one single active callout, whichever half asked for it: the pin on the model and
       the row in the legend are two views of the same state */
    function select(index) {
      if (index >= 0 && apart() && viewer.__clip) viewer.__clip.assemble();
      spots.forEach(function (el, i) { open(el, i === index && !el.hidden); });
      rows.forEach(function (row, i) {
        row.setAttribute('aria-pressed', i === index ? 'true' : 'false');
      });
      ask();
    }
    viewer.__hs = { select: select };

    rows.forEach(function (row, i) {
      ['pointerenter', 'focus'].forEach(function (type) {
        row.addEventListener(type, function (event) {
          /* a finger has no hover: its tap is the click below */
          if (event.pointerType === 'touch' || apart()) return;
          select(i);
        });
      });
      row.addEventListener('click', function () {
        select(row.getAttribute('aria-pressed') === 'true' && !apart() ? -1 : i);
      });
    });

    function draw(el) {
      var card = el.querySelector('.hs-box');
      var paths = el.querySelectorAll('.hs-line path');
      if (!card || !paths.length) return;
      var point = el.getBoundingClientRect();
      var box = card.getBoundingClientRect();
      if (!box.width) return;
      var ox = point.left - 300, oy = point.bottom - 300;
      var right = (box.left + box.right) / 2 > point.left;
      var ex = (right ? box.left : box.right) - ox;
      var ey = box.top + box.height / 2 - oy;
      var reach = Math.min(arm, Math.abs(ex - 300));
      var kx = ex + (right ? -reach : reach);
      /* the line starts on the rim of the pin, not under the number printed on it */
      var pin = el.querySelector('.hs-pin');
      var radius = (pin ? pin.getBoundingClientRect().width / 2 : 9.5) + 2;
      var vx = kx - 300, vy = ey - 300;
      var len = Math.sqrt(vx * vx + vy * vy) || 1;
      var off = Math.min(len - 1, radius);
      var sx = 300 + vx / len * off, sy = 300 + vy / len * off;
      var d = 'M' + sx.toFixed(1) + ' ' + sy.toFixed(1) +
              ' L' + kx.toFixed(1) + ' ' + ey.toFixed(1) + ' H' + ex.toFixed(1);
      Array.prototype.forEach.call(paths, function (p) { p.setAttribute('d', d); });
    }

    /* a card the visitor has dragged is left where it was put */
    function clamp(el, frame) {
      var card = el.querySelector('.hs-box');
      if (!card || el.dataset.moved) return;
      var box = card.getBoundingClientRect();
      if (!box.width) return;
      var cx = parseFloat(card.style.getPropertyValue('--dx')) || 0;
      var cy = parseFloat(card.style.getPropertyValue('--dy')) || 0;
      var pad = 4, dx = 0, dy = 0;
      if (box.left - cx < frame.left + pad) dx = frame.left + pad - (box.left - cx);
      else if (box.right - cx > frame.right - pad) dx = frame.right - pad - (box.right - cx);
      if (box.top - cy < frame.top + pad) dy = frame.top + pad - (box.top - cy);
      else if (box.bottom - cy > frame.bottom - pad) dy = frame.bottom - pad - (box.bottom - cy);
      card.style.setProperty('--dx', Math.round(dx) + 'px');
      card.style.setProperty('--dy', Math.round(dy) + 'px');
    }

    function place() {
      waiting = false;
      var frame = viewer.getBoundingClientRect();
      if (!frame.width) return;
      var mid = frame.left + frame.width / 2;
      spots.forEach(function (el) {
        if (el.hidden || !el.classList.contains('is-open')) return;
        if (!el.dataset.moved) {
          var point = el.getBoundingClientRect();
          var toLeft = point.left > mid;
          el.classList.toggle('hs-l', toLeft);
          el.classList.toggle('hs-r', !toLeft);
        }
        clamp(el, frame);
        draw(el);
      });
    }

    function ask() {
      if (waiting) return;
      waiting = true;
      window.requestAnimationFrame(place);
    }

    /* the card is the only part of a callout that can be dragged; stopPropagation keeps
       the drag away from camera-controls, which would turn the model under the finger */
    spots.forEach(function (el) {
      var card = el.querySelector('.hs-box');
      var dot = el.querySelector('.hs-pin');
      if (!card) return;
      var dx = 0, dy = 0, fromX = 0, fromY = 0, id = null;

      if (dot) {
        dot.addEventListener('pointerdown', function (event) { event.stopPropagation(); });
        dot.addEventListener('click', function (event) {
          event.stopPropagation();
          select(el.classList.contains('is-open') ? -1 : spots.indexOf(el));
        });
      }

      card.addEventListener('pointerdown', function (event) {
        if (event.button && event.button !== 0) return;
        event.preventDefault();
        event.stopPropagation();
        id = event.pointerId;
        dx = parseFloat(card.style.getPropertyValue('--dx')) || 0;
        dy = parseFloat(card.style.getPropertyValue('--dy')) || 0;
        fromX = event.clientX - dx;
        fromY = event.clientY - dy;
        try { card.setPointerCapture(id); } catch (e) { /* no capture, the drag still works */ }
      });

      card.addEventListener('pointermove', function (event) {
        if (id === null || event.pointerId !== id) return;
        event.preventDefault();
        event.stopPropagation();
        dx = event.clientX - fromX;
        dy = event.clientY - fromY;
        el.dataset.moved = '1';
        card.style.setProperty('--dx', dx + 'px');
        card.style.setProperty('--dy', dy + 'px');
        ask();
      });

      ['pointerup', 'pointercancel'].forEach(function (type) {
        card.addEventListener(type, function (event) {
          if (id === null) return;
          try { card.releasePointerCapture(id); } catch (e) { /* already released */ }
          id = null;
          event.stopPropagation();
        });
      });
    });

    /* a name in the text that lights its own pin: <button data-spot="3"> in a .surf list */
    var feature = win.closest ? win.closest('.feature') : null;
    if (feature) {
      Array.prototype.forEach.call(feature.querySelectorAll('.surf button'), function (b) {
        b.addEventListener('click', function () {
          select(parseInt(b.getAttribute('data-spot'), 10) - 1);
        });
      });
    }

    viewer.addEventListener('camera-change', ask);
    viewer.addEventListener('load', ask);
    viewer.addEventListener('hs-refresh', ask);
    window.addEventListener('resize', function () { measure(); ask(); });
    measure();
    ask();
  });
})();

/* ---- 4. THE CLIP. A model exported with one animation (its assembly, a trial) carries
   data-clip, the name of the clip, and the page holds, in the same window, a
   <script type="application/json" class="clip-frames"> with rows of
       [seconds, k, x, y, z]  or  [seconds, k, x, y, z, a]
   k being how many times bigger than at rest the whole scene is at that moment and x, y, z
   the centre of its box, in metres, glTF axes. A clip can also direct a close-up: k under 1
   closes the lens (the stage above does it, the camera never moves in) and a, from 0 to 1,
   says how much of x, y, z is a point of the scene to aim at instead of the centre of the box. The rest pose of the file is the LAST frame
   of the clip: that is the pose model-viewer measures and frames, and the one the page
   opens on.
   The clip is never handed to the element to play: the time is written here, frame by
   frame, so the same number drives the model, the cursor and the camera. The camera keeps
   the whole scene in the frame while the parts travel: the radius is multiplied by k
   (through the stage above) and the target follows the centre, plus whatever the hand has
   added with a pan. The commands sit in the toolbar of the window: play and pause, and a
   cursor from the first frame to the last. The pins belong to the finished model: while a
   part is away from its place the viewer carries .is-apart and they are not drawn.
   A clip made of stages can name them: a <script type="application/json"
   class="clip-phases"> with rows of [seconds, name] beside the frames. While the clip is
   away from its end the name of the stage it is at stands before the play button, with
   its number, and the cursor reads it out as its value.
   TWO WAYS OF LOOKING (Federico, 2026-12-09). A clip with close-ups is offered a switch
   after the cursor: on, the camera is directed, it goes to the part each stage is about;
   off, the whole scene stays in the frame, centred, and nothing moves the look. The rows
   are the same: with the switch off a row is read without its close-up, k never under 1
   and the target back on the centre of the scene. The choice is kept for the visit of the
   site (sessionStorage), so it holds from one page to the next.
   THE WHOLE SCENE COMES FIRST (Federico, 2026-12-10): a clip opens still and centred, and
   the camera follows the steps only once the switch has been pressed. */
(function () {
  var ICON_GUIDE =
    '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">' +
    '<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/><path d="M12 9.2v5.6M9.2 12h5.6"/></svg>';
  var VIEW_KEY = 'clip-view';
  var ICON_PLAY =
    '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">' +
    '<path d="M8 5.2v13.6L19 12z"/></svg>';
  var ICON_PAUSE =
    '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">' +
    '<path d="M8.5 5.5v13M15.5 5.5v13"/></svg>';
  var STEPS = 1000;   /* the cursor, in thousandths of the clip */

  Array.prototype.forEach.call(document.querySelectorAll('model-viewer[data-clip]'), function (viewer) {
    var win = viewer.closest ? viewer.closest('.win') : null;
    var tools = win ? win.querySelector('.win-tools') : null;
    if (!win || !tools) return;
    var name = viewer.getAttribute('data-clip');
    var speed = parseFloat(viewer.getAttribute('data-clip-speed')) || 1;
    var what = viewer.getAttribute('data-clip-label') || 'animation';
    var frames = [];
    try {
      frames = JSON.parse(win.querySelector('.clip-frames').textContent);
    } catch (e) { frames = []; }
    var phases = [];
    try {
      phases = JSON.parse(win.querySelector('.clip-phases').textContent);
    } catch (e) { phases = []; }

    var dur = frames.length ? frames[frames.length - 1][0] : 0;
    /* data-rest="start" (2026-12-15, the mould: a clip that starts and ends closed, with the cast beside it at the
       end): the rest pose, the pins and the zero of a try are frame 0; the end of a play stays where it stopped, and
       play, the cursor brought to 0, Reset or a try go back to frame 0 through a fade (block 17), never a jump */
    var restStart = viewer.getAttribute('data-rest') === 'start';
    var t = restStart ? 0 : dur, playing = false, last = 0, raf = 0, ready = false;
    var until = null;          /* where a stage played from a card stops (play a part, below) */
    var idle = true;           /* not played yet, or put back together: the bar is empty */
    var shift = [0, 0, 0];     /* the centre the element measured, less the one of the file */
    var offset = [0, 0, 0];    /* what a pan has added to the target */
    var sent = null;           /* the target last written here: its string and its centre */

    var set = document.createElement('div');
    set.className = 'ct-set ct-end clip';
    var play = document.createElement('button');
    play.type = 'button';
    play.className = 'ct clip-play';
    /* board 3 (2026-12-16): the cursor is drawn on a canvas by the block after the library (13, toolbar); the native
       input stays on top of it, transparent, as the hand, the keys and the value: its thumb is as wide as the drawn
       dot, so the value under the finger is the place of the dot */
    var rail = document.createElement('span');
    rail.className = 'clip-rail';
    var range = document.createElement('input');
    range.type = 'range';
    range.className = 'clip-range';
    rail.appendChild(range);
    range.min = '0';
    range.max = String(STEPS);
    range.step = '1';
    range.value = '0';
    range.style.setProperty('--p', '0');
    range.setAttribute('aria-label', 'Position in the ' + what);
    var phase = null, phaseAt = -2, flow = [];
    if (phases.length) {
      phase = document.createElement('span');
      phase.className = 'clip-phase';
      phase.setAttribute('aria-hidden', 'true');   /* the cursor says it, as its value */
      /* every name is there from the start, one on top of the other and only the current one
         seen: the box is as wide as the longest name whether the clip runs or not, so play
         and the cursor never move when a name comes or goes (2026-12-16) */
      phases.forEach(function (row) {
        var n = document.createElement('span');
        n.textContent = row[1];
        phase.appendChild(n);
      });
      set.appendChild(phase);
    }
    set.appendChild(play);
    set.appendChild(rail);
    /* the switch of the look: only where the clip has a close-up to give up */
    var directed = frames.some(function (row) { return row[1] < 0.999 || (row[5] || 0) > 0; });
    var guided = false, guide = null;
    try { guided = window.sessionStorage.getItem(VIEW_KEY) === 'guided'; } catch (e) { guided = false; }
    function guideLabel() {
      var text = guided ? 'The camera follows each step, switch to the whole scene'
                        : 'The whole scene stays in view, let the camera follow each step';
      guide.setAttribute('aria-pressed', guided ? 'true' : 'false');
      guide.setAttribute('aria-label', text);
      guide.title = text;
    }
    if (directed) {
      guide = document.createElement('button');
      guide.type = 'button';
      guide.className = 'ct clip-view';
      guide.innerHTML = ICON_GUIDE;
      guideLabel();
      set.appendChild(guide);
    }
    tools.appendChild(set);

    /* the stage the clip is at: none once it has reached its end */
    function stage(whole) {
      if (!phase) return;
      var i = -1, n;
      if (!whole) {
        for (n = 0; n < phases.length; n++) { if (phases[n][0] <= t + 1e-6) i = n; }
      }
      if (i === phaseAt) return;
      phaseAt = i;
      /* its name alone: the only numbers of a window are those of its parts (2026-12-11) */
      for (n = 0; n < phase.children.length; n++) phase.children[n].classList.toggle('is-on', n === i);
      flow.forEach(function (f) {
        if (i >= 0 && f[1].indexOf(phases[i][1]) >= 0) f[0].setAttribute('aria-current', 'step');
        else f[0].removeAttribute('aria-current');
      });
      if (i < 0) { range.removeAttribute('aria-valuetext'); return; }
      range.setAttribute('aria-valuetext', (i + 1) + ' of ' + phases.length + ', ' + phases[i][1]);
    }

    function label() {
      var text = playing ? 'Pause the ' + what : 'Play the ' + what;
      /* drawn (block 13, toolbar): the name of the icon; else the SVG */
      if (play.__ct) play.setAttribute('data-icon', playing ? 'pause' : 'play');
      else play.innerHTML = playing ? ICON_PAUSE : ICON_PLAY;
      play.setAttribute('aria-label', text);
      play.title = text;
    }

    /* the model at rest: whole, its pins drawn */
    function rested() { return restStart ? idle && t <= 1e-3 : t >= dur - 1e-3; }
    /* back to frame 0 through a fade, from wherever the clip stands */
    function home() {
      if (t > 1e-3 && typeof viewer.__fadePose === 'function') viewer.__fadePose(700);
      t = 0;
    }

    /* the frame of the scene at a time: linear between two rows */
    function frameAt(time) {
      if (!frames.length) return null;
      var a = frames[0], b = frames[frames.length - 1], i;
      if (time <= a[0]) b = a;
      else if (time >= b[0]) a = b;
      else {
        for (i = 1; i < frames.length; i++) {
          if (frames[i][0] >= time) { a = frames[i - 1]; b = frames[i]; break; }
        }
      }
      var f = b[0] > a[0] ? (time - a[0]) / (b[0] - a[0]) : 0;
      /* the centre of the box is corrected by what the element measured; a point of the
         scene, which a close-up aims at, is where the file says it is */
      var box = 1 - ((a[5] || 0) + ((b[5] || 0) - (a[5] || 0)) * f);
      var k = a[1] + (b[1] - a[1]) * f;
      var centre = [a[2] + (b[2] - a[2]) * f + shift[0] * box,
                    a[3] + (b[3] - a[3]) * f + shift[1] * box,
                    a[4] + (b[4] - a[4]) * f + shift[2] * box];
      if (!guided) {
        /* THE STILL LOOK (Federico, 2026-12-09: the scene «shakes, as in an earthquake», then
           «no camera that zooms, a still camera as in the other files»). One target and one
           distance for the whole clip: the view the page opens on. A clip that is watched in
           this look keeps its parts inside that view */
        var end = frames[frames.length - 1];
        return { k: 1, centre: [end[2] + shift[0], end[3] + shift[1], end[4] + shift[2]] };
      }
      return { k: k, centre: centre };
    }

    function parse(target) {
      var p = (target || '').split(/\s+/).map(parseFloat);
      return p.length === 3 && !p.some(isNaN) ? p : null;
    }

    /* the camera: radius and target for the scene as it stands now */
    function follow() {
      var f = frameAt(t);
      if (!f || !viewer.__stage) return;
      var now = viewer.getAttribute('camera-target');
      if (now === null) {
        offset = [0, 0, 0];                       /* Reset, or nothing written yet */
      } else if (sent && now !== sent.text) {     /* the hand has carried the target */
        var p = parse(now);
        if (p) offset = [p[0] - sent.centre[0], p[1] - sent.centre[1], p[2] - sent.centre[2]];
      }
      viewer.__frame = { centre: f.centre, k: f.k };
      var whole = rested();
      var still = !offset[0] && !offset[1] && !offset[2];
      if (whole && still) {
        /* the finished model, untouched: exactly the page without a clip */
        var home = viewer.getAttribute('data-home-target');
        if (home) { if (now !== home) viewer.setAttribute('camera-target', home); }
        else if (now !== null) viewer.removeAttribute('camera-target');
        sent = null;
      } else {
        var text = (f.centre[0] + offset[0]).toFixed(4) + 'm ' +
                   (f.centre[1] + offset[1]).toFixed(4) + 'm ' +
                   (f.centre[2] + offset[2]).toFixed(4) + 'm';
        if (text !== now) viewer.setAttribute('camera-target', text);
        sent = { text: text, centre: f.centre };
      }
      viewer.__stage.frame(f.k);
      if (typeof viewer.jumpCameraToGoal === 'function') viewer.jumpCameraToGoal();
    }

    function show() {
      if (!ready) return;
      /* the element loops its clip, so the very end would wrap to the first frame: the
         last instant shown is a hair before it */
      viewer.currentTime = Math.min(t, dur - 1e-3);
      var whole = rested();
      if (!whole && !viewer.classList.contains('is-apart') && viewer.__hs) viewer.__hs.select(-1);
      viewer.classList.toggle('is-apart', !whole);
      win.classList.toggle('is-apart', !whole);
      /* a clip that has not been played yet shows an empty bar with the knob on the left,
         as any player does, although the model stands finished (Federico, 2026-12-10) */
      var p = idle ? 0 : (dur > 0 ? t / dur : 1);
      range.value = String(Math.round(p * STEPS));
      range.style.setProperty('--p', p.toFixed(4));
      if (range.__paint) range.__paint();
      stage(whole);
      follow();
      if (!whole) viewer.dispatchEvent(new CustomEvent('hs-refresh'));
    }

    function tick(now) {
      var step = Math.min(0.1, (now - last) / 1000);   /* a dropped frame is capped */
      last = now;
      t = Math.min(dur, t + step * speed);
      if (until !== null && t >= until) { t = until; until = null; show(); stop(); return; }
      show();
      if (t >= dur) { stop(); return; }
      raf = window.requestAnimationFrame(tick);
    }

    function stop() {
      if (raf) window.cancelAnimationFrame(raf);
      raf = 0;
      playing = false;
      label();
    }

    function start() {
      if (!ready || playing) return;
      if (viewer.__explode) viewer.__explode.reset();
      if (t >= dur - 1e-3) { if (restStart) home(); else t = 0; }
      idle = false;
      if (viewer.__stage) viewer.__stage.hold();
      playing = true;
      label();
      last = window.performance.now();
      raf = window.requestAnimationFrame(tick);
    }

    play.addEventListener('click', function () { until = null; if (playing) stop(); else start(); });
    range.addEventListener('input', function () {
      if (viewer.__explode) viewer.__explode.reset();
      until = null;
      stop();
      idle = false;
      if (viewer.__stage) viewer.__stage.hold();
      t = dur * parseFloat(range.value) / STEPS;
      if (restStart && t <= 1e-3) { if (typeof viewer.__fadePose === 'function') viewer.__fadePose(700); t = 0; idle = true; }
      show();
    });
    /* the keys of board 3: an arrow 1 % of the clip (0.1 % with Shift), Page Down and Up the next and the previous
       stage, Home and End the two ends; the value goes out as the hand's would, by an input event */
    range.addEventListener('keydown', function (ev) {
      var v = +range.value, n = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[ev.key];
      if (n) v += n * (ev.shiftKey ? STEPS / 1000 : STEPS / 100);
      else if ((ev.key === 'PageDown' || ev.key === 'PageUp') && phases.length && dur > 0) {
        /* the start of the next stage after this instant, or of the last one before it (else the start) */
        var at = dur * v / STEPS, eps = 0.6 * dur / STEPS, to = ev.key === 'PageDown' ? null : 0;
        phases.forEach(function (row) {
          if (ev.key === 'PageDown') { if (to === null && row[0] > at + eps) to = row[0]; }
          else if (row[0] < at - eps) to = row[0];
        });
        if (to === null) to = dur;
        v = Math.round(to / dur * STEPS);
      }
      else if (ev.key === 'Home') v = 0;
      else if (ev.key === 'End') v = STEPS;
      else return;
      ev.preventDefault();
      v = Math.max(0, Math.min(STEPS, Math.round(v)));
      if (v === +range.value) return;
      range.value = String(v);
      range.dispatchEvent(new Event('input', { bubbles: true }));
    });
    if (guide) {
      guide.addEventListener('click', function () {
        guided = !guided;
        try { window.sessionStorage.setItem(VIEW_KEY, guided ? 'guided' : 'whole'); } catch (e) { /* private mode */ }
        guideLabel();
        show();
      });
    }
    viewer.addEventListener('stage-reset', follow);
    viewer.__clip = {
      assemble: function () { stop(); until = null; if (restStart) home(); else t = dur; idle = true; show(); },
      /* frame 0 before a try writes the time itself (data-rest="start"; elsewhere the same as assemble) */
      rest: function () { stop(); until = null; if (restStart) home(); else t = dur; idle = true; show(); },
      /* (block 10 asks: nothing tracked is labelled while the clip is put together) */
      idle: function () { return idle; },
      playing: function () { return playing; }
    };

    /* PLAY A PART (2026-12-10). A card of the stages under the window (.step, its head .step-n)
       or a figure of the procedure (.fig, its head .fig-ph: PAGE_CONTRACT.md) that names stages of
       this clip, data-phase="Registration|Alignment", gets a play button beside its label: it
       plays those stages in the scene, from the start of the first to the start of the stage
       after the last, and stops there. The window is brought into view first if it is not,
       in one jump: nothing scrolls smoothly on this site. */
    function playPart(names) {
      if (!ready) return;
      var from = -1, to = dur, i;
      for (i = 0; i < phases.length; i++) {
        if (names.indexOf(phases[i][1]) < 0) continue;
        if (from < 0) from = phases[i][0];
        to = i + 1 < phases.length ? phases[i + 1][0] : dur;
      }
      if (from < 0) return;
      var box = win.getBoundingClientRect();
      if (box.top < 0 || box.bottom > window.innerHeight) {
        win.scrollIntoView({ block: box.height > window.innerHeight ? 'start' : 'nearest' });
      }
      stop();
      if (viewer.__explode) viewer.__explode.reset();
      idle = false;
      if (viewer.__stage) viewer.__stage.hold();
      t = from;
      until = to >= dur - 1e-3 ? null : to;
      playing = true;
      label();
      show();
      last = window.performance.now();
      raf = window.requestAnimationFrame(tick);
    }
    /* REVIEW_5 K4 (2026-12-12): nothing under the scene leads back to it. Figures and cards no longer play
       stages of the clip and nothing scrolls the page; the line of the stages under Procedure is still text,
       its buttons inert. playPart stays for the scene's own controls. */
    var feature = win.closest ? win.closest('.feature') : null;
    if (feature) {
      Array.prototype.forEach.call(feature.querySelectorAll('.rp-flow button'), function (b) {
        b.tabIndex = -1;
        b.setAttribute('aria-disabled', 'true');
        b.removeAttribute('title');
      });
    }
    void playPart;

    /* the element builds the action of the clip when the model arrives, a moment before or
       after its load event: wait for the duration to be there, then open on the last frame */
    function arm(tries) {
      viewer.animationName = name;
      try { viewer.pause(); } catch (e) { /* not ready */ }
      var d = viewer.duration;
      if (!(d > 0)) {
        if (tries > 0) window.requestAnimationFrame(function () { arm(tries - 1); });
        return;
      }
      if (!frames.length) frames = [[0, 1, 0, 0, 0], [d, 1, 0, 0, 0]];
      /* the rows are in the seconds of the file; the element may round its own end */
      var scale = d / frames[frames.length - 1][0];
      frames.forEach(function (row) { row[0] *= scale; });
      phases.forEach(function (row) { row[0] *= scale; });
      dur = d;
      var c = null;
      try { c = viewer.getBoundingBoxCenter(); } catch (e) { c = null; }
      var end = frames[frames.length - 1];
      shift = c ? [c.x - end[2], c.y - end[3], c.z - end[4]] : [0, 0, 0];
      /* data-home-target: the view at rest is on that target, so the still look of the clip is too (without it the
         camera jumped from the target at rest to the centre of the box at play: 74 mm on the wound patch) */
      var home = (viewer.getAttribute('data-home-target') || '').trim().split(/\s+/).map(function (w) {
        var m = /^(-?[\d.]+(?:e-?\d+)?)(mm|cm|m)?$/i.exec(w);
        return m ? parseFloat(m[1]) * ({ mm: 0.001, cm: 0.01 }[(m[2] || 'm').toLowerCase()] || 1) : NaN;
      });
      if (home.length === 3 && !home.some(isNaN)) shift = [home[0] - end[2], home[1] - end[3], home[2] - end[4]];
      ready = true;
      t = restStart ? 0 : dur;
      show();
    }
    label();
    viewer.addEventListener('load', function () { ready = false; arm(120); });
    if (viewer.loaded) arm(120);
  });
})();

/* ---- 6. THE NAMES (2026-12-10, Federico: «whatever I point at must have a name»). Under
   the pointer the part of the model it is on is named in a small pane beside it, there and
   gone in one frame; on touch a tap selects it (block 9), which names it. The part is the material model-viewer finds
   at that pixel (materialFromPoint), and its name comes from the window's
   <script type="application/json" class="part-names">, in either form: an object
   {"key": "Label"}, where the longest key that is the material's name or its start wins,
   or a list [["key", "Label"], ...], where the first that matches wins. A key with * in it
   is a pattern (* for any run of characters) and must match the whole name. Else the chip of its group
   (grp--GROUP-- or tool--TAGS--GROUP--), else the finish written readably: nothing that can
   be pointed at goes unnamed. A part drawn with no alpha (a chip off, a version not chosen)
   is not named. The raycast runs at most every 90 ms, and never while a button is down. */
(function () {
  /* THE RAY (2026-12-15: a pointer passing over the cutting guide cost 50 to 120 ms a time, a click up to 280). The
     part under a point is found here, for the names and for the selection (block 9), and not by the raycaster of
     the element, which tries every triangle of every mesh the ray crosses, those drawn with no alpha included (six
     million triangles on the guide). Here only what is drawn is tried, nearest box first, and a mesh whose box
     starts behind the nearest hit so far is not tried at all. A large rigid mesh is cut, in the idle time after the
     load, into a grid of cells, each with the box of its own triangles: the ray tries only the triangles of the
     cells it crosses, nearest first. A mesh that bends (skin, morph targets) is read in its pose of now, once for
     each pose, and tried whole. The answer is the same mesh the element would find: a face seen from its back is not hit where its material
     is not drawn from the back. viewer.__ray.hit(x, y, least): client pixels, the least alpha a mesh needs to
     count; { object, distance } or null. */
  var RAY_MIN = 4096;                                   /* triangles: a smaller mesh is tried whole */
  var ACCEL = typeof WeakMap === 'function' ? new WeakMap() : null;
  function sceneOf(viewer) {
    for (var o = viewer; o; o = Object.getPrototypeOf(o)) {
      var s = Object.getOwnPropertySymbols(o);
      for (var i = 0; i < s.length; i++) if (s[i].description === 'scene') return viewer[s[i]];
    }
    return null;
  }
  function rayIdle(fn) {
    if (window.requestIdleCallback) window.requestIdleCallback(fn, { timeout: 2000 });
    else window.setTimeout(fn, 50);
  }
  function rigid(o) {
    var g = o.geometry, p = g && g.attributes && g.attributes.position;
    return !!p && !p.isInterleavedBufferAttribute && p.array instanceof Float32Array && p.itemSize === 3 &&
      !o.isSkinnedMesh && !o.isInstancedMesh && !(g.morphAttributes && g.morphAttributes.position && g.morphAttributes.position.length);
  }
  function triCount(g) { return Math.floor((g.index ? g.index.count : g.attributes.position.count) / 3); }
  /* drawn: visible up its chain, its material neither off nor clearer than least, not scaled to nothing */
  function drawn(o, least) {
    for (var a = o; a; a = a.parent) { if (!a.visible) return false; }
    var m = o.material;
    if (!m || Array.isArray(m) || m.visible === false || m.colorWrite === false) return false;
    if (m.transparent && m.opacity < least) return false;
    return Math.abs(o.matrixWorld.determinant()) > 1e-20;
  }
  /* the ray against a box: where it enters (0 if it starts inside), or Infinity */
  function slab(b, k, ox, oy, oz, ix, iy, iz) {
    var t1 = (b[k] - ox) * ix, t2 = (b[k + 3] - ox) * ix;
    var lo = Math.min(t1, t2), hi = Math.max(t1, t2);
    t1 = (b[k + 1] - oy) * iy; t2 = (b[k + 4] - oy) * iy;
    lo = Math.max(lo, Math.min(t1, t2)); hi = Math.min(hi, Math.max(t1, t2));
    t1 = (b[k + 2] - oz) * iz; t2 = (b[k + 5] - oz) * iz;
    lo = Math.max(lo, Math.min(t1, t2)); hi = Math.min(hi, Math.max(t1, t2));
    if (!(hi >= lo) || hi < 0) return Infinity;
    return lo > 0 ? lo : 0;
  }
  /* one triangle, as three.js tries it (Ray.intersectTriangle): the parameter t along the ray, or Infinity */
  function tri(P, a, b, c, cull, ox, oy, oz, dx, dy, dz) {
    a *= 3; b *= 3; c *= 3;
    var ax = P[a], ay = P[a + 1], az = P[a + 2];
    var e1x = P[b] - ax, e1y = P[b + 1] - ay, e1z = P[b + 2] - az;
    var e2x = P[c] - ax, e2y = P[c + 1] - ay, e2z = P[c + 2] - az;
    var nx = e1y * e2z - e1z * e2y, ny = e1z * e2x - e1x * e2z, nz = e1x * e2y - e1y * e2x;
    var ddn = dx * nx + dy * ny + dz * nz, sign;
    if (ddn > 0) { if (cull) return Infinity; sign = 1; }
    else if (ddn < 0) { sign = -1; ddn = -ddn; }
    else return Infinity;
    var qx = ox - ax, qy = oy - ay, qz = oz - az;
    /* d . (q x e2) */
    var d1 = sign * (dx * (qy * e2z - qz * e2y) + dy * (qz * e2x - qx * e2z) + dz * (qx * e2y - qy * e2x));
    if (d1 < 0) return Infinity;
    /* d . (e1 x q) */
    var d2 = sign * (dx * (e1y * qz - e1z * qy) + dy * (e1z * qx - e1x * qz) + dz * (e1x * qy - e1y * qx));
    if (d2 < 0 || d1 + d2 > ddn) return Infinity;
    var qn = -sign * (qx * nx + qy * ny + qz * nz);
    if (qn < 0) return Infinity;
    return qn / ddn;
  }
  /* the grid of a geometry, built a slice at a time: step(until) returns the grid when it is done */
  function builder(g) {
    var P = g.attributes.position.array, I = g.index ? g.index.array : null, nt = triCount(g);
    if (!g.boundingBox) g.computeBoundingBox();
    var bb = g.boundingBox, G = Math.max(2, Math.min(20, Math.round(Math.pow(nt / 48, 1 / 3))));
    var mx = bb.min.x, my = bb.min.y, mz = bb.min.z;
    var sx = G / ((bb.max.x - mx) || 1e-9), sy = G / ((bb.max.y - my) || 1e-9), sz = G / ((bb.max.z - mz) || 1e-9);
    var NC = G * G * G, cellOf = new Uint16Array(nt), count = new Uint32Array(NC), box = new Float32Array(NC * 6);
    var order = null, start = null, fill = null, stage = 0, k = 0, ver = g.attributes.position.version;
    for (var c = 0; c < NC; c++) { box[6 * c] = box[6 * c + 1] = box[6 * c + 2] = Infinity; box[6 * c + 3] = box[6 * c + 4] = box[6 * c + 5] = -Infinity; }
    function cell(v) { return Math.min(G - 1, Math.max(0, Math.floor(v))); }
    return function (until) {
      var now = window.performance.now.bind(window.performance);
      while (true) {
        if (stage === 0) {
          for (var n = 0; k < nt && n < 8192; k++, n++) {
            var a = I ? I[3 * k] : 3 * k, b = I ? I[3 * k + 1] : 3 * k + 1, cc = I ? I[3 * k + 2] : 3 * k + 2;
            a *= 3; b *= 3; cc *= 3;
            var id = cell(((P[a] + P[b] + P[cc]) / 3 - mx) * sx) +
              G * (cell(((P[a + 1] + P[b + 1] + P[cc + 1]) / 3 - my) * sy) + G * cell(((P[a + 2] + P[b + 2] + P[cc + 2]) / 3 - mz) * sz));
            cellOf[k] = id; count[id]++;
            var q = 6 * id;
            for (var j = 0; j < 3; j++) {
              var v = j === 0 ? a : j === 1 ? b : cc;
              if (P[v] < box[q]) box[q] = P[v];
              if (P[v + 1] < box[q + 1]) box[q + 1] = P[v + 1];
              if (P[v + 2] < box[q + 2]) box[q + 2] = P[v + 2];
              if (P[v] > box[q + 3]) box[q + 3] = P[v];
              if (P[v + 1] > box[q + 4]) box[q + 4] = P[v + 1];
              if (P[v + 2] > box[q + 5]) box[q + 5] = P[v + 2];
            }
          }
          if (k < nt) { if (now() > until) return null; continue; }
          start = new Uint32Array(NC + 1);
          for (c = 0; c < NC; c++) start[c + 1] = start[c] + count[c];
          fill = start.slice(0, NC);
          order = new Uint32Array(nt);
          stage = 1; k = 0;
        } else {
          for (n = 0; k < nt && n < 32768; k++, n++) order[fill[cellOf[k]]++] = k;
          if (k < nt) { if (now() > until) return null; continue; }
          var cells = [];
          for (c = 0; c < NC; c++) if (count[c]) cells.push(c);
          return { cells: cells, start: start, order: order, box: box, I: I, P: P, ver: ver };
        }
      }
    };
  }
  /* the nearest t (below best) of the ray on a rigid geometry, with its grid if there is one */
  function nearest(g, A, cull, flip, ox, oy, oz, dx, dy, dz, best) {
    var P = g.attributes.position.array, I = g.index ? g.index.array : null, t, k, a, b, c;
    function one(k) {
      a = I ? I[3 * k] : 3 * k; b = I ? I[3 * k + 1] : 3 * k + 1; c = I ? I[3 * k + 2] : 3 * k + 2;
      t = flip ? tri(P, c, b, a, cull, ox, oy, oz, dx, dy, dz) : tri(P, a, b, c, cull, ox, oy, oz, dx, dy, dz);
      if (t < best) best = t;
    }
    if (!A) {
      var nt = triCount(g);
      for (k = 0; k < nt; k++) one(k);
      return best;
    }
    var ix = 1 / dx, iy = 1 / dy, iz = 1 / dz, hit = [], i;
    for (i = 0; i < A.cells.length; i++) {
      var e = slab(A.box, 6 * A.cells[i], ox, oy, oz, ix, iy, iz);
      if (e < best) hit.push([e, A.cells[i]]);
    }
    hit.sort(function (p, q) { return p[0] - q[0]; });
    for (i = 0; i < hit.length; i++) {
      if (hit[i][0] >= best) break;
      for (var j = A.start[hit[i][1]], end = A.start[hit[i][1] + 1]; j < end; j++) one(A.order[j]);
    }
    return best;
  }
  /* the vertices of a bending mesh in its pose of now, kept until the pose changes (its bones, its morph weights) */
  var BENT = typeof WeakMap === 'function' ? new WeakMap() : null, VB = null;
  function bent(o) {
    var key = 0, i, a;
    if (o.isSkinnedMesh && o.skeleton && o.skeleton.boneMatrices) { a = o.skeleton.boneMatrices; for (i = 0; i < a.length; i++) key += a[i] * ((i % 97) + 1); }
    if (o.morphTargetInfluences) { a = o.morphTargetInfluences; for (i = 0; i < a.length; i++) key += a[i] * (i + 1) * 1009; }
    var c = BENT && BENT.get(o);
    if (c && c.key === key) return c;
    var n = o.geometry.attributes.position.count, pos = (c && c.pos.length === 3 * n) ? c.pos : new Float32Array(3 * n);
    var box = new Float32Array([Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity]);
    if (!fastBend(o, pos)) {
      if (!VB) VB = new o.position.constructor();
      for (i = 0; i < n; i++) {
        o.getVertexPosition(i, VB);
        pos[3 * i] = VB.x; pos[3 * i + 1] = VB.y; pos[3 * i + 2] = VB.z;
      }
    }
    for (i = 0; i < 3 * n; i += 3) {
      var px = pos[i], py = pos[i + 1], pz = pos[i + 2];
      if (px < box[0]) box[0] = px; if (py < box[1]) box[1] = py; if (pz < box[2]) box[2] = pz;
      if (px > box[3]) box[3] = px; if (py > box[4]) box[4] = py; if (pz > box[5]) box[5] = pz;
    }
    c = { key: key, pos: pos, box: box };
    if (BENT) BENT.set(o, c);
    return c;
  }
  /* the same sums as getVertexPosition (morph targets, then the skin: bindMatrix, the weighted bones, bindMatrixInverse)
     over the arrays at once; false when an attribute is not a plain array (interleaved), and the slow way is taken */
  function plain(a) { return !!a && !a.isInterleavedBufferAttribute && !!a.array; }
  function fastBend(o, out) {
    var g = o.geometry, pa = g.attributes.position, n = pa.count, P = pa.array, i, j, k;
    if (!plain(pa) || pa.itemSize !== 3 || pa.normalized || !(P instanceof Float32Array)) return false;
    var inf = o.morphTargetInfluences, ma = g.morphAttributes && g.morphAttributes.position, base = P;
    if (inf && ma && ma.length) {
      for (j = 0; j < ma.length; j++) if (!plain(ma[j]) || ma[j].itemSize !== 3 || ma[j].normalized || ma[j].count !== n) return false;
      for (i = 0; i < 3 * n; i++) out[i] = P[i];
      for (j = 0; j < ma.length; j++) {
        var w = inf[j];
        if (!w) continue;
        var M = ma[j].array;
        if (g.morphTargetsRelative) for (i = 0; i < 3 * n; i++) out[i] += w * M[i];
        else for (i = 0; i < 3 * n; i++) out[i] += w * (M[i] - P[i]);
      }
      base = out;
    }
    if (!o.isSkinnedMesh) { if (base !== out) for (i = 0; i < 3 * n; i++) out[i] = base[i]; return true; }
    var si = g.attributes.skinIndex, sw = g.attributes.skinWeight, sk = o.skeleton;
    if (!plain(si) || !plain(sw) || si.itemSize !== 4 || sw.itemSize !== 4 || !sk || !sk.bones || !o.bindMatrix) return false;
    var SI = si.array, SW = sw.array, nb = sk.bones.length, D = new Float64Array(16 * nb), T = new o.bindMatrix.constructor();
    /* D_k = bone matrixWorld x boneInverse x bindMatrix: the vertex after the bind, moved by bone k */
    for (k = 0; k < nb; k++) {
      var b = sk.bones[k];
      if (!b) { for (j = 0; j < 16; j++) D[16 * k + j] = 0; continue; }
      T.multiplyMatrices(b.matrixWorld, sk.boneInverses[k]).multiply(o.bindMatrix);
      for (j = 0; j < 16; j++) D[16 * k + j] = T.elements[j];
    }
    var wn = sw.normalized ? (SW instanceof Uint8Array ? 1 / 255 : SW instanceof Uint16Array ? 1 / 65535 : 1) : 1;
    var E = o.bindMatrixInverse.elements;
    for (i = 0; i < n; i++) {
      var x = base[3 * i], y = base[3 * i + 1], z = base[3 * i + 2], sx = 0, sy = 0, sz = 0;
      for (j = 0; j < 4; j++) {
        var wt = SW[4 * i + j] * wn;
        if (wt === 0) continue;
        var q = 16 * SI[4 * i + j];
        sx += wt * (D[q] * x + D[q + 4] * y + D[q + 8] * z + D[q + 12]);
        sy += wt * (D[q + 1] * x + D[q + 5] * y + D[q + 9] * z + D[q + 13]);
        sz += wt * (D[q + 2] * x + D[q + 6] * y + D[q + 10] * z + D[q + 14]);
      }
      out[3 * i] = E[0] * sx + E[4] * sy + E[8] * sz + E[12];
      out[3 * i + 1] = E[1] * sx + E[5] * sy + E[9] * sz + E[13];
      out[3 * i + 2] = E[2] * sx + E[6] * sy + E[10] * sz + E[14];
    }
    return true;
  }
  function bends(o) {
    var p = o.geometry.attributes.position;
    return !rigid(o) && typeof o.getVertexPosition === 'function' && !!p && !p.isInterleavedBufferAttribute && !o.isInstancedMesh;
  }
  function rayFor(viewer) {
    var M = null, V = null, O = null, D = null, Lo = null, Ld = null, BB = new Float32Array(6);
    function hit(x, y, least) {
      var sc = sceneOf(viewer);
      if (!sc || !sc._model || typeof sc.getNDC !== 'function') return null;
      var cam = (typeof sc.getCamera === 'function' && sc.getCamera()) || sc.camera;
      if (!cam) return null;
      var n = sc.getNDC(x, y), nx = n.x, ny = n.y;
      if (!V) { V = cam.position.constructor; M = new cam.matrixWorld.constructor(); O = new V(); D = new V(); Lo = new V(); Ld = new V(); }
      O.setFromMatrixPosition(cam.matrixWorld);
      D.set(nx, ny, 0.5).unproject(cam).sub(O).normalize();
      var cands = [];
      sc._model.traverse(function (o) {
        if (!o.isMesh || !o.geometry || o.userData.noHit || Object.prototype.hasOwnProperty.call(o, 'raycast')) return;
        if (!drawn(o, least)) return;
        var g = o.geometry;
        if (!g.boundingBox) g.computeBoundingBox();
        M.copy(o.matrixWorld).invert();
        Lo.copy(O).applyMatrix4(M);
        Ld.copy(O).add(D).applyMatrix4(M).sub(Lo);     /* not normalised: t stays the distance in the scene */
        var b = g.boundingBox, bp = bends(o) ? bent(o) : null;
        if (bp) BB.set(bp.box);   /* the box of the pose of now, not of the rest pose */
        else { BB[0] = b.min.x; BB[1] = b.min.y; BB[2] = b.min.z; BB[3] = b.max.x; BB[4] = b.max.y; BB[5] = b.max.z; }
        var e = slab(BB, 0, Lo.x, Lo.y, Lo.z, 1 / Ld.x, 1 / Ld.y, 1 / Ld.z);
        if (e < Infinity) cands.push({ o: o, e: e, l: [Lo.x, Lo.y, Lo.z, Ld.x, Ld.y, Ld.z] });
      });
      cands.sort(function (p, q) { return p.e - q.e; });
      var best = Infinity, who = null;
      for (var i = 0; i < cands.length; i++) {
        var c = cands[i], o = c.o, t = Infinity;
        if (c.e >= best) break;
        if (rigid(o)) {
          var g = o.geometry, A = ACCEL && ACCEL.get(g);
          if (A && (A.ver !== g.attributes.position.version || A.I !== (g.index ? g.index.array : null))) { ACCEL.delete(g); A = null; }
          var side = o.material.side;
          t = nearest(g, A || null, side !== 2, side === 1, c.l[0], c.l[1], c.l[2], c.l[3], c.l[4], c.l[5], best);
        } else if (bends(o)) {
          /* a mesh that bends: its vertices where the skin and the morph targets put them, read once for each pose
             (three.js would read each one again for every triangle that holds it), then tried as a rigid one */
          var bp = bent(o).pos;
          t = nearest({ attributes: { position: { array: bp, count: bp.length / 3 } }, index: o.geometry.index },
            null, o.material.side !== 2, o.material.side === 1, c.l[0], c.l[1], c.l[2], c.l[3], c.l[4], c.l[5], best);
        } else {
          /* anything else: the element's raycaster, on that mesh alone */
          try {
            n = sc.getNDC(x, y);
            var h = sc.hitFromPoint(n, o);
            if (h) t = h.distance;
          } catch (err) { t = Infinity; }
        }
        if (t < best) { best = t; who = o; }
      }
      return who ? { object: who, distance: best } : null;
    }
    /* the grids, in the idle time after the load: what is drawn first, a slice of 6 ms at most at a time */
    var runs = 0;
    function prepare() {
      var sc = sceneOf(viewer), me = ++runs;
      if (!sc || !sc._model || !ACCEL) return;
      var todo = [], seen = typeof Set === 'function' ? new Set() : null;
      sc._model.traverse(function (o) {
        if (!o.isMesh || !rigid(o) || triCount(o.geometry) < RAY_MIN || ACCEL.get(o.geometry)) return;
        if (seen) { if (seen.has(o.geometry)) return; seen.add(o.geometry); }
        todo.push([drawn(o, 0.02) ? 0 : 1, o.geometry]);
      });
      todo.sort(function (p, q) { return p[0] - q[0]; });
      var step = null, g = null;
      function slice(dl) {
        if (me !== runs) return;
        var until = window.performance.now() + Math.min(6, dl && dl.timeRemaining ? Math.max(2, dl.timeRemaining()) : 6);
        while (window.performance.now() < until) {
          if (!step) {
            var nx = todo.shift();
            if (!nx) { viewer.__rayReady = true; return; }
            g = nx[1];
            if (ACCEL.get(g)) continue;
            step = builder(g);
          }
          var A = step(until);
          if (A) { ACCEL.set(g, A); step = null; }
        }
        rayIdle(slice);
      }
      rayIdle(slice);
    }
    /* the first hit computes the box of every mesh and reads the meshes that bend: after the load, in idle time */
    function first() {
      var r = viewer.getBoundingClientRect();
      if (r.width && r.height) { try { hit(r.left + r.width / 2, r.top + r.height / 2, 0.02); } catch (e) { /* later */ } }
    }
    viewer.addEventListener('load', function () {
      viewer.__rayReady = false;
      window.setTimeout(function () { rayIdle(first); }, 300);
      window.setTimeout(function () { rayIdle(prepare); }, 1500);
    });
    if (viewer.loaded) window.setTimeout(function () { rayIdle(prepare); }, 1500);
    return { hit: hit };
  }
  function matcher(key) {
    if (key.indexOf('*') < 0) return { test: function (n) { return n.indexOf(key) === 0; } };
    return new RegExp('^' + key.split('*').map(function (x) {
      return x.replace(/[.+?^${}()|[\]\\]/g, '\\$&');
    }).join('.*') + '$', 'i');
  }
  Array.prototype.forEach.call(document.querySelectorAll('.stage'), function (stage) {
    var viewer = stage.querySelector('model-viewer');
    var host = viewer ? viewer.parentNode : null;
    if (!viewer || !host) return;
    var win = (stage.closest && stage.closest('.win')) || stage;
    if (!viewer.__ray) viewer.__ray = rayFor(viewer);
    function build(data) {
      if (!data) return [];
      if (!Array.isArray(data)) {
        data = Object.keys(data).sort(function (a, b) { return b.length - a.length; })
          .map(function (k) { return [k, data[k]]; });
      }
      return data.map(function (r) { return [matcher(String(r[0])), r[1]]; });
    }
    var map = [];
    try { map = build(JSON.parse(win.querySelector('.part-names').textContent)); } catch (e) { map = []; }
    var chips = {};
    Array.prototype.forEach.call(win.querySelectorAll('.mv-part[data-group]'), function (c) {
      chips[c.getAttribute('data-group')] = chipName(c);
    });
    function nameOf(m) {
      var n = (m && m.name) || '', i;
      /* no map in the page: the one of the parts file of the model, when block 7 has read it */
      if (!map.length && viewer.__partNames) map = build(viewer.__partNames);
      for (i = 0; i < map.length; i++) { if (map[i][0].test(n)) return map[i][1]; }
      var p = n.split('--');
      var g = p[0] === 'grp' ? p[1] : (p[0] === 'tool' ? p[2] : null);
      if (g && chips[g]) return chips[g];
      var tail = p[p.length - 1].replace(/^(painted as built|painted)\s*/i, '').replace(/[_\-.]+/g, ' ').trim();
      return tail ? tail.charAt(0).toUpperCase() + tail.slice(1) : '';
    }
    function unseen(m) {
      if (m && m.isMaterial) return !!m.transparent && m.opacity < 0.02;   /* a material of three.js, from block 6's ray */
      try {
        return m.getAlphaMode() === 'BLEND' && m.pbrMetallicRoughness.baseColorFactor[3] < 0.02;
      } catch (e) { return false; }
    }
    var tag = document.createElement('span');
    tag.className = 'mv-name';
    tag.hidden = true;
    tag.setAttribute('aria-hidden', 'true');
    host.appendChild(tag);
    var x = 0, y = 0, cx = 0, cy = 0, timer = 0, last = 0;
    /* the selection (block 9) names its part with the same words */
    viewer.__names = { of: nameOf };
    function hide() { window.clearTimeout(timer); timer = 0; tag.hidden = true; }
    function place() {
      var w = tag.offsetWidth, h = tag.offsetHeight;
      var left = x + 14 + w > host.clientWidth ? x - 14 - w : x + 14;
      var top = y + 18 + h > host.clientHeight ? y - 10 - h : y + 18;
      tag.style.transform = 'translate(' + Math.max(0, left) + 'px,' + Math.max(0, top) + 'px)';
    }
    function pick() {
      timer = 0;
      last = window.performance.now();
      var m = null;
      if (viewer.__ray) {
        try { var h = viewer.__ray.hit(cx, cy, 0.02); m = h ? h.object.material : null; } catch (e) { m = null; }
      } else if (typeof viewer.materialFromPoint === 'function') {
        try { m = viewer.materialFromPoint(cx, cy); } catch (e) { m = null; }  /* client pixels */
      }
      var n = m && !unseen(m) ? nameOf(m) : '';
      if (!n) { tag.hidden = true; return false; }
      tag.textContent = n;
      tag.hidden = false;
      place();
      return true;
    }
    function at(event) {
      var r = viewer.getBoundingClientRect();
      cx = event.clientX;
      cy = event.clientY;
      x = cx - r.left;
      y = cy - r.top;
    }
    viewer.addEventListener('pointermove', function (event) {
      if (event.pointerType === 'touch') return;
      if (event.target !== viewer || event.buttons) { hide(); return; }
      at(event);
      if (!tag.hidden) place();
      if (timer) return;
      timer = window.setTimeout(pick, Math.max(0, 90 - (window.performance.now() - last)));
    });
    viewer.addEventListener('pointerleave', hide);
    /* a press on the model never reaches the listeners of the element (block 1 stops it in
       the capture phase): the hand says when it takes the piece */
    viewer.addEventListener('hand-start', hide);
  });
})();

/* ---- 7. EXPLODE (2026-12-10, Federico: «everything must be explodable, a button to explode
   everything»). Where the model carries an animation named Explode (data-explode names
   another), the toolbar gets one more switch: pressed, the model is taken apart, the clip
   played to its end; pressed again, it is put back, the clip played backwards to its start.
   The procedure clip, if any, is put at its rest pose first and comes back when the model is
   whole; playing it, or moving its cursor, puts the model together at once. The time is
   written here, as for the procedure, and the pins wait while the parts are away. The
   camera keeps the view the page opens on, wider at the end of the clip by data-explode-k,
   or else by what the parts file of the model says (below), or 1. No Explode in the file,
   no button.
   THE PARTS FILE. A model with an Explode clip has MODEL.parts.json beside MODEL.glb
   (data-parts="URL" names another, or asks for one where there is no Explode): its
   part_names, {material prefix: name}, name the parts under the pointer when the page has
   no map of its own (block 6), and explode.box against explode.rest_box, the boxes of the
   exploded and of the assembled pose, gives how much wider the view has to be for the
   parts that fly out to stay in it.
   THE FRAMING (2026-12-10). Where the parts file also has explode.focus_box, the box of the
   parts that move over the whole clip (glb_focus_box.py), the camera goes to them while
   they come apart: the target glides to the middle of that box and the lens closes, or
   the camera backs off, until the box fills the view from the angle the camera stands
   at, with the clip's own time and the smootherstep of its parts; put back, the camera
   glides to the view it had before. Where the parts that move already fill most of the
   view (a close-up of under 1/0.7), the view stays on the whole model and only opens by
   the factor above, so nothing that stands still is cut. A hand that turns, carries or zooms the view stops
   the glide where it is; Reset ends it. With reduced motion the camera jumps. */
(function () {
  var ICON_EXPLODE =
    '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">' +
    '<path d="M12 9V3M9.6 5.4 12 3l2.4 2.4M12 15v6M9.6 18.6 12 21l2.4-2.4M9 12H3M5.4 9.6 3 12l2.4 2.4M15 12h6M18.6 9.6 21 12l-2.4 2.4"/></svg>';
  Array.prototype.forEach.call(document.querySelectorAll('.stage model-viewer'), function (viewer) {
    var win = viewer.closest ? viewer.closest('.win') : null;
    var tools = win ? win.querySelector('.win-tools') : null;
    if (!tools) return;
    var NAME = viewer.getAttribute('data-explode') || 'Explode';
    var clip = viewer.getAttribute('data-clip');
    var K = parseFloat(viewer.getAttribute('data-explode-k')) || 1;
    var fixedK = viewer.hasAttribute('data-explode-k'), partsUrl = '';
    /* the radius of the exploded box seen from the centre of the assembled one, over the
       radius of the assembled one: the camera keeps its target, so this is how much wider */
    function boxK(e) {
      if (!e || !e.box || !e.rest_box) return 0;
      var r0 = 0, r1 = 0, i, c, h;
      for (i = 0; i < 3; i++) {
        c = (e.rest_box[0][i] + e.rest_box[1][i]) / 2;
        h = (e.rest_box[1][i] - e.rest_box[0][i]) / 2;
        r0 += h * h;
        h = Math.max(Math.abs(e.box[0][i] - c), Math.abs(e.box[1][i] - c));
        r1 += h * h;
      }
      return r0 > 0 ? Math.max(1, 1.05 * Math.sqrt(r1 / r0)) : 0;
    }
    function readParts(has) {
      var url = viewer.getAttribute('data-parts');
      if (!url && has) url = (viewer.getAttribute('src') || '').replace(/\.glb(\?.*)?$/i, '.parts.json');
      if (!url || url === partsUrl || !/\.json$/i.test(url) || !window.fetch) return;
      partsUrl = url;
      window.fetch(url).then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
        if (!d) return;
        if (d.part_names) viewer.__partNames = d.part_names;
        var k = boxK(d.explode);
        if (k && !fixedK) K = k;
        var f = d.explode && d.explode.focus_box;
        if (!fixedK && f && f.length === 2) focus = f;
      }).catch(function () { /* no parts file: the chips name the parts */ });
    }
    var button = null, on = false, want = false, t = 0, dur = 0, raf = 0, last = 0;

    /* THE FRAMING: the box of the parts that move, the view the model was whole in, the
       glide in force, and the target and frame factor written last */
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var FILL = 0.84;       /* of the half height and the half width of the view */
    var focus = null, held = null, cam = null, kAt = 1;
    /* parts that already fill most of the view are not worth a close-up that would cut
       what stands still around them: there the view only opens for the parts that fly */
    var CLOSE = 0.7;
    function three() {
      var syms = Object.getOwnPropertySymbols(viewer);
      for (var i = 0; i < syms.length; i++) {
        if (syms[i].description === 'scene') return viewer[syms[i]];
      }
      return null;
    }
    function targetNow() {
      var a = viewer.getAttribute('camera-target');
      var p = (a || '').split(/\s+/).map(parseFloat);
      if (p.length === 3 && !p.some(isNaN)) return p;
      try { var v = viewer.getCameraTarget(); return [v.x, v.y, v.z]; } catch (e) { return [0, 0, 0]; }
    }
    /* the frame factor that fits the box around c, seen from where the camera stands now,
       to FILL of the view: the corners are put in the frame of the camera, the target moved
       to c and the distance kept, and the ratio of the tangents they need to the tangent of
       the lens in force is how much the view has to close or open */
    function fitK(c, k) {
      var sc = three(), lens = sc && sc.getCamera ? sc.getCamera() : null, o = null;
      try { o = viewer.getCameraOrbit(); } catch (e) { o = null; }
      if (!lens || !o || !(lens.fov > 0) || !(o.radius > 0)) return k;
      var a = o.theta - (viewer.turntableRotation || 0), p = o.phi, D = o.radius;
      var sa = Math.sin(a), ca = Math.cos(a), sp = Math.sin(p), cp = Math.cos(p);
      var eye = [c[0] + D * sp * sa, c[1] + D * cp, c[2] + D * sp * ca];
      var fwd = [-sp * sa, -cp, -sp * ca], right = [ca, 0, -sa], up = [-sa * cp, sp, -ca * cp];
      var aspect = lens.aspect > 0 ? lens.aspect : 1, need = 0, i, v, z;
      for (i = 0; i < 8; i++) {
        v = [focus[i & 1][0] - eye[0], focus[(i >> 1) & 1][1] - eye[1], focus[(i >> 2) & 1][2] - eye[2]];
        z = v[0] * fwd[0] + v[1] * fwd[1] + v[2] * fwd[2];
        if (z < D * 0.05) return k;   /* a corner behind the eye: leave the lens alone */
        need = Math.max(need,
          Math.abs(v[0] * up[0] + v[1] * up[1] + v[2] * up[2]) / z,
          Math.abs(v[0] * right[0] + v[2] * right[2]) / (z * aspect));
      }
      return need > 0 ? k * need / FILL / Math.tan(lens.fov * Math.PI / 360) : k;
    }
    function put(c, k, text) {
      if (text === undefined) text = c[0].toFixed(4) + 'm ' + c[1].toFixed(4) + 'm ' + c[2].toFixed(4) + 'm';
      if (text === null) text = viewer.getAttribute('data-home-target');   /* the target at rest, see Reset */
      if (!text) viewer.removeAttribute('camera-target');
      else if (viewer.getAttribute('camera-target') !== text) viewer.setAttribute('camera-target', text);
      /* the stage leaves out a change under 1e-4, so the last hair of a glide would stay:
         one step off first, then the exact factor */
      if (k !== kAt && Math.abs(k - kAt) < 2e-4) viewer.__stage.frame(k * 1.01);
      kAt = k;
      viewer.__stage.frame(k);
      if (typeof viewer.jumpCameraToGoal === 'function') viewer.jumpCameraToGoal();
    }
    /* a glide from the camera as it stands to the box of the parts (apart) or back to the
       view the model was whole in, over the time the clip still has to run */
    function aim() {
      cam = null;
      if (!focus || !held || !viewer.__stage) return;
      var from = { c: targetNow(), k: kAt }, to;
      if (want) {
        var c = [0, 1, 2].map(function (i) { return (focus[0][i] + focus[1][i]) / 2; });
        to = { c: c, k: Math.max(0.02, fitK(c, kAt)) };
        /* the view it was whole in, wider by what the parts file says the exploded box needs */
        if (to.k > CLOSE * held.k) to = { c: held.c, k: held.k * K };
      } else {
        to = { c: held.c, k: held.k, text: held.text };
      }
      cam = { t0: t, t1: want ? dur : 0, from: from, to: to };
      if (reduce) glide();
    }
    function glide() {
      if (!cam) return;
      var q = reduce || cam.t1 === cam.t0 ? 1 : Math.max(0, Math.min(1, (t - cam.t0) / (cam.t1 - cam.t0)));
      var e = q * q * q * (q * (q * 6 - 15) + 10);
      var f = cam.from, g = cam.to;
      if (q >= 1) { put(g.c, g.k, g.text); cam = null; return; }
      put([0, 1, 2].map(function (i) { return f.c[i] + (g.c[i] - f.c[i]) * e; }),
          Math.exp(Math.log(f.k) + (Math.log(g.k) - Math.log(f.k)) * e));
    }
    /* a hand on the view stops the glide where it is: a turn or a carry, a zoom with the
       wheel or the buttons, a render, Reset; a finger that only scrolls the page does not */
    function letGo() { cam = null; }
    viewer.addEventListener('hand-start', letGo);
    viewer.addEventListener('pointerdown', function (event) {
      if (event.pointerType !== 'touch') letGo();
    }, true);
    viewer.addEventListener('wheel', function (event) { if (event.ctrlKey) letGo(); }, true);
    function fromTools(event) {
      var b = event.target && event.target.closest ? event.target.closest('button, .shots li') : null;
      if (b && b !== button) letGo();
    }
    win.addEventListener('pointerdown', function (event) {
      if (event.target && event.target.closest && event.target.closest('.win-tools, .shots')) fromTools(event);
    }, true);
    win.addEventListener('keydown', function (event) {
      if ((event.key === 'Enter' || event.key === ' ') && event.target && event.target.closest &&
          event.target.closest('.win-tools, .shots')) fromTools(event);
    }, true);
    viewer.addEventListener('stage-reset', function () {
      cam = null;
      if (!on || !held) return;
      /* Reset is the view the model was whole in, with the model still apart: the block of
         the clip has written its own target already, a model without a clip gets it here */
      if (!clip) put(held.c, held.k, held.text);
      kAt = held.k;
    });

    function label() {
      if (!button) return;
      var text = want ? 'Put the model back together' : 'Explode the model';
      button.setAttribute('aria-pressed', want ? 'true' : 'false');
      button.setAttribute('aria-label', text);
      button.title = text;
    }
    function apart(yes) {
      viewer.classList.toggle('is-apart', yes);
      win.classList.toggle('is-apart', yes);
      if (yes && viewer.__hs) viewer.__hs.select(-1);
      if (!yes) viewer.dispatchEvent(new CustomEvent('hs-refresh'));
    }
    function enter() {
      if (viewer.__clip) viewer.__clip.assemble();
      try { viewer.animationCrossfadeDuration = 0; } catch (e) { /* older element */ }
      viewer.animationName = NAME;
      try { viewer.pause(); } catch (e) { /* not ready */ }
      t = 0;
      on = true;
      if (viewer.__stage) viewer.__stage.hold();
      /* the view the model is whole in, which the camera comes back to */
      kAt = viewer.__frame && viewer.__frame.k > 0 ? viewer.__frame.k : 1;
      held = { text: viewer.getAttribute('camera-target'), c: targetNow(), k: kAt };
      cam = null;
      apart(true);
    }
    function leave() {
      if (raf) window.cancelAnimationFrame(raf);
      raf = 0;
      on = false;
      want = false;
      t = 0;
      /* whole again: the camera stands where it stood before, whatever stopped the glide */
      cam = null;
      if (focus && held && viewer.__stage) put(held.c, held.k, held.text);
      held = null;
      if (clip) {
        viewer.animationName = clip;
        try { viewer.pause(); } catch (e) { /* not ready */ }
        if (viewer.__clip) viewer.__clip.assemble();
        /* the element takes the clip back in on its next update, at the clip's first frame:
           the rest pose is written once more when it has */
        (viewer.updateComplete || Promise.resolve()).then(function () {
          if (!on && viewer.__clip && viewer.animationName === clip) viewer.__clip.assemble();
        });
      } else {
        viewer.currentTime = 0;
        if (viewer.__stage) viewer.__stage.frame(1);
      }
      apart(false);
      label();
    }
    function tick(now) {
      var step = Math.min(0.1, (now - last) / 1000);
      last = now;
      t = Math.max(0, Math.min(dur, t + (want ? step : -step)));
      viewer.currentTime = Math.max(0, Math.min(t, dur - 1e-3));
      if (focus) glide();
      else if (viewer.__stage) viewer.__stage.frame(1 + (K - 1) * (dur > 0 ? t / dur : 0));
      if (want && t >= dur) { raf = 0; return; }
      if (!want && t <= 0) { raf = 0; leave(); return; }
      raf = window.requestAnimationFrame(tick);
    }
    function go() {
      dur = viewer.duration || 0;
      if (!(dur > 0)) { leave(); return; }
      aim();
      if (!raf) { last = window.performance.now(); raf = window.requestAnimationFrame(tick); }
    }
    function toggle() {
      want = !want;
      label();
      /* the element takes a new animation in on its next update: its length is read then */
      if (!on) { enter(); (viewer.updateComplete || Promise.resolve()).then(go); return; }
      go();
    }
    viewer.__explode = { reset: function () { if (on) leave(); } };

    function arm(tries) {
      var list = viewer.availableAnimations || [];
      if (!list.length && tries > 0) { window.requestAnimationFrame(function () { arm(tries - 1); }); return; }
      var has = list.indexOf(NAME) >= 0;
      readParts(has);
      if (has && !button) {
        button = document.createElement('button');
        button.type = 'button';
        button.className = 'ct mv-explode';
        button.innerHTML = ICON_EXPLODE;
        button.addEventListener('click', toggle);
        label();
        var set = tools.querySelector('.ct-set');
        if (set) set.appendChild(button); else tools.appendChild(button);
      } else if (!has && button) {
        if (on) leave();
        button.parentNode.removeChild(button);
        button = null;
      }
    }
    viewer.addEventListener('load', function () { on = false; want = false; arm(120); });
    if (viewer.loaded) arm(120);
  });
})();

/* ---- 5. THE READING. The rail of the stages fills as the block is scrolled, and the stage
   nearest the middle of the screen is the one lit, in the list and in the line of names
   above it. That line is a display, not a control: the same names are the headings a few
   pixels below. Without JavaScript the rail is a plain line and every stage reads the same. */
(function () {
  /* one closure per featured block, so two on one page never share a state */
  Array.prototype.forEach.call(document.querySelectorAll('.feature'), function (feature) {
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var steps = Array.prototype.slice.call(feature.querySelectorAll('.step'));
    var wrap = feature.querySelector('.steps-wrap');
    if (!steps.length || !wrap) return;
    var names = Array.prototype.slice.call(feature.querySelectorAll('.phases span[data-flow]'));
    if (reduce) wrap.style.setProperty('--p', '1');
    var waiting = false;

    function update() {
      waiting = false;
      var mid = window.innerHeight / 2;
      var first = steps[0].getBoundingClientRect();
      var last = steps[steps.length - 1].getBoundingClientRect();
      var span = last.bottom - first.top;
      if (!reduce && span > 0) {
        var p = Math.max(0, Math.min(1, (mid - first.top) / span));
        wrap.style.setProperty('--p', p.toFixed(3));
      }
      var box = feature.getBoundingClientRect();
      var onScreen = box.bottom > 0 && box.top < window.innerHeight;
      var best = null, bestGap = Infinity;
      steps.forEach(function (el) {
        var r = el.getBoundingClientRect();
        var gap = Math.abs((r.top + r.bottom) / 2 - mid);
        if (gap < bestGap) { bestGap = gap; best = el; }
      });
      var key = onScreen && best ? best.getAttribute('data-flow') : null;
      steps.forEach(function (el) { el.classList.toggle('is-active', onScreen && el === best); });
      names.forEach(function (g) { g.classList.toggle('on', g.getAttribute('data-flow') === key); });
    }

    function ask() {
      if (waiting) return;
      waiting = true;
      window.requestAnimationFrame(update);
    }

    window.addEventListener('scroll', ask, { passive: true });
    window.addEventListener('resize', ask);
    window.addEventListener('load', ask);
    update();
  });
})();

/* ---- 8. FACING THE VIEW (Federico, 2026-12-10: the numbers on the face, on the tracked markers
   and on the artifact "must turn with me"). A node of the model whose name starts with "bb--"
   always faces the camera: on every frame drawn its rotation is set so that its local axes are
   those of the camera, about its own origin. A number or a badge modelled flat in its local XY
   plane, read with +Y up and seen from +Z, is then always read straight, wherever the visitor
   turns the model; its place and its size stay those of the file, so a clip can still move it
   and switch it with its scale. The scene graph API of model-viewer has no hook for this: the
   block reaches the three.js scene behind the element and sets the rotation in onBeforeRender
   of each mesh under such a node, just before the mesh is drawn. Once per node and per render
   (2026-12-11: on the artifact it was done again for every mesh of a label, each time walking
   up to the root, 3 ms of every frame): the first mesh of the node to be drawn turns it, the
   others find it turned. The rotations of the parent and of the camera are read from their
   world matrices, which the render has just brought up to date (or a hook that moved the
   parent since, as the turning lines of the artifact do). */
(function () {
  function sceneOf(viewer) {
    var syms = Object.getOwnPropertySymbols(viewer);
    for (var i = 0; i < syms.length; i++) {
      if (syms[i].description === 'scene') return viewer[syms[i]];
    }
    return null;
  }

  function arm(viewer) {
    var scene = sceneOf(viewer);
    if (!scene || typeof scene.traverse !== 'function') return;
    var nodes = [];
    scene.traverse(function (o) {
      if (o.name && o.name.indexOf('bb--') === 0 && !o.userData.facing) nodes.push(o);
    });
    nodes.forEach(function (node) {
      node.userData.facing = true;
      var Q = node.quaternion.constructor, V = node.position.constructor;
      var qParent = new Q(), qCam = new Q(), p = new V(), s = new V(), done = -1, by = null;
      function face(renderer, sc, camera) {
        var stamp = renderer && renderer.info ? renderer.info.render.frame : -2;
        if (stamp === done && camera === by && stamp !== -2) return;
        done = stamp;
        by = camera;
        if (node.parent) node.parent.matrixWorld.decompose(p, qParent, s);
        else qParent.identity();
        camera.matrixWorld.decompose(p, qCam, s);
        node.quaternion.copy(qParent.invert().multiply(qCam));
        node.updateMatrixWorld(true);
      }
      node.traverse(function (m) {
        if (m.isMesh) m.onBeforeRender = face;
      });
    });
  }

  Array.prototype.forEach.call(document.querySelectorAll('model-viewer'), function (viewer) {
    viewer.addEventListener('load', function () { arm(viewer); });
    if (viewer.loaded) arm(viewer);
  });
})();

/* ---- 9. THE SELECTION (2026-12-10, Federico: «everywhere, in every 3D, the main elements
   must be selectable with a very pleasant effect, and if I select an element it stays
   selected»). A click on the model (block 1 tells a click from a turn), a tap, or a chip
   (block 2) selects an element; it stays selected until another is chosen, the same one or
   the empty background is clicked again, or Escape is pressed. Two quick clicks on an
   element bring it to the middle of the view, eased over FOCUS ms (at once when the visitor
   asks for reduced motion); on the empty background they are Reset. A turn goes round the
   element selected (block 1 asks centre()).
   THE ELEMENTS are the groups the page already knows: a material named grp--GROUP--... or
   tool--TAGS--GROUP--... belongs to GROUP, the group of a chip; tool--SLUG--... (the pointers
   of the platform) to its tool. A model without groups is cut into the components of its
   assembly: the children of the first node of the file that holds more than one piece,
   which on a CAD export are the parts and the subassemblies. The part under the pointer is
   found by the raycaster of the element (its scene, as block 8 reaches it), skipping what is
   drawn with no alpha or scaled to nothing, so a hidden part is never picked through.
   THE LIGHT. The selected element is drawn a second time over itself, the same geometry
   with a glow material: the accent of the site, faint over the whole surface and stronger
   where the surface turns away from the eye, screened over what is there (a light part
   takes less of it than a dark one, and nothing burns out). It is a light on the
   part and not a paint, so its colours, metals and textures still read through, and its
   outline glows without a line being drawn. The copies are children of the meshes (a
   skinned mesh is bound to the same skeleton, a morph shares its weights), so they follow a
   clip, an explode and the switches of a clip; they take the alpha of the material they
   cover each frame, so a part hidden by a chip stops glowing with it. Nothing of the model
   is written: no material, no colour, no alpha (model-tone.js, the chips and the pointers
   keep the only originals there are), and letting go is taking the copies away. The glow
   comes and goes in FADE ms, a colour change of the site.
   THE NAME of the element stands in the top left corner of the model, in the pane of the
   names under the pointer (block 6), on the fill of what is current, and is read out. */
(function () {
  var FADE = 120;      /* ms: the glow comes and goes as every colour change of the site */
  var FOCUS = 250;     /* ms: two clicks bring the element to the middle */
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var FRAG = [
    'uniform vec3 pickGlow;',
    'uniform float pickLevel;',
    'uniform float opacity;',
    'varying vec3 vViewPosition;',
    '#ifndef FLAT_SHADED',
    'varying vec3 vNormal;',
    '#endif',
    '#include <common>',
    '#include <logdepthbuf_pars_fragment>',
    '#include <clipping_planes_pars_fragment>',
    'void main() {',
    '  #include <clipping_planes_fragment>',
    '  #include <logdepthbuf_fragment>',
    '  #ifdef FLAT_SHADED',
    '  vec3 n = normalize(cross(dFdx(vViewPosition), dFdy(vViewPosition)));',
    '  #else',
    '  vec3 n = normalize(vNormal);',
    '  #endif',
    '  float f = 1.0 - abs(dot(n, normalize(vViewPosition)));',
    /* a faint tint over the whole part, the light gathering where it turns away from the eye */
    '  float g = 0.12 + 0.85 * pow(f, 4.0);',
    '  gl_FragColor = vec4(pickGlow, g * pickLevel * opacity);',
    '}'
  ].join('\n');

  function internal(viewer, name) {
    var syms = Object.getOwnPropertySymbols(viewer);
    for (var i = 0; i < syms.length; i++) {
      if (syms[i].description === name) return viewer[syms[i]];
    }
    return null;
  }
  function accent() {
    var v = window.getComputedStyle(document.documentElement).getPropertyValue('--accent');
    var m = /#([0-9a-f]{6})/i.exec(v || '');
    var n = m ? parseInt(m[1], 16) : 0x3fbfb0;
    return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255];
  }
  function noop() { /* the copies are never hit */ }

  /* a mesh that is drawn: visible up its chain, its material neither off nor fully clear, and
     not scaled to nothing (the switches of a clip) */
  function shown(mesh, least) {
    for (var o = mesh; o; o = o.parent) { if (!o.visible) return false; }
    var m = mesh.material;
    if (!m || Array.isArray(m) || m.visible === false) return false;
    if (m.transparent && m.opacity < (least || 0.02)) return false;
    return Math.abs(mesh.matrixWorld.determinant()) > 1e-20;
  }

  /* the group of a material, or null */
  function groupKey(mesh) {
    var p = ((mesh.material && mesh.material.name) || '').split('--');
    if (p[0] === 'grp' && p.length > 2 && p[1]) return 'grp:' + p[1];
    if (p[0] === 'tool' && p.length > 3 && p[2]) return 'grp:' + p[2];
    if (p[0] === 'tool' && p.length > 2 && p[1]) return 'tool:' + p[1];
    return null;
  }

  function selectable(viewer) {
    var win = (viewer.closest && viewer.closest('.win')) || null;
    var chips = win ? Array.prototype.slice.call(win.querySelectorAll('.mv-part[data-group]')) : [];
    var host = viewer.parentNode;
    var label = document.createElement('span');
    label.className = 'mv-name mv-pick';
    label.hidden = true;
    label.setAttribute('aria-live', 'polite');
    host.appendChild(label);

    var U = { pickGlow: { value: new Float32Array(accent()) }, pickLevel: { value: 0 } };
    var glows = typeof WeakMap === 'function' ? new WeakMap() : null;
    var current = null;   /* { key, label, members: [mesh], copies: [mesh] } */
    var fading = 0, focusing = 0;

    function scene() { return internal(viewer, 'scene'); }
    function redraw() { var sc = scene(); if (sc && sc.queueRender) sc.queueRender(); }

    function compile(shader) {
      shader.uniforms.pickGlow = U.pickGlow;
      shader.uniforms.pickLevel = U.pickLevel;
      shader.fragmentShader = FRAG;
    }
    /* the glow needs the varyings of a lit material: an unlit one borrows the class of a lit
       material of the same scene */
    var Lit = null;
    function litClass(orig) {
      if (orig.isMeshStandardMaterial) return orig.constructor;
      if (!Lit) {
        var sc = scene();
        if (sc && sc._model) sc._model.traverse(function (o) {
          if (!Lit && o.isMesh && o.material && o.material.isMeshStandardMaterial) Lit = o.material.constructor;
        });
      }
      return Lit;
    }
    function glowOf(orig) {
      var g = glows && glows.get(orig);
      if (g) return g;
      var C = litClass(orig);
      if (!C) return null;
      g = new C();
      g.flatShading = !!orig.flatShading;
      g.name = 'selection glow';
      g.transparent = true;
      g.depthWrite = false;
      /* screen: 1 - (1 - glow) (1 - surface). A dark part takes the light whole, a light one
         takes less of it and never burns out (THREE.CustomBlending, AddEquation, the colour
         factors OneMinusDstColor and One, the alpha of the canvas left as it is) */
      g.blending = 2;              /* THREE.AdditiveBlending */
      g.polygonOffset = true;      /* drawn on its own surface, never behind it */
      g.polygonOffsetFactor = -1;
      g.polygonOffsetUnits = -4;
      g.side = orig.side;
      g.toneMapped = false;
      g.fog = false;
      g.onBeforeCompile = compile;
      if (glows) glows.set(orig, g);
      return g;
    }
    /* block 16 compiles the glow ahead, in idle time, for each kind of mesh: the first selection of a skinned part
       cost a frame of 70 to 80 ms */
    viewer.__glowOf = function (mesh) {
      var m = mesh && mesh.material;
      return m && !Array.isArray(m) && mesh.isMesh ? glowOf(m) : null;
    };
    function copy(mesh) {
      var orig = mesh.material;
      if (!orig || Array.isArray(orig)) return null;
      var g = glowOf(orig);
      if (!g) return null;
      var c = new mesh.constructor(mesh.geometry, g);
      if (mesh.isSkinnedMesh && mesh.skeleton) {
        c.bindMode = mesh.bindMode;
        c.bind(mesh.skeleton, mesh.bindMatrix);
      }
      if (mesh.morphTargetInfluences) {
        c.morphTargetInfluences = mesh.morphTargetInfluences;
        c.morphTargetDictionary = mesh.morphTargetDictionary;
      }
      c.userData.noHit = true;
      c.raycast = noop;
      c.castShadow = c.receiveShadow = false;
      c.frustumCulled = mesh.frustumCulled;
      c.renderOrder = mesh.renderOrder + 1;
      c.onBeforeRender = function () {
        /* block 8 turns some meshes to face the camera just before they are drawn */
        mesh.onBeforeRender.apply(mesh, arguments);
        /* a part fading out takes its light with it; a part drawn half clear keeps it */
        var a = orig.visible === false ? 0 : (orig.transparent ? Math.min(1, orig.opacity / 0.25) : 1);
        g.opacity = a * a * (3 - 2 * a);
      };
      mesh.add(c);
      return c;
    }

    /* the component of an assembly a mesh belongs to: below the first node that holds more
       than one piece; the whole model when it is one piece */
    var full = typeof WeakMap === 'function' ? new WeakMap() : null;
    function holds(o) {
      if (o.isMesh) return true;
      if (full && full.has(o)) return full.get(o);
      var yes = o.children.some(holds);
      if (full) full.set(o, yes);
      return yes;
    }
    function component(mesh, root) {
      var chain = [], o;
      for (o = mesh; o && o !== root; o = o.parent) chain.unshift(o);
      if (o !== root) return null;
      var node = root;
      for (var i = 0; i < chain.length; i++) {
        if (node.children.filter(holds).length > 1) return chain[i];
        node = chain[i];
      }
      return mesh;
    }
    function keyOf(mesh, root) {
      var k = groupKey(mesh);
      if (k) return k;
      var c = component(mesh, root);
      return c ? 'node:' + c.uuid : null;
    }
    function membersOf(key) {
      var sc = scene(), out = [];
      if (!sc || !sc._model) return out;
      if (key.lastIndexOf('node:', 0) === 0) {
        var node = null, id = key.slice(5);
        sc._model.traverse(function (o) { if (o.uuid === id) node = o; });
        if (node) node.traverse(function (o) { if (o.isMesh && !o.userData.noHit) out.push(o); });
        return out;
      }
      sc._model.traverse(function (o) {
        if (o.isMesh && !o.userData.noHit && groupKey(o) === key) out.push(o);
      });
      return out;
    }

    /* the name: the chip of the group, else the names of the page or of the parts file for
       the group, else the part clicked as block 6 names it, else the name of the component */
    function nameFor(key, mesh) {
      var names = viewer.__names, n = '';
      if (key.lastIndexOf('grp:', 0) === 0) {
        var g = key.slice(4);
        chips.forEach(function (c) {
          if (!n && c.getAttribute('data-group') === g) n = chipName(c);
        });
        if (!n && names) n = names.of({ name: 'grp--' + g + '--' });
      } else if (key.lastIndexOf('tool:', 0) === 0) {
        if (names) n = names.of({ name: 'tool--' + key.slice(5) + '--' });
      } else {
        var sc = scene(), node = null, id = key.slice(5);
        if (sc && sc._model) sc._model.traverse(function (o) { if (o.uuid === id) node = o; });
        if (node) {
          /* the name the CAD gave the component, less its instance counter and the extension
             the exporter glued on; a name the exporter made up (Mesh 0, Object 3) is no name */
          n = node.name.replace(/[_ ]?(SLD(PRT|ASM)|stl|step|stp|obj|igs|iges)$/i, '')
                       .replace(/-\d+(_\d+)?$/, '').replace(/_\d+$/, '')
                       .replace(/_/g, ' ').replace(/\s+/g, ' ').trim();
          if (/^(mesh|object|node|body|solid|part|group|scene)?\s*[\d\s]*$/i.test(n)) n = '';
          if (n) n = n.charAt(0).toUpperCase() + n.slice(1);
        }
      }
      if (!n && mesh && names) n = names.of(mesh.material);
      return n;
    }

    /* where the element stands, the centre of its box, in the frame camera-target is
       written in (the Target node of the element's scene), as it is drawn now */
    function centre() {
      var sc = scene();
      if (!current || !sc || !sc.target) return null;
      sc.target.updateWorldMatrix(true, false);
      var inv = sc.target.matrixWorld.clone().invert(), M = inv.clone();
      var v = sc.target.position.clone();
      var lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity], any = false;
      current.members.forEach(function (mesh) {
        mesh.updateWorldMatrix(true, false);
        if (!shown(mesh)) return;
        var b;
        if (mesh.isSkinnedMesh && mesh.computeBoundingBox) { mesh.computeBoundingBox(); b = mesh.boundingBox; }
        else { if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox(); b = mesh.geometry.boundingBox; }
        if (!b) return;
        M.multiplyMatrices(inv, mesh.matrixWorld);
        for (var i = 0; i < 8; i++) {
          v.set(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z).applyMatrix4(M);
          lo[0] = Math.min(lo[0], v.x); lo[1] = Math.min(lo[1], v.y); lo[2] = Math.min(lo[2], v.z);
          hi[0] = Math.max(hi[0], v.x); hi[1] = Math.max(hi[1], v.y); hi[2] = Math.max(hi[2], v.z);
        }
        any = true;
      });
      return any ? [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2] : null;
    }

    /* the mesh under a point of the screen, client pixels. What is drawn half clear or less
       (a beam, a hologram laid over the real piece) is looked through first: it is picked
       only when nothing solid is behind it */
    function hitAt(x, y) {
      var sc = scene();
      if (!sc || !sc._model || typeof sc.hitFromPoint !== 'function') return null;
      sc._model.updateWorldMatrix(true, true);
      /* block 6 finds it: only what is drawn, the large meshes through their grids */
      if (viewer.__ray) {
        var h = viewer.__ray.hit(x, y, 0.5) || viewer.__ray.hit(x, y, 0.02);
        return h && h.object && h.object.isMesh ? h.object : null;
      }
      function pass(least) {
        var off = [], hit = null;
        sc._model.traverse(function (o) {
          if (o.isMesh && !o.userData.noHit && !shown(o, least)) { o.userData.noHit = true; off.push(o); }
        });
        try { hit = sc.hitFromPoint(sc.getNDC(x, y), sc._model); } catch (e) { hit = null; }
        off.forEach(function (o) { delete o.userData.noHit; });
        return hit && hit.object && hit.object.isMesh ? hit.object : null;
      }
      return pass(0.5) || pass(0.02);
    }

    function fade(to, done) {
      window.cancelAnimationFrame(fading);
      var from = U.pickLevel.value, t0 = window.performance.now();
      function step(now) {
        var f = Math.min(1, (now - t0) / FADE);
        U.pickLevel.value = from + (to - from) * (1 - (1 - f) * (1 - f));
        redraw();
        if (f < 1) { fading = window.requestAnimationFrame(step); return; }
        fading = 0;
        if (done) done();
      }
      fading = window.requestAnimationFrame(step);
    }
    function drop(sel) {
      if (!sel) return;
      sel.copies.forEach(function (c) { if (c.parent) c.parent.remove(c); });
      sel.copies = [];
      redraw();
    }
    function show() {
      var key = current ? current.key : null;
      chips.forEach(function (c) {
        if (key === 'grp:' + c.getAttribute('data-group')) c.setAttribute('aria-current', 'true');
        else c.removeAttribute('aria-current');
      });
      label.textContent = current ? current.label : '';
      label.hidden = !current || !current.label;
      viewer.dispatchEvent(new CustomEvent('pick-change'));
    }

    function select(key, mesh) {
      if (current && key === current.key) return;
      var old = current;
      window.cancelAnimationFrame(fading);
      fading = 0;
      current = null;
      if (!key) {
        if (old) fade(0, function () { drop(old); });
        show();
        return;
      }
      drop(old);
      var members = membersOf(key);
      if (!members.length) { show(); return; }
      current = { key: key, members: members, copies: [], label: nameFor(key, mesh || members[0]) };
      members.forEach(function (m) { var c = copy(m); if (c) current.copies.push(c); });
      U.pickLevel.value = 0;
      fade(1);
      show();
    }

    /* two clicks on an element: its centre comes to the middle of the view, the camera keeping
       its angles and its distance */
    function focus() {
      var to = centre();
      if (!to) return;
      window.cancelAnimationFrame(focusing);
      var p = (viewer.getAttribute('camera-target') || '').split(/\s+/).map(parseFloat);
      var from = p.length === 3 && !p.some(isNaN) ? p : null;
      if (!from) {
        var t = viewer.getCameraTarget ? viewer.getCameraTarget() : null;
        from = t ? [t.x, t.y, t.z] : to;
      }
      var t0 = window.performance.now();
      function write(f) {
        viewer.setAttribute('camera-target', [0, 1, 2].map(function (i) {
          return (from[i] + (to[i] - from[i]) * f).toFixed(5) + 'm';
        }).join(' '));
        if (typeof viewer.jumpCameraToGoal === 'function') viewer.jumpCameraToGoal();
      }
      if (reduce) { write(1); return; }
      function step(now) {
        var f = Math.min(1, (now - t0) / FOCUS);
        write(f < 0.5 ? 4 * f * f * f : 1 - Math.pow(-2 * f + 2, 3) / 2);
        focusing = f < 1 ? window.requestAnimationFrame(step) : 0;
      }
      focusing = window.requestAnimationFrame(step);
    }
    /* a hand on the piece stops a glide to the middle where it is */
    viewer.addEventListener('hand-start', function () {
      window.cancelAnimationFrame(focusing);
      focusing = 0;
    });

    viewer.__pick = {
      click: function (x, y, double) {
        var sc = scene();
        var mesh = hitAt(x, y);
        var key = mesh && sc ? keyOf(mesh, sc._model) : null;
        if (double) {
          if (key) { select(key, mesh); focus(); }
          else if (viewer.__stage && viewer.__stage.home) viewer.__stage.home();
          return;
        }
        select(key && current && key === current.key ? null : key, mesh);
      },
      toggle: function (key) { select(current && current.key === key ? null : key); },
      select: function (key) { select(key); },
      key: function () { return current ? current.key : null; },
      centre: centre,
      /* the mesh under a point, hidden parts looked through (block 11 asks) */
      hit: function (x, y) { return hitAt(x, y); }
    };

    /* Escape lets go of the element of a model in view, and of nothing else: in a window it
       is spent on that, and the window stays open */
    document.addEventListener('keydown', function (event) {
      if (event.key !== 'Escape' || !current || event.defaultPrevented) return;
      if (!viewer.isConnected || !viewer.getClientRects().length) return;
      event.preventDefault();
      select(null);
    });
    /* a new model is a new scene: whatever was selected went with the old one */
    viewer.addEventListener('load', function () {
      window.cancelAnimationFrame(fading);
      fading = 0;
      current = null;
      U.pickLevel.value = 0;
      show();
    });
  }

  Array.prototype.forEach.call(document.querySelectorAll('.stage model-viewer'), selectable);
})();

/* ---- 10. THE LIVE COORDINATES (2026-12-10, Federico: wherever something is tracked, its
   coordinates as they change, in the frame of the system that tracks it). A window whose
   model plays a clip (block 4) can carry
       <script type="application/json" class="clip-tracks">
         {"axes": [[1,0,0],[0,0,1],[0,-1,0]], "digits": 1,
          "groups": [{"system": "stereo pair", "frame": NODE, "on": NODE,
                      "spans": [[t0, t1], ...],
                      "points": [{"node": NODE, "name": "1", "at": [x, y, z]}, ...]}, ...]}
       </script>
   written by drafts/research/tools/glb_clip_tracks.py, which checks every name against the
   glb and samples the clip for the ranges (its header has the format in full). A group is
   live while the time of the clip is inside one of its spans (seconds; "spans": null is the
   whole clip) and its "on" node is
   drawn (scaled above nothing and its material not cleared by a chip: the beam, or the
   frame of a tracked marker, so a choice that hides the tracker hides its figures). Each
   point is a node of the model, plus "at" (metres, in the node's own axes): a sphere centre,
   a tool tip, the centre of an ArUco; a point whose node is not drawn is not shown either.
   The figures are computed here at every frame from the scene behind the element (block 8
   reaches it): the point in the axes of the "frame" node, turned by "axes" (rows: the
   displayed x, y, z from the glTF axes of the node; the default makes a frame built as a
   camera, x right, y up and looking along -z, read x right, y down, z forward, the way a
   vision system reports), in whole millimetres ("digits" is kept in the format and no
   longer read: 2026-12-11, Federico, «molti meno decimali»). So they are the scene's own,
   not a sampled copy.
   THE CALLOUTS (2026-12-11, Federico: «molto più ordinato e meno invasivo, molto più
   raggruppato», each tied to its own marker and moving with it): a dot of the accent on
   every point; the points of a group that lie together (within "cluster" metres of each
   other, 0.09 when the format leaves it out: the four spheres of a marker, not the tip of
   the tool they ride on) share one callout, a thin vertical leader, then a horizontal shelf, from the dot nearest the
   way it goes, then a short horizontal shelf with the rows above it, one per point, the name
   and x, y, z, no panel (an outline of the page colour keeps them legible on a face); once, at the foot of the stage, the system and the unit. A callout
   takes one of 24 places round its points (four diagonals, six lengths), the cheapest:
   never over a marker (the marker of a point is every drawn mesh of marker size, a radius
   of 60 mm at most, whose box holds the point: the pattern of an ArUco, a sphere, a board,
   not the tool or the face it sits on), a dot, another callout or its leader, never out of
   the stage, then, as far as it can, over no other small thing near the points (a ball, a
   screw), then the place it had, the shorter leader and the outer side of the scene. It
   moves with its points in every frame; a change of place takes 240 ms, a slide along the
   leader or, to another side, a fade out and in (a slide across would pass over the marker),
   and none follows another before it is over. Text sizes
   are read once, when a callout first shows and after a resize, never in a frame. Nothing is
   drawn while the clip is idle (put together, not played) or another animation (Explode) is
   in, or away from the spans, nor without the scene symbol. */
(function () {
  var CSS =
    '.trk-layer{position:absolute;pointer-events:none;overflow:hidden;z-index:2}' +
    '.trk-layer svg{position:absolute;left:0;top:0;width:100%;height:100%;overflow:visible}' +
    '.trk-layer path{fill:none;stroke:var(--text-3,#A0A0AA);stroke-width:1;stroke-opacity:.75}' +
    '.trk-layer path.trk-u{stroke:var(--surface-0,#0D0D0F);stroke-width:3;stroke-opacity:.5}' +
    '.trk-layer circle{fill:var(--accent,#3FBFB0);stroke:var(--surface-0,#0D0D0F);stroke-width:1;stroke-opacity:.6}' +
    '.trk-call{position:absolute;left:0;top:0;color:var(--text-2,#C8C8D0);' +
    'font:500 10px/12px var(--font-mono,ui-monospace,Consolas,monospace);font-variant-numeric:tabular-nums;' +
    'white-space:pre;--trk-h:var(--surface-0,#0D0D0F);text-shadow:-1px 0 var(--trk-h),1px 0 var(--trk-h),0 -1px var(--trk-h),' +
    '0 1px var(--trk-h),-1px -1px 1px var(--trk-h),1px 1px 1px var(--trk-h),0 0 3px var(--trk-h)}' +
    '.trk-call b{font-weight:600;color:var(--accent-text,#3FBFB0)}' +
    '.trk-cap{position:absolute;left:8px;bottom:6px;font:500 10px/1.2 var(--font,inherit);color:var(--text-3,#A0A0AA)}' +
    '@media (max-width:599px){.trk-call{font-size:9px;line-height:11px}.trk-cap{font-size:9px}}';
  var styled = false;
  function style() {
    if (styled) return;
    styled = true;
    var s = document.createElement('style');
    s.textContent = CSS;
    document.head.appendChild(s);
  }
  function sceneOf(viewer) {
    var syms = Object.getOwnPropertySymbols(viewer);
    for (var i = 0; i < syms.length; i++) {
      if (syms[i].description === 'scene') return viewer[syms[i]];
    }
    return null;
  }
  /* the name three.js gives a glTF node (GLTFLoader: blanks to _, no [ ] . : /) */
  function clean(name) { return String(name).replace(/\s/g, '_').replace(/[\[\]\.:\/]/g, ''); }
  /* drawn: scaled above nothing all the way up, and some material of it not cleared */
  function drawn(node) {
    if (!node) return false;
    var o = node, mats = 0, seen = 0;
    while (o) {
      if (o.visible === false) return false;
      if (o.scale && Math.min(Math.abs(o.scale.x), Math.abs(o.scale.y), Math.abs(o.scale.z)) < 1e-3) return false;
      o = o.parent;
    }
    node.traverse(function (m) {
      if (!m.isMesh || !m.material) return;
      (Array.isArray(m.material) ? m.material : [m.material]).forEach(function (mt) {
        mats++;
        if (mt.visible !== false && (mt.opacity === undefined || mt.opacity > 1e-3)) seen++;
      });
    });
    return mats === 0 || seen > 0;
  }
  /* a whole number of millimetres, the minus a true one */
  function fmt(v) {
    var n = Math.round(v);
    return (n < 0 ? '−' : '') + Math.abs(n);
  }
  /* the places of a callout: up or down, the rows to the right or to the left, each with six lengths of leader (pixels past its
     own markers, on a wide stage and on a phone; the long ones, dearer, for a close view, where
     a marker can fill half the stage) */
  var DIRS = [[1, -1], [-1, -1], [1, 1], [-1, 1]], S2 = Math.SQRT1_2, SLIDE = 240;
  var LENS = [[10, 26, 48, 80, 130, 200], [8, 20, 36, 60, 100, 150]], LEN_COST = [0, 20, 40, 120, 200, 300];
  var NL = LENS[0].length, PLACES = DIRS.length * NL;

  Array.prototype.forEach.call(document.querySelectorAll('script.clip-tracks'), function (el) {
    var spec;
    try { spec = JSON.parse(el.textContent); } catch (e) { return; }
    var win = el.closest ? el.closest('.win') : null;
    var viewer = win ? win.querySelector('model-viewer') : null;
    if (!viewer || !spec || !spec.groups || !spec.groups.length) return;
    var AX = spec.axes || [[1, 0, 0], [0, 0, 1], [0, -1, 0]];
    var JOIN = spec.cluster || 0.09;
    style();
    var host = viewer.parentNode;
    if (window.getComputedStyle(host).position === 'static') host.style.position = 'relative';
    var layer = document.createElement('div');
    layer.className = 'trk-layer';
    layer.setAttribute('aria-hidden', 'true');
    layer.hidden = true;
    var NS = 'http://www.w3.org/2000/svg';
    var svg = document.createElementNS(NS, 'svg');
    var lines = document.createElementNS(NS, 'g');
    svg.appendChild(lines);
    layer.appendChild(svg);
    var cap = document.createElement('div');
    cap.className = 'trk-cap';
    layer.appendChild(cap);
    host.appendChild(layer);

    /* the points, each with its dot; the callouts are made when their points first meet */
    var points = [];
    spec.groups.forEach(function (g, gi) {
      g.points.forEach(function (p, pi) {
        var dot = document.createElementNS(NS, 'circle');
        dot.setAttribute('r', '2');
        dot.style.display = 'none';
        svg.appendChild(dot);
        points.push({ g: g, gi: gi, p: p, pi: pi, dot: dot, on: false, cx: '', cy: '' });
      });
    });
    var calls = {}, callList = [];

    var nodes = {}, sc = null, V = null, M4 = null, raf = 0, timer = 0, visible = true, shown = false;
    var cand = null, frames = 0, last = null;
    var MARK_R = 0.06, MARK_IN = 0.002, PAD = 3, DOT_R = 5;
    /* the size of the viewer and its place in its parent, read again only when a size changes:
       a rectangle read on every frame, after the clip has written its bar, forced a layout of
       the page in every frame (2026-12-11); a new size may be a new type size too, so the
       callouts are measured again */
    var geo = null, layerAt = '', capText = '';
    function geometry() {
      if (!geo) {
        var r = viewer.getBoundingClientRect(), h = viewer.parentNode.getBoundingClientRect();
        geo = { width: r.width, height: r.height, left: r.left - h.left, top: r.top - h.top };
      }
      return geo;
    }
    function resized() { geo = null; callList.forEach(function (C) { C.bw = null; }); }
    if ('ResizeObserver' in window) {
      var watch = new window.ResizeObserver(resized);
      watch.observe(viewer);
      watch.observe(viewer.parentNode);
    }
    window.addEventListener('resize', resized);
    function arm() {
      sc = sceneOf(viewer);
      nodes = {};
      cand = null;
      if (!sc || typeof sc.getObjectByName !== 'function') { sc = null; return; }
      var any = null;
      function find(name) {
        if (!name) return;
        var o = sc.getObjectByName(clean(name)) || null;
        nodes[name] = o;
        if (o) any = o;
      }
      spec.groups.forEach(function (g) {
        find(g.frame); find(g.on);
        g.points.forEach(function (p) { find(p.node); });
      });
      if (!any) { sc = null; return; }
      V = any.position.constructor;
      M4 = any.matrixWorld.constructor;
    }
    function inSpan(g, t) {
      if (!g.spans) return true;
      for (var i = 0; i < g.spans.length; i++) {
        if (t >= g.spans[i][0] - 1e-4 && t <= g.spans[i][1] + 1e-4) return true;
      }
      return false;
    }
    function hide() {
      if (!shown) return;
      shown = false;
      layer.hidden = true;
      points.forEach(function (L) { if (L.on) { L.on = false; L.dot.style.display = 'none'; } });
      callList.forEach(function (C) {
        if (C.on) { C.on = false; C.box.style.display = C.path.style.display = 'none'; }
        C.sel = -1;
        C.from = null;
        C.tl = 0;
      });
    }
    /* (.is-apart is no test: block 4 sets it whenever the clip is away from its end) */
    function idle() {
      var clip = viewer.getAttribute('data-clip');
      return !viewer.__clip || (viewer.__clip.idle && viewer.__clip.idle()) ||
        (clip && viewer.animationName && viewer.animationName !== clip);
    }
    var wv, inv;
    /* the meshes of the scene, once: their bounding spheres are those three.js keeps for culling */
    function candidates() {
      if (cand) return cand;
      cand = [];
      (sc._model || sc).traverse(function (o) {
        if (!o.isMesh || o.isInstancedMesh || !o.geometry || !o.geometry.attributes || !o.geometry.attributes.position) return;
        if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
        if (o.geometry.boundingSphere) cand.push(o);
      });
      return cand;
    }
    function maxScale(m) {
      var e = m.matrixWorld.elements;
      return Math.max(Math.hypot(e[0], e[1], e[2]), Math.hypot(e[4], e[5], e[6]), Math.hypot(e[8], e[9], e[10]));
    }
    /* the marker of a point: the drawn meshes of marker size whose box holds it; looked for
       when the point comes on and five times a second after, kept in between (it moves with
       its point) */
    function markerOf(L, at) {
      if (L.near && frames - L.nearAt < 12) return L.near;
      var near = [], c = new V(), bx = null;
      candidates().forEach(function (m) {
        var bs = m.geometry.boundingSphere, r = bs.radius * maxScale(m);
        if (!(r > 0) || r > MARK_R) return;
        c.copy(bs.center).applyMatrix4(m.matrixWorld);
        if (c.distanceTo(at) > r + MARK_IN) return;
        if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
        if (!bx) bx = m.geometry.boundingBox.clone();
        bx.copy(m.geometry.boundingBox).applyMatrix4(m.matrixWorld).expandByScalar(MARK_IN);
        if (bx.containsPoint(at) && drawn(m)) near.push(m);
      });
      L.near = near;
      L.nearAt = frames;
      return near;
    }
    /* the other small things seen near the points (a ball, a screw, a sphere of another
       marker, a label of the scene): a callout had rather not cover them either; looked for
       five times a second, within 260 pixels of a point */
    var soft = null, softAt = 0;
    function smallNear(live, camera, W, H) {
      if (soft && frames - softAt < 12) return soft;
      soft = [];
      softAt = frames;
      var c = new V();
      candidates().forEach(function (m) {
        var bs = m.geometry.boundingSphere, r = bs.radius * maxScale(m);
        if (!(r > 0.002) || r > MARK_R) return;
        c.copy(bs.center).applyMatrix4(m.matrixWorld).project(camera);
        if (c.z > 1 || c.z < -1) return;
        var x = (c.x + 1) / 2 * W, y = (1 - c.y) / 2 * H;
        for (var i = 0; i < live.length; i++) {
          if (Math.abs(live[i].sx - x) < 260 && Math.abs(live[i].sy - y) < 260) {
            if (!drawn(m)) return;
            /* a label of the scene (block 8) counts four times: words over words */
            var o = m, w = 1;
            while (o && w === 1) { if (/^bb--/.test(o.name)) w = 4; o = o.parent; }
            m.__trkW = w;
            soft.push(m);
            return;
          }
        }
      });
      return soft;
    }
    /* where nothing may go: a disc for each marker mesh (its bounding sphere seen from the
       camera) and one round each point, each with the point it belongs to; and, softer, a
       disc for each small thing near them */
    function keepOut(live, camera, W, H) {
      var K = [], seen = [], c = new V(), up = new V(), q = new V();
      up.setFromMatrixColumn(camera.matrixWorld, 1).normalize();
      function disc(m, L) {
        var bs = m.geometry.boundingSphere, r = bs.radius * maxScale(m);
        c.copy(bs.center).applyMatrix4(m.matrixWorld);
        q.copy(up).multiplyScalar(r).add(c);
        c.project(camera);
        q.project(camera);
        if (c.z > 1 || c.z < -1) return;
        var x = (c.x + 1) / 2 * W, y = (1 - c.y) / 2 * H, r = Math.hypot((q.x + 1) / 2 * W - x, (1 - q.y) / 2 * H - y);
        /* (a screw a few pixels wide under a figure hides nothing) */
        if (L || r >= 4) K.push({ x: x, y: y, r: r, of: L, soft: !L, w: L ? 1 : m.__trkW || 1 });
      }
      live.forEach(function (L) {
        K.push({ x: L.sx, y: L.sy, r: DOT_R, of: L, soft: false });
        markerOf(L, L.wp).forEach(function (m) {
          if (seen.indexOf(m) >= 0 || !drawn(m)) return;
          seen.push(m);
          disc(m, L);
        });
      });
      smallNear(live, camera, W, H).forEach(function (m) { if (seen.indexOf(m) < 0) disc(m, null); });
      return K;
    }
    function frame() {
      raf = 0;
      frames++;
      if (!sc || !viewer.isConnected) return;
      var t = viewer.currentTime || 0;
      var camera = typeof sc.getCamera === 'function' ? sc.getCamera() : sc.camera;
      var live = [];
      if (!idle() && camera) {
        if (!wv) { wv = new V(); inv = new M4(); }
        if (!('ResizeObserver' in window)) geo = null;
        var rect = geometry(), W = rect.width, H = rect.height;
        points.forEach(function (L) {
          var g = L.g, fr = nodes[g.frame], nd = nodes[L.p.node];
          if (!fr || !nd || !inSpan(g, t) || (g.on && !drawn(nodes[g.on])) || !drawn(nd)) return;
          nd.updateWorldMatrix(true, false);
          fr.updateWorldMatrix(true, false);
          var at = L.p.at || [0, 0, 0];
          wv.set(at[0], at[1], at[2]).applyMatrix4(nd.matrixWorld);
          if (!L.wp) L.wp = new V();
          L.wp.copy(wv);
          var pw = wv.clone();
          wv.applyMatrix4(inv.copy(fr.matrixWorld).invert());
          L.mm = [0, 1, 2].map(function (i) { return 1000 * (AX[i][0] * wv.x + AX[i][1] * wv.y + AX[i][2] * wv.z); });
          pw.project(camera);
          if (pw.z > 1 || pw.z < -1) return;
          L.sx = (pw.x + 1) / 2 * W;
          L.sy = (1 - pw.y) / 2 * H;
          live.push(L);
        });
        if (live.length) place(live, rect, camera);
      }
      if (!live.length) { hide(); soft = null; points.forEach(function (L) { L.near = null; }); }
      loop(live.length > 0);
    }
    /* the points of a group that lie together, by single linkage: the groups of point
       indices; worked out once for each set of live points (a marker is rigid) */
    function clusters(ps) {
      var n = ps.length, up = ps.map(function (_, i) { return i; });
      function root(i) { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }
      for (var i = 0; i < n; i++) {
        for (var j = i + 1; j < n; j++) if (ps[i].wp.distanceTo(ps[j].wp) < JOIN) up[root(j)] = root(i);
      }
      var out = {}, keys = [];
      ps.forEach(function (L, i) {
        var r = root(i);
        if (!out[r]) { out[r] = []; keys.push(r); }
        out[r].push(L);
      });
      return keys.map(function (r) { return out[r]; });
    }
    function make(id, members) {
      var box = document.createElement('div');
      box.className = 'trk-call';
      box.style.display = 'none';
      var nw = 0;
      members.forEach(function (m) { nw = Math.max(nw, m.p.name.length); });
      var rows = members.map(function (m, i) {
        var b = document.createElement('b');
        b.textContent = (m.p.name + '        ').slice(0, nw);
        var tx = document.createTextNode('');
        box.appendChild(b);
        box.appendChild(tx);
        return { m: m, tx: tx, text: '', end: i < members.length - 1 ? '\n' : '' };
      });
      layer.appendChild(box);
      var under = document.createElementNS(NS, 'path');
      under.setAttribute('class', 'trk-u');
      var path = document.createElementNS(NS, 'path');
      var both = document.createElementNS(NS, 'g');
      both.style.display = 'none';
      both.appendChild(under);
      both.appendChild(path);
      lines.appendChild(both);
      var C = { id: id, members: members, rows: rows, box: box, path: both, line: path, under: under, on: false, bw: null, bh: 0,
        sel: -1, from: null, t0: 0, tl: 0, lenE: null, op: '', d: '', tf: '', cw: [1, 1, 1], wantK: -1, wantT: 0, bad: [], costs: [] };
      calls[id] = C;
      callList.push(C);
      return C;
    }
    /* where a callout stands in place k: the dot its leader leaves (the point furthest that way,
       blended over a few pixels so it never jumps), the elbow past every marker of its own the
       leader meets, the rows above the shelf on the outer side of the elbow */
    function at(C, k, K, small) {
      /* the leader is vertical, then the shelf horizontal: never oblique (REVIEW_4 G6) */
      var d = DIRS[(k / NL) | 0], ux = 0, uy = d[1], ms = C.members;
      var top = -Infinity, sw = 0, ax = 0, ay = 0, i;
      for (i = 0; i < ms.length; i++) top = Math.max(top, ux * ms[i].sx + uy * ms[i].sy);
      for (i = 0; i < ms.length; i++) {
        var w = Math.exp((ux * ms[i].sx + uy * ms[i].sy - top) / 3);
        sw += w; ax += w * ms[i].sx; ay += w * ms[i].sy;
      }
      ax /= sw; ay /= sw;
      var t0 = 0;
      K.forEach(function (c) {
        if (ms.indexOf(c.of) < 0) return;
        var vx = ax - c.x, vy = ay - c.y, R = c.r + PAD, b = vx * ux + vy * uy, cc = vx * vx + vy * vy - R * R;
        if (b * b - cc > 0) t0 = Math.max(t0, -b + Math.sqrt(b * b - cc));
      });
      return build(C, k, ax, ay, t0 + LENS[small ? 1 : 0][k % NL]);
    }
    function build(C, k, ax, ay, len) {
      var d = DIRS[(k / NL) | 0], ex = ax, ey = ay + d[1] * len;
      var P = { ax: ax, ay: ay, ex: ex, ey: ey, bx: d[0] > 0 ? ex + 2 : ex - 2 - C.bw, by: ey - C.bh - 1, len: len };
      /* when no place fits the stage, the rows are pushed in and the shelf goes with them */
      var g = geo || { width: Infinity, height: Infinity }, bx = P.bx;
      P.bx = Math.max(4, Math.min(bx, g.width - 4 - C.bw));
      P.ey = Math.max(4 + C.bh + 1, Math.min(ey, g.height - 22));
      P.by = P.ey - C.bh - 1;
      P.out = Math.abs(P.bx - bx) + Math.abs(P.ey - ey);
      return P;
    }
    /* the share of a segment inside a rectangle (Liang-Barsky): whether it crosses it */
    function crosses(x1, y1, x2, y2, r) {
      var t0 = 0, t1 = 1, dx = x2 - x1, dy = y2 - y1;
      var p = [-dx, dx, -dy, dy], q = [x1 - r.x, r.x + r.w - x1, y1 - r.y, r.y + r.h - y1];
      for (var i = 0; i < 4; i++) {
        if (p[i] === 0) { if (q[i] < 0) return false; continue; }
        var s = q[i] / p[i];
        if (p[i] < 0) { if (s > t1) return false; if (s > t0) t0 = s; }
        else { if (s < t0) return false; if (s < t1) t1 = s; }
      }
      return true;
    }
    function cost(C, k, P, K, placed, W, H) {
      var r = { x: P.bx - 1, y: P.by - 1, w: C.bw + 2, h: C.bh + 2 }, s = 0, i;
      if (P.out > 0.5) s += 3000 + 60 * P.out;
      var soft = 0;
      for (i = 0; i < K.length; i++) {
        var c = K[i], qx = Math.max(r.x, Math.min(c.x, r.x + r.w)), qy = Math.max(r.y, Math.min(c.y, r.y + r.h));
        var dip = c.r + (c.soft ? 0 : PAD) - Math.hypot(c.x - qx, c.y - qy);
        if (dip > 0) { if (c.soft) soft += (60 + 6 * dip) * Math.min(1, c.r / 10) * c.w; else s += 500 + 30 * dip; }
      }
      for (i = 0; i < placed.length; i++) {
        var o = placed[i], ow = Math.min(r.x + r.w, o.x + o.w) - Math.max(r.x, o.x), oh = Math.min(r.y + r.h, o.y + o.h) - Math.max(r.y, o.y);
        if (ow > -3 && oh > -3) s += 800 + Math.max(0, ow) * Math.max(0, oh);
        if (crosses(P.ax, P.ay, P.ex, P.ey, o)) s += 300;
        if (crosses(o.ax, o.ay, o.ex, o.ey, r)) s += 300;
      }
      /* (what is wrong so far is wrong for good: a place in that state is left at once) */
      C.bad[k] = s > 0;
      s += soft + LEN_COST[k % NL];
      if (DIRS[(k / NL) | 0][1] > 0) s += 12;
      var cx = 0;
      C.members.forEach(function (m) { cx += m.sx / C.members.length; });
      if ((cx - W / 2) * DIRS[(k / NL) | 0][0] < 0) s += 25;
      if (C.sel >= 0 && k !== C.sel) s += ((k / NL) | 0) === ((C.sel / NL) | 0) ? 60 : 200;
      return s;
    }
    function ease(x) { return x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x); }
    function place(live, rect, camera) {
      var W = rect.width, H = rect.height, now = window.performance.now(), small = W < 600;
      /* nothing is written that has not changed, and a callout is measured once, when it
         first shows */
      var pos = rect.left + ',' + rect.top + ',' + W + ',' + H;
      if (pos !== layerAt) {
        layerAt = pos;
        layer.style.left = rect.left + 'px';
        layer.style.top = rect.top + 'px';
        layer.style.width = W + 'px';
        layer.style.height = H + 'px';
      }
      if (!shown) { shown = true; layer.hidden = false; }
      points.forEach(function (L) {
        var on = live.indexOf(L) >= 0;
        if (on !== L.on) { L.on = on; L.dot.style.display = on ? '' : 'none'; }
        if (!on) return;
        var x = L.sx.toFixed(1), y = L.sy.toFixed(1);
        if (x !== L.cx) { L.cx = x; L.dot.setAttribute('cx', x); }
        if (y !== L.cy) { L.cy = y; L.dot.setAttribute('cy', y); }
      });
      /* the callouts of this frame, group by group */
      var byG = {}, systems = [], want = [];
      live.forEach(function (L) { (byG[L.gi] = byG[L.gi] || []).push(L); });
      Object.keys(byG).forEach(function (gi) {
        var ps = byG[gi], g = ps[0].g;
        if (systems.indexOf(g.system) < 0) systems.push(g.system);
        var key = ps.map(function (L) { return L.pi; }).join(',');
        var cache = g.__cl || (g.__cl = {});
        if (!cache[key]) cache[key] = clusters(ps).map(function (ms) { return ms.map(function (L) { return L.pi; }); });
        cache[key].forEach(function (ids) {
          var id = gi + ':' + ids.join(',');
          want.push(calls[id] || make(id, ids.map(function (pi) {
            for (var i = 0; i < ps.length; i++) if (ps[i].pi === pi) return ps[i];
          })));
        });
      });
      var words = 'Live coordinates (x, y, z) in the ' + systems.join(' and ') + ' frame, mm';
      if (words !== capText) { capText = words; cap.textContent = words; }
      callList.forEach(function (C) {
        var on = want.indexOf(C) >= 0;
        if (on === C.on) return;
        C.on = on;
        C.box.style.display = C.path.style.display = on ? '' : 'none';
        if (on) C.bw = null;
        else { C.sel = -1; C.from = null; C.tl = 0; C.wantK = -1; }
      });
      /* the figures first, then the sizes of the new callouts, read together; a column is as
         wide as its widest figure since the callout showed, so it only widens, and seldom */
      want.forEach(function (C) {
        var f = C.rows.map(function (row) { return row.m.mm.map(fmt); });
        if (C.bw === null) C.cw = [1, 1, 1];
        f.forEach(function (r) {
          r.forEach(function (x, i) { if (x.length > C.cw[i]) { C.cw[i] = x.length; C.bw = null; } });
        });
        C.rows.forEach(function (row, j) {
          var text = '', i;
          for (i = 0; i < 3; i++) text += ('       ' + f[j][i]).slice(-C.cw[i] - 2);
          text += row.end;
          if (text !== row.text) { row.text = text; row.tx.nodeValue = text; }
        });
      });
      want.forEach(function (C) {
        if (C.bw === null) { C.bw = C.box.offsetWidth; C.bh = C.box.offsetHeight; }
      });
      var K = keepOut(live, camera, W, H), placed = [];
      want.forEach(function (C) {
        var best = -1, bc = Infinity, P = null, k, Q, s;
        C.costs = [];
        C.bad = [];
        for (k = 0; k < PLACES; k++) {
          Q = at(C, k, K, small);
          s = cost(C, k, Q, K, placed, W, H);
          C.costs.push(Math.round(s));
          if (s < bc) { bc = s; best = k; P = Q; }
        }
        /* a new place only when the last change is over; a longer or shorter leader slides
           to it, a new side fades out where it stood and in where it goes (a slide across
           would pass over the marker); both stay on the points in every frame, and the
           leader takes the length of its place smoothly, 90 ms */
        var dt = C.tl ? now - C.tl : 0, D = null, e, op = 1;
        C.tl = now;
        if (C.from !== null && now - C.t0 >= SLIDE) C.from = null;
        if (C.from !== null) best = C.sel;
        /* and, while the place it has is still clear, only a better place that stays the best
           for 300 ms: a scene in motion does not toss it about */
        if (C.sel >= 0 && best !== C.sel && !C.bad[C.sel]) {
          if (C.wantK !== best) { C.wantK = best; C.wantT = now; }
          if (now - C.wantT < 300) best = C.sel;
        }
        if (best === C.sel) C.wantK = -1;
        if (C.sel < 0) C.lenE = null;
        else if (best !== C.sel) { C.from = C.sel; C.t0 = now; }
        C.sel = best;
        P = at(C, best, K, small);
        if (C.from !== null) {
          e = ease((now - C.t0) / SLIDE);
          var O = at(C, C.from, K, small);
          if (((C.from / NL) | 0) === ((best / NL) | 0)) D = build(C, best, P.ax, P.ay, O.len + (P.len - O.len) * e);
          else if (e < 0.45) { D = O; op = 1 - e / 0.45; }
          else { D = P; op = (e - 0.45) / 0.55; }
          C.lenE = P.len;
        } else {
          /* (eased, and at most 12 pixels a frame: a marker that comes into a close view
             sends its callout out calmly) */
          C.lenE = C.lenE === null ? P.len : C.lenE + Math.max(-12, Math.min(12, (P.len - C.lenE) * (1 - Math.exp(-dt / 90))));
          if (Math.abs(C.lenE - P.len) < 0.05) C.lenE = P.len;
          D = build(C, best, P.ax, P.ay, C.lenE);
        }
        var moving = C.from !== null;
        var opacity = op >= 1 ? '' : op.toFixed(2);
        if (opacity !== C.op) { C.op = opacity; C.box.style.opacity = C.path.style.opacity = opacity; }
        C.shown = D;
        C.moving = moving;
        placed.push({ x: P.bx - 1, y: P.by - 1, w: C.bw + 2, h: C.bh + 2, ax: P.ax, ay: P.ay, ex: P.ex, ey: P.ey });
        var tf = 'translate(' + D.bx.toFixed(1) + 'px,' + D.by.toFixed(1) + 'px)';
        if (tf !== C.tf) { C.tf = tf; C.box.style.transform = tf; }
        var x1 = Math.min(D.ex, D.bx), x2 = Math.max(D.ex, D.bx + C.bw);
        var dd = 'M' + D.ax.toFixed(1) + ' ' + D.ay.toFixed(1) + 'L' + D.ex.toFixed(1) + ' ' + D.ey.toFixed(1) +
          'M' + x1.toFixed(1) + ' ' + D.ey.toFixed(1) + 'H' + x2.toFixed(1);
        if (dd !== C.d) { C.d = dd; C.line.setAttribute('d', dd); C.under.setAttribute('d', dd); }
      });
      last = {
        boxes: want.map(function (C) {
          var D = C.shown;
          return { id: C.id, x: D.bx, y: D.by, w: C.bw, h: C.bh, ax: D.ax, ay: D.ay, ex: D.ex, ey: D.ey, place: C.sel, moving: C.moving, costs: C.costs };
        }),
        K: K.map(function (c) { return { x: c.x, y: c.y, r: c.r, soft: c.soft }; })
      };
    }
    /* every frame while something is live, else a look four times a second */
    function loop(fast) {
      if (raf || timer || !visible || !sc) return;
      if (fast || (viewer.__clip && viewer.__clip.playing && viewer.__clip.playing())) {
        raf = window.requestAnimationFrame(frame);
      } else {
        timer = window.setTimeout(function () { timer = 0; raf = window.requestAnimationFrame(frame); }, 250);
      }
    }
    if ('IntersectionObserver' in window) {
      new window.IntersectionObserver(function (es) {
        visible = es[es.length - 1].isIntersecting;
        if (visible) loop(false);
      }).observe(viewer);
    }
    /* (the scene may not hold its nodes yet when the element says it has loaded: tried again
       for a few seconds) */
    var tries = 0;
    function start() {
      arm();
      if (sc) { tries = 0; loop(true); } else if (tries++ < 20) window.setTimeout(start, 300);
    }
    viewer.addEventListener('load', function () { window.requestAnimationFrame(start); });
    if (viewer.loaded) start();
    /* for the checks of the build (drafts/research): the state, and a frame on demand; a
       window may carry more than one script.clip-tracks (the platform: the scanner, then the
       lens), so viewer.__tracks speaks for all of them */
    var mine = {
      state: function () { return { scene: !!sc, visible: visible, raf: !!raf, timer: !!timer, shown: shown, idle: idle(), callouts: callList.length }; },
      /* the last placing: the callouts (box, leader from (ax, ay) to the elbow (ex, ey), place
         0-23, the cost of each place, sliding or not) and the discs they keep off (soft: small
         things it had rather not cover) */
      layout: function () { return shown ? last : null; },
      frame: function () { if (raf) window.cancelAnimationFrame(raf); raf = 0; if (timer) window.clearTimeout(timer); timer = 0; frame(); }
    };
    if (!viewer.__trackList) {
      var all = viewer.__trackList = [];
      viewer.__tracks = {
        state: function () { return all.length === 1 ? all[0].state() : all.map(function (x) { return x.state(); }); },
        layout: function () {
          var out = null;
          all.forEach(function (x) {
            var l = x.layout();
            if (!l) return;
            if (!out) out = { boxes: [], K: [] };
            out.boxes = out.boxes.concat(l.boxes);
            out.K = out.K.concat(l.K);
          });
          return out;
        },
        frame: function () { all.forEach(function (x) { x.frame(); }); }
      };
    }
    viewer.__trackList.push(mine);
  });
})();

/* ---- 11. TRY IT (2026-12-10, Federico: «devo provare, devo girare le rotelle ... qualcuno
   deve provarla virtualmente ... l'animazione non deve andare a scatti»). A window lets the
   visitor work a mechanism of its model with
       <script type="application/json" class="try-controls">
         {"key": "guide", "title": "Try it", "hint": "...", "sets": {SET: {...}, ...}}
       </script>
   written by the generator of the page from what the build of the model computed. The set in
   use is the one the page has chosen: the page sends "stage-choice" on the element with the
   choice in detail[key] (and keeps it in viewer.__choice). A set:
     "inputs": [{"name": "Wheel 1", "min_mm": a, "max_mm": b}, ...]   the adjusters, their travel
     "unit": {"name": "click" | "deg", "mm": stroke per unit, "zero_mm": [stroke at unit 0],
              "start": [units where the file has them], "deg": degrees of turn per unit}
     "rest_mm": [strokes where the file has them]
     "nodes": [{"node": NAME, "rule": "helix", "input": i, "axis": [..], "point": [..],
                "rad": rad per mm, "move": [m per mm]} | {"node": NAME, "rule": "body"}]
     "body": {"powers": [[a, b, c], ...], "coef": [[...] x 6]}
     "readout": {"points": [3 points at rest], "plane_point": [..], "plane_normal": [..]}
     "stops": {"why": [the name of each stop], "tables": [for input i: {"others": [j, k],
               "a": [strokes of j], "b": [strokes of k], "lo": [[mm]], "hi": [[mm]],
               "lo_why": [[index in why]], "hi_why": [[...]]}]}             (optional)
   All in the axes of the glb and in metres; a stroke is in mm. Unit 0 is the planned setting.
   THE STOPS (2026-12-11, Federico: «ci sono dei finecorsa meccanici come le teste delle viti,
   i gambi hanno lunghezza limitata»): without "stops" an input goes from min_mm to max_mm.
   With them, its two ends depend on where the other two are (a tilted plate meets the
   support sooner, a ball runs to the end of its groove): for input i, lo and hi over the
   grid a x b of the strokes of the other two, read by bilinear interpolation at their set
   values (a null cell, out of reach, is left out of the mix), within min_mm .. max_mm. A
   value already past an end (the mix is not exact) may stay, and only come back. At an end
   the readout says which stop holds it ("Screw 1 stops: head 1 on the support"). The build
   (build_guide_scene.py, from drafts/research/tools/guide_stops.py) reads them from the CAD.
   A "helix" node turns about its axis through its point by rad per mm of its input and moves
   by "move" per mm (a wheel turns in place, a strut slides, a screw does both); a "body" node
   moves with the pose the three strokes give: a cubic in the strokes whose six outputs are the
   rotation vector and the translation of that move from the pose of the file, fitted by the
   build to its own solver (three balls in a socket, a groove and a flat; or three balls along
   their screws). The pose is recomputed from the three strokes at every frame and written
   into the nodes just before the scene is drawn, on top of what the element's own animation
   wrote (an Explode moves the parts by translation only, so the two add up).
   THE CONTROLS go in the chip column of the window (.mv-parts), under their own .parts-t: for
   each input its name and a row of block 13 (the field holds clicks, or degrees of turn; its
   min and max follow the stops): a wheel, or − value + when the set or the script says
   "control": "step". "unit" may give "step" (units for a ridge of the wheel or a press: 1 for
   clicks, 15 for degrees) and "fine" (the finest change of a drag: 1). Then the readout (each
   stroke from the planned setting, then the slot against the planned plane: offset along its
   normal in mm, tilt in degrees) and Reset, which goes back to the planned setting. A drag up
   or down on a part that turns works its input, the camera stays; a press without a drag is
   a click as usual. NO INERTIA (2026-12-11 evening, Federico: «non devono andare avanti per
   inerzia»): a change is written into the nodes and the readout in the call that brings it,
   and the scene is drawn in that frame; nothing follows, eases or settles afterwards.
   Without the scene symbol, or without the nodes, the controls are not shown.
   THE LOOK of the controls (.try, .try-hint, .try-n, .try-row, .try-step, .try-v, .try-out and
   .try .mv-part) is in /assets/css/slant.css (2026-12-11), so a page that builds the same controls
   with a script of its own gets the same interface without this block. */
(function () {
  function sceneOf(viewer) {
    var syms = Object.getOwnPropertySymbols(viewer);
    for (var i = 0; i < syms.length; i++) {
      if (syms[i].description === 'scene') return viewer[syms[i]];
    }
    return null;
  }
  function clean(name) { return String(name).replace(/\s/g, '_').replace(/[\[\]\.:\/]/g, ''); }
  var DRAG_PX = 10;       /* a drag of this many pixels on a part is one step */

  Array.prototype.forEach.call(document.querySelectorAll('script.try-controls'), function (el) {
    var spec;
    try { spec = JSON.parse(el.textContent); } catch (e) { return; }
    var win = el.closest ? el.closest('.win') : null;
    var viewer = win ? win.querySelector('model-viewer') : null;
    var col = win ? win.querySelector('.mv-parts') : null;
    if (!viewer || !col || !spec || !spec.sets) return;
    var KEY = spec.key || 'guide';
    var title = document.createElement('span');
    title.className = 'parts-t';
    title.textContent = spec.title || 'Try it';
    var box = document.createElement('div');
    box.className = 'try';
    title.hidden = box.hidden = true;
    col.appendChild(title);
    col.appendChild(box);

    var sc = null, V = null, Q = null, setName = null, rows = [], out = null, stopNote = null;
    var base = {};          /* node name -> {node, p, q: as loaded, mix: what the animation last wrote, w: what we wrote} */
    var state = {};         /* set name -> {u: units now, goal: the same (one value, no follower)} */
    var hooked = false;

    function units(set, i, mm) { return (mm - set.unit.zero_mm[i]) / set.unit.mm; }
    function stroke(set, i, u) { return set.unit.zero_mm[i] + u * set.unit.mm; }
    /* the two ends of input i in mm, with the other two where they are set, and the stop at each */
    function ends(set, i) {
      var inp = set.inputs[i], S = set.stops, T = S && S.tables && S.tables[i];
      var r = { lo: inp.min_mm, hi: inp.max_mm, wl: null, wh: null };
      if (!T) return r;
      var st = stateOf(setName);
      function cell(ax, x) {
        var n = ax.length, m;
        if (x <= ax[0]) return [0, 0];
        if (x >= ax[n - 1]) return [n - 2, 1];
        for (m = 0; m < n - 2 && x > ax[m + 1]; m++) { /* find the cell */ }
        return [m, (x - ax[m]) / (ax[m + 1] - ax[m])];
      }
      var A = cell(T.a, stroke(set, T.others[0], st.goal[T.others[0]]));
      var B = cell(T.b, stroke(set, T.others[1], st.goal[T.others[1]]));
      var lo = 0, hi = 0, w = 0, bw = -1, ba = 0, bb = 0, da, db;
      for (da = 0; da < 2; da++) {
        for (db = 0; db < 2; db++) {
          var a = A[0] + da, b = B[0] + db, k = (da ? A[1] : 1 - A[1]) * (db ? B[1] : 1 - B[1]);
          if (T.lo[a][b] === null || T.hi[a][b] === null) continue;
          lo += k * T.lo[a][b]; hi += k * T.hi[a][b]; w += k;
          if (k > bw) { bw = k; ba = a; bb = b; }
        }
      }
      if (w <= 0) return r;
      r.lo = Math.max(inp.min_mm, lo / w); r.hi = Math.min(inp.max_mm, hi / w);
      r.wl = S.why[T.lo_why[ba][bb]] || null; r.wh = S.why[T.hi_why[ba][bb]] || null;
      return r;
    }
    /* the ends in units, the stop at each; a value set past an end stays. regolatori 5 (2026-12-16): the ends and the
       value are no longer whole clicks or degrees: a drag is followed at every pixel and the part stops at the true
       stop, the row writes the mm rounded */
    function limits(set, i) {
      var E = ends(set, i), a = units(set, i, E.lo), b = units(set, i, E.hi), lo, hi, wl, wh;
      if (a <= b) { lo = a; hi = b; wl = E.wl; wh = E.wh; } else { lo = b; hi = a; wl = E.wh; wh = E.wl; }
      lo = +lo.toFixed(6); hi = +hi.toFixed(6);
      var g = stateOf(setName).goal[i];
      var L = [Math.min(lo, g), Math.max(hi, g)];
      L.why = [g <= lo + 1e-6 ? wl : null, g >= hi - 1e-6 ? wh : null];
      return L;
    }
    function isStep(set) { return (set.control || spec.control) === 'step'; }
    /* units for a press of − or +, a ridge of the wheel, 10 px of drag on the part */
    function stepOf(set) {
      if (set.unit.step > 0) return set.unit.step;
      return set.unit.name === 'click' ? 1 : isStep(set) ? 30 : 15;
    }
    function stateOf(name) {
      if (!state[name]) {
        var s0 = spec.sets[name].unit.start.slice();
        state[name] = { u: s0.slice(), goal: s0.slice() };
      }
      return state[name];
    }
    /* the move of the body for the strokes e (mm): rotation and translation from the file */
    function bodyPose(set, e) {
      var P = set.body.powers, C = set.body.coef, y = [0, 0, 0, 0, 0, 0], k, j, m;
      for (k = 0; k < P.length; k++) {
        m = Math.pow(e[0], P[k][0]) * Math.pow(e[1], P[k][1]) * Math.pow(e[2], P[k][2]);
        for (j = 0; j < 6; j++) y[j] += C[j][k] * m;
      }
      var a = Math.sqrt(y[0] * y[0] + y[1] * y[1] + y[2] * y[2]), q = new Q();
      if (a > 1e-12) q.setFromAxisAngle(new V(y[0] / a, y[1] / a, y[2] / a), a);
      return { q: q, t: new V(y[3], y[4], y[5]) };
    }
    function strokes() {
      var set = spec.sets[setName], st = stateOf(setName);
      return [0, 1, 2].map(function (i) { return stroke(set, i, st.u[i]); });
    }
    /* write the pose into the nodes, on top of the translation the animation last wrote */
    function write() {
      if (!sc || !setName) return;
      var set = spec.sets[setName], e = strokes(), B = bodyPose(set, e);
      set.nodes.forEach(function (n) {
        var b = base[n.node];
        if (!b) return;
        var o = b.node;
        if (!b.w || !o.position.equals(b.w)) b.mix.copy(o.position);
        var p = new V(), q = new Q();
        if (n.rule === 'body') {
          q.copy(B.q).multiply(b.q);
          p.copy(b.p).applyQuaternion(B.q).add(B.t);
        } else if (n.rule === 'helix') {
          var de = e[n.input] - set.rest_mm[n.input];
          var r = new Q().setFromAxisAngle(new V(n.axis[0], n.axis[1], n.axis[2]).normalize(), n.rad * de);
          var c = new V(n.point[0], n.point[1], n.point[2]);
          q.copy(r).multiply(b.q);
          p.copy(b.p).sub(c).applyQuaternion(r).add(c).add(new V(n.move[0] * de, n.move[1] * de, n.move[2] * de));
        } else {
          return;
        }
        o.quaternion.copy(q);
        o.position.copy(p).sub(b.p).add(b.mix);
        b.w = (b.w || new V()).copy(o.position);
        o.updateMatrixWorld(true);
      });
    }
    function readout() {
      if (!out || !setName || !Q) return;     /* a choice can come before the model */
      var set = spec.sets[setName], e = strokes(), B = bodyPose(set, e), R = set.readout;
      var N = new V().fromArray(R.plane_normal).normalize(), P0 = new V().fromArray(R.plane_point);
      var p = R.points.map(function (a) { return new V().fromArray(a).applyQuaternion(B.q).add(B.t); });
      var n = new V().subVectors(p[1], p[0]).cross(new V().subVectors(p[2], p[0])).normalize();
      var off = 0;
      p.forEach(function (x) { off += new V().subVectors(x, P0).dot(N) / 3; });
      off *= 1000;
      var tilt = Math.acos(Math.min(1, Math.abs(n.dot(N)))) * 180 / Math.PI;
      function sg(v, d) { var s = Math.abs(v).toFixed(d); return (Number(s) === 0 ? ' ' : v < 0 ? '−' : '+') + s; }
      var lines = set.inputs.map(function (inp, i) {
        return (inp.name.charAt(0) + inp.name.replace(/\D/g, '')) + '   ' + sg(e[i] - stroke(set, i, 0), 2) + ' mm';
      });
      out.textContent = lines.join('\n') + '\n';
      var a = document.createElement('b');
      a.textContent = 'Slot ' + sg(off, 3) + ' mm\nTilt  ' + tilt.toFixed(2) + '°';
      out.appendChild(a);
      if (stopNote) {
        /* one sentence a stop: "Screw 1 stops: ...", "Screws 1 and 3 stop: ..." when one contact holds several */
        var by = {}, order = [];
        set.inputs.forEach(function (inp, i) {
          var w = limits(set, i).why, k = w[0] || w[1];
          if (!k) return;
          if (!by[k]) { by[k] = []; order.push(k); }
          by[k].push(inp.name);
        });
        var notes = order.map(function (k) {
          var N = by[k], m = N.map(function (s) { return /^(\D+?)\s*(\d+)$/.exec(s); });
          var same = N.length > 1 && m.every(function (x) { return x && x[1] === m[0][1]; });
          var L = same ? m.map(function (x) { return x[2]; }) : N;
          var who = L.length > 1 ? L.slice(0, -1).join(', ') + ' and ' + L[L.length - 1] : L[0];
          return (same ? m[0][1] + 's ' : '') + who + (N.length > 1 ? ' stop: ' : ' stops: ') + k + '.';
        });
        stopNote.textContent = notes.join(' ');
        stopNote.hidden = !notes.length;
      }
      out.setAttribute('aria-label', 'Slot ' + off.toFixed(3) + ' millimetres from the planned plane, tilt ' + tilt.toFixed(2) + ' degrees');
    }
    function draw() {
      write();
      if (sc && sc.queueRender) sc.queueRender();
      readout();
    }
    /* a new value of input i: the nodes, the readout and the draw, in this call */
    function setGoal(i, u) {
      if (!setName) return;
      var set = spec.sets[setName], st = stateOf(setName), lim = limits(set, i);
      st.goal[i] = st.u[i] = Math.max(lim[0], Math.min(lim[1], u));
      fields();
      draw();
    }
    /* what a reader hears is what the row shows (2026-12-16): mm from the planned setting with the
       decimals of the row, never the clicks, micrometres or degrees the field counts in */
    function mmOf(set, i, v) {
      var mm = stroke(set, i, v) - stroke(set, i, 0), t = Math.abs(mm).toFixed(2);
      return Number(t) === 0 ? t : (mm < 0 ? '\u2212' : '+') + t;
    }
    function said(set, i, lim) {
      return set.inputs[i].name + ', mm from the planned setting, ' + mmOf(set, i, lim[0]) + ' to ' + mmOf(set, i, lim[1]);
    }
    function fields() {
      if (!setName) return;
      var set = spec.sets[setName], st = stateOf(setName);
      rows.forEach(function (r, i) {
        var g = st.goal[i], lim = limits(set, i), txt = String(+g.toFixed(6));
        if (document.activeElement !== r.field && !(Math.abs(parseFloat(r.field.value) - g) <= 1e-6)) r.field.value = txt;
        /* the range moves with the other two inputs (their stops): the field and its wheel (block 13) follow */
        /* written only when they change: every write of an attribute repaints the row (block 13 watches them) */
        if (r.field.min !== String(lim[0])) r.field.min = String(lim[0]);
        if (r.field.max !== String(lim[1])) r.field.max = String(lim[1]);
        var lb = said(set, i, lim);
        if (r.field.getAttribute('aria-label') !== lb) r.field.setAttribute('aria-label', lb);
        if (r.down) { r.down.disabled = g <= lim[0]; r.up.disabled = g >= lim[1]; }
      });
    }
    function build() {
      box.innerHTML = '';
      rows = [];
      out = stopNote = null;
      if (!setName) return;
      var set = spec.sets[setName], click = set.unit.name === 'click';
      if (spec.hint) {
        var h = document.createElement('span');
        h.className = 'try-hint';
        h.textContent = spec.hint;
        box.appendChild(h);
      }
      set.inputs.forEach(function (inp, i) {
        var lim = limits(set, i);
        var name = document.createElement('span');
        name.className = 'try-n';
        name.textContent = inp.name;
        /* board 3 (2026-12-16): the sliding pins are a slide on their rail, with 1 mm detents and the two stops */
        var slide = !!(set.unit && set.unit.what === 'pin'), row = document.createElement('div'), wheel = !slide && !isStep(set);
        row.className = 'try-row';
        row.setAttribute('data-control', slide ? 'slide' : wheel ? 'wheel' : 'step');
        function stepper(sign) {
          var b = document.createElement('button');
          b.type = 'button';
          b.className = 'try-step';
          b.textContent = sign < 0 ? '−' : '+';
          b.setAttribute('aria-label', inp.name + (sign < 0 ? ', back ' : ', on ') + mmOf(set, i, stepOf(set)).replace(/^[+\u2212]/, '') + ' mm');
          b.addEventListener('click', function () { setGoal(i, Math.round(stateOf(setName).goal[i]) + sign * stepOf(set)); });
          return b;
        }
        var down = wheel || slide ? null : stepper(-1), up = wheel || slide ? null : stepper(1);
        var field = document.createElement('input');
        field.type = 'number';
        field.className = 'try-v';
        field.step = String(stepOf(set));
        field.min = String(lim[0]);
        field.max = String(lim[1]);
        field.setAttribute('inputmode', click ? 'numeric' : 'decimal');
        /* block 13: a ridge of the wheel is a step; a wheel that clicks moves by whole clicks, a
           screw by whole degrees */
        field.setAttribute('data-fine', String(set.unit.fine > 0 ? set.unit.fine : 1));
        field.setAttribute('data-digits', '0');
        field.setAttribute('data-sign', 'always');
        field.setAttribute('data-home', '0');
        /* the whole travel of the input is one drag of the wheel (block 13), whatever the stops leave of it now */
        field.setAttribute('data-span', String(Math.abs(units(set, i, inp.max_mm) - units(set, i, inp.min_mm))));
        /* the row shows the travel in mm from the planned setting, not the clicks (2026-12-12, guide): block 13
           reads field.__show; the field still holds the clicks or degrees the controls step by */
        field.setAttribute('data-unit', 'mm');
        field.__show = function (v) { return mmOf(set, i, v); };
        if (slide) {
          field.setAttribute('data-lo', String(units(set, i, inp.min_mm)));
          field.setAttribute('data-hi', String(units(set, i, inp.max_mm)));
          field.setAttribute('data-detent', String(stepOf(set)));
          field.setAttribute('data-major', String(5 * stepOf(set)));
        }
        field.setAttribute('aria-label', said(set, i, lim));
        field.addEventListener('change', function () {
          var v = parseFloat(field.value);
          if (isFinite(v)) setGoal(i, v);
          else fields();
        });
        field.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') field.blur(); });
        field.addEventListener('blur', fields);
        if (down) row.appendChild(down);
        row.appendChild(field);
        if (up) row.appendChild(up);
        box.appendChild(name);
        box.appendChild(row);
        rows.push({ field: field, down: down, up: up });
      });
      /* no reader under the rows (2026-12-12): each row carries its mm; the element stays detached, so the stop
         note and the aria text are still kept up to date */
      out = document.createElement('div');
      out.className = 'try-out';
      var reset = document.createElement('button');
      reset.type = 'button';
      reset.className = 'mv-part';
      reset.textContent = 'Reset';
      reset.setAttribute('aria-label', 'Back to the planned setting');
      reset.addEventListener('click', function () {
        var st = stateOf(setName);
        for (var i = 0; i < 3; i++) st.goal[i] = st.u[i] = 0;
        fields();
        draw();
      });
      box.appendChild(reset);
      /* the stops, in words, at the foot: nothing moves when the note comes and goes */
      stopNote = document.createElement('div');
      stopNote.className = 'try-stop';
      stopNote.setAttribute('role', 'status');
      stopNote.hidden = true;
      box.appendChild(stopNote);
      fields();
      readout();
    }
    function choose(name) {
      if (!spec.sets[name]) name = null;
      if (name === setName && (rows.length || !name)) return;
      setName = name;
      title.hidden = box.hidden = !name || !sc;
      build();
      if (name && sc) draw();
    }
    function arm() {
      sc = sceneOf(viewer);
      base = {};
      if (!sc || typeof sc.getObjectByName !== 'function') { sc = null; title.hidden = box.hidden = true; return; }
      var any = null;
      Object.keys(spec.sets).forEach(function (k) {
        spec.sets[k].nodes.forEach(function (n) {
          var o = sc.getObjectByName(clean(n.node));
          if (o && !base[n.node]) { base[n.node] = { node: o, p: o.position.clone(), q: o.quaternion.clone(), mix: o.position.clone(), w: null }; any = o; }
        });
      });
      if (!any) { sc = null; title.hidden = box.hidden = true; return; }
      V = any.position.constructor;
      Q = any.quaternion.constructor;
      /* the pose goes in after the element's animation has written its frame, before the draw */
      if (!hooked) {
        hooked = true;
        var before = sc.onBeforeRender;
        sc.onBeforeRender = function () {
          if (typeof before === 'function') before.apply(this, arguments);
          try { write(); } catch (e) { /* a node gone with its model */ }
        };
      }
      var c = viewer.__choice;
      setName = null;
      choose(c && c[KEY] !== undefined ? c[KEY] : spec.initial);
    }
    viewer.addEventListener('stage-choice', function (ev) { if (ev.detail) choose(ev.detail[KEY]); });

    /* a drag up or down on a part that turns works its input; a press with no drag stays a click */
    var drag = null, eat = false;
    function turningAt(x, y) {
      if (!sc || !setName) return null;
      /* the part drawn under the pointer: the versions share one place, so the hidden ones are
         looked through (the hit of block 9) */
      var obj = null;
      if (viewer.__pick && viewer.__pick.hit) obj = viewer.__pick.hit(x, y);
      else if (sc._model && typeof sc.hitFromPoint === 'function') {
        try { var h = sc.hitFromPoint(sc.getNDC(x, y), sc._model); obj = h && h.object; } catch (e) { obj = null; }
      }
      var set = spec.sets[setName];
      for (var o = obj; o; o = o.parent) {
        for (var k = 0; k < set.nodes.length; k++) {
          var n = set.nodes[k];
          if (n.rule === 'helix' && n.rad && base[n.node] && base[n.node].node === o) return n;
        }
      }
      return null;
    }
    var stage = viewer.parentNode;
    stage.addEventListener('pointerdown', function (ev) {
      if (ev.button !== 0 || box.hidden || ev.target !== viewer || ev.pointerType === 'touch') return;
      var n = turningAt(ev.clientX, ev.clientY);
      if (!n) return;
      ev.stopPropagation();
      ev.preventDefault();
      drag = { n: n, x: ev.clientX, y: ev.clientY, u: stateOf(setName).goal[n.input], id: ev.pointerId, moved: false };
      try { stage.setPointerCapture(ev.pointerId); } catch (e) { /* not capturable */ }
      viewer.style.cursor = 'ns-resize';
    }, true);
    stage.addEventListener('pointermove', function (ev) {
      if (!drag || ev.pointerId !== drag.id) return;
      ev.stopPropagation();
      /* regolatori 5: past a dead band of DRAG_PX / 2 the part turns with the hand at every pixel, counted from where
         the band was left (no jump at the first pixel), a step every DRAG_PX */
      if (!drag.moved) {
        if (Math.abs(drag.y - ev.clientY) < DRAG_PX / 2) return;
        drag.moved = true; drag.y = ev.clientY;
      }
      setGoal(drag.n.input, drag.u + (drag.y - ev.clientY) / DRAG_PX * stepOf(spec.sets[setName]));
    }, true);
    function end(ev) {
      if (!drag || ev.pointerId !== drag.id) return;
      ev.stopPropagation();
      try { stage.releasePointerCapture(ev.pointerId); } catch (e) { /* gone */ }
      if (!drag.moved && ev.type === 'pointerup' && viewer.__pick) viewer.__pick.click(drag.x, drag.y, false);
      eat = true;
      window.setTimeout(function () { eat = false; }, 0);
      drag = null;
      viewer.style.cursor = '';
    }
    stage.addEventListener('pointerup', end, true);
    stage.addEventListener('pointercancel', end, true);
    stage.addEventListener('click', function (ev) { if (eat) { ev.stopPropagation(); ev.preventDefault(); } }, true);

    viewer.addEventListener('load', function () { hooked = false; window.requestAnimationFrame(arm); });
    if (viewer.loaded) arm();
  });
})();

/* ---- 12. WHAT CANNOT BE SEEN IS NOT DRAWN (2026-12-11, Federico: «deve essere tutto
   velocissimo ed iper fluido»). The clips switch parts on and off by scale (a key at zero,
   STEP) and a chip hides its part by taking the alpha of its materials to zero: three.js
   draws both all the same, every vertex, in the shadow pass and again in the transmission
   pass of a glass. On the cutting guide that was 3.5 of 5.9 million triangles in every frame,
   on the mould 1.8 of 7. Before each render of the scene, a mesh at zero scale on all three
   axes, or whose every material is fully transparent, is left out of that render, and comes
   back at the next one if it shows again. Many clips switch a part off at a scale of 1e-4
   rather than 0 (IMTOP: 1135 draw calls, 142 to 459 without them), so a mesh is also left out
   when it has shrunk to nothing in the world: its bounding sphere under 0.05 mm, or under
   0.5 mm with a scale of the world below 1e-3 on its largest axis (a model drawn in
   millimetres under a scale of 0.001 keeps its true size, and stays); a skinned or instanced
   mesh only at zero. Only what this block left out is put back: a mesh
   that something else hid stays hidden. The list of meshes is read once per model.
   OUT OF THE FRAME (2026-12-11, asked by the bench and the mould): model-viewer turns the
   frustum culling of three.js off for every mesh, because a skinned mesh is culled wrongly,
   so in a close-up the whole scene was drawn although most of it was outside the picture.
   A RIGID mesh takes it back, with the bounding sphere of its own geometry: no skin, no
   instances, no morph target, and no custom attribute (a name that begins with an underscore
   is what a shader of the page moves vertices with). A page that moves the vertices of a mesh
   in any other way sets userData.wide = true on it and it is always drawn. */
(function () {
  Array.prototype.forEach.call(document.querySelectorAll('model-viewer'), function (viewer) {
    var sc = null, list = [], out = [], hooked = null;
    function sceneOf() {
      var s = Object.getOwnPropertySymbols(viewer);
      for (var i = 0; i < s.length; i++) if (s[i].description === 'scene') return viewer[s[i]];
      return null;
    }
    function clear(m) { return !m || !m.visible || (m.transparent && m.opacity <= 0.001); }
    function rigid(o) {
      var g = o.geometry, a = g && g.attributes;
      if (!o.isMesh || !a || !a.position || o.isSkinnedMesh || o.isInstancedMesh || (o.userData && o.userData.wide)) return false;
      if (g.morphAttributes && g.morphAttributes.position && g.morphAttributes.position.length) return false;
      for (var k in a) if (k.charAt(0) === '_') return false;
      return true;
    }
    function unseen(o) {
      var e = o.matrixWorld.elements;
      var a = e[0] * e[0] + e[1] * e[1] + e[2] * e[2], b = e[4] * e[4] + e[5] * e[5] + e[6] * e[6], c = e[8] * e[8] + e[9] * e[9] + e[10] * e[10];
      if (a < 1e-12 && b < 1e-12 && c < 1e-12) return true;
      var g = o.geometry;
      if (g && o.isMesh && !o.isSkinnedMesh && !o.isInstancedMesh) {
        if (!g.boundingSphere && g.attributes && g.attributes.position) g.computeBoundingSphere();
        if (g.boundingSphere) {
          var k = Math.sqrt(Math.max(a, b, c)), r = g.boundingSphere.radius * k;
          if (r < 5e-5 || (k < 1e-3 && r < 5e-4)) return true;
        }
      }
      var m = o.material;
      if (!Array.isArray(m)) return clear(m);
      for (var i = 0; i < m.length; i++) if (!clear(m[i])) return false;
      return true;
    }
    function cull() {
      var i;
      for (i = 0; i < out.length; i++) out[i].visible = true;
      out.length = 0;
      for (i = 0; i < list.length; i++) {
        var o = list[i];
        if (o.visible && unseen(o)) { o.visible = false; out.push(o); }
      }
    }
    function arm() {
      sc = sceneOf();
      if (!sc || typeof sc.traverse !== 'function') return;
      out.forEach(function (o) { o.visible = true; });
      out = [];
      list = [];
      sc.traverse(function (o) {
        if (!(o.isMesh || o.isLine || o.isPoints)) return;
        list.push(o);
        if (!o.frustumCulled && rigid(o)) {
          if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
          if (o.geometry.boundingSphere && isFinite(o.geometry.boundingSphere.radius)) o.frustumCulled = true;
        }
      });
      if (hooked === sc) return;
      hooked = sc;
      var before = sc.onBeforeRender;
      sc.onBeforeRender = function () {
        if (typeof before === 'function') before.apply(this, arguments);
        try { cull(); } catch (e) { /* a mesh gone with its model */ }
      };
    }
    viewer.addEventListener('load', function () { window.requestAnimationFrame(arm); });
    if (viewer.loaded) arm();
  });
})();

/* ---- 13 (library). THE FAMILY OF REGULATORS (drafts/research/controls_fix, board 3, approved by Federico on
   2026-12-16): window.Regs, the drawn regulators of block 13 (tape, slide, crank, selector, map, stick) and the play
   of a figure (block 14). Copied from regs3.js and fam3.js of the board; nothing here runs until a row asks for it. */
(function (root) {
  'use strict';
  var R = {};
  /* ---- tokens ---------------------------------------------------------------------------------------------- */
  var CS = null, TK = {};
  function rgb(s) {
    s = (s || '').trim(); var m;
    if ((m = /^#([0-9a-f]{3,8})$/i.exec(s))) { var h = m[1]; if (h.length <= 4) h = h.split('').map(function (c) { return c + c; }).join(''); return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]; }
    if ((m = /rgba?\(([^)]+)\)/i.exec(s))) return m[1].split(/[ ,/]+/).slice(0, 3).map(Number);
    return [128, 128, 128];
  }
  function tk(n) { if (!TK[n]) { CS = CS || getComputedStyle(document.documentElement); TK[n] = rgb(CS.getPropertyValue(n)); } return TK[n]; }
  function mix(a, b, t) { a = typeof a === 'string' ? tk(a) : a; b = typeof b === 'string' ? tk(b) : b; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
  function col(c, al) { c = typeof c === 'string' ? tk(c) : c; return 'rgba(' + Math.round(c[0]) + ',' + Math.round(c[1]) + ',' + Math.round(c[2]) + ',' + (al === undefined ? 1 : al) + ')'; }
  function px(n) { CS = CS || getComputedStyle(document.documentElement); var p = document.createElement('div'); p.style.width = 'var(' + n + ')'; p.style.position = 'absolute'; p.style.visibility = 'hidden'; document.body.appendChild(p); var w = p.getBoundingClientRect().width; p.remove(); return w; }
  R.tk = tk; R.mix = mix; R.col = col; R.px = px;
  R.chip = function () { return { w: px('--chip-w'), h: px('--chip-h') }; };
  window.addEventListener('resize', function () { CS = null; TK = {}; });

  /* ---- snapping: an edge on a device pixel, a line of lwd device px centred on pixels -------------------------- */
  function E(x, k) { return Math.round(x * k) / k; }
  function C(x, k, lwd) { return lwd % 2 ? (Math.floor(x * k) + 0.5) / k : Math.round(x * k) / k; }
  function LW(css, k) { return Math.max(1, Math.round(css * k)); }
  R.E = E; R.C = C; R.LW = LW;

  /* ---- a canvas in device pixels ----------------------------------------------------------------------------- */
  /* every canvas re-snapped whenever the page may have moved it: scroll, resize, any change of the height of the page
     (content above it laid out again), batched in one frame */
  var SNAPS = [], snapPend = 0;
  function resnap() { if (snapPend) return; snapPend = requestAnimationFrame(function () { snapPend = 0; for (var i = 0; i < SNAPS.length; i++) SNAPS[i](); }); }
  window.addEventListener('scroll', resnap, { passive: true });
  window.addEventListener('resize', resnap);
  if (document.body) new ResizeObserver(resnap).observe(document.body);
  else document.addEventListener('DOMContentLoaded', function () { new ResizeObserver(resnap).observe(document.body); });
  R.resnap = resnap;
  function Surface(host, size, painter, scale) {
    scale = scale || 1;
    var cv = document.createElement('canvas'), ctx = cv.getContext('2d'), Wp = 0, Hp = 0, z = [0, 0], S = null, ro, after = [];
    cv.className = 'rg-cv';
    host.appendChild(cv);
    function fit() {
      z = size();
      cv.style.width = z[0] * scale + 'px'; cv.style.height = z[1] * scale + 'px';
    }
    function draw(s) {
      if (s) S = s;
      if (!Wp || !S) return;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, Wp, Hp);
      var k = Wp / z[0];
      ctx.setTransform(k, 0, 0, k, 0, 0);
      painter(ctx, k, S, z[0], z[1]);
      for (var i = 0; i < after.length; i++) after[i]();
    }
    fit();
    /* what a copy needs to draw the same thing again at another size (the 3x of board 2: redrawn, never enlarged) */
    cv.__rg = { paint: painter, state: function () { return S; }, size: function () { return z; } };
    ro = new ResizeObserver(function (en) {
      var e = en[0], d = e.devicePixelContentBoxSize && e.devicePixelContentBoxSize[0];
      var dpr = window.devicePixelRatio || 1, cw = e.contentRect.width, ch = e.contentRect.height;
      Wp = d ? d.inlineSize : 0; Hp = d ? d.blockSize : 0;
      /* as the engine: the device box only when it agrees with the ratio (an emulated ratio does not move it) */
      if (Math.abs(Wp - cw * dpr) > 1.5 || Math.abs(Hp - ch * dpr) > 1.5) { Wp = Math.round(cw * dpr); Hp = Math.round(ch * dpr); }
      if (cv.width !== Wp || cv.height !== Hp) { cv.width = Wp; cv.height = Hp; }
      snap();
      draw();
    });
    /* board 2: the canvas moved by less than half a device px so that its first pixel is a whole device pixel of the
       screen (a box at 1.25 or 1.5 often starts between two): the drawing is never resampled */
    function snap() {
      var dpr = window.devicePixelRatio || 1, r = cv.getBoundingClientRect(), x = r.left - (cv.__dx || 0), y = r.top - (cv.__dy || 0);
      var fx = x * dpr - Math.round(x * dpr), fy = y * dpr - Math.round(y * dpr);
      cv.__dx = -fx / dpr; cv.__dy = -fy / dpr;
      cv.style.transform = Math.abs(fx) > 0.01 || Math.abs(fy) > 0.01 ? 'translate(' + cv.__dx.toFixed(4) + 'px,' + cv.__dy.toFixed(4) + 'px)' : '';
    }
    SNAPS.push(function () { if (cv.isConnected) snap(); });
    try { ro.observe(cv, { box: 'device-pixel-content-box' }); } catch (e) { ro.observe(cv); }
    window.addEventListener('resize', function () { var o = z.join(); fit(); if (o !== z.join()) draw(); });
    return { cv: cv, draw: draw, after: after, refit: function () { fit(); draw(); }, size: function () { return z; } };
  }
  R.Surface = Surface;
  /* ---- drawing bits ------------------------------------------------------------------------------------------ */
  /* a dome lit from the top left (a knob, a carriage, a handle): fills only */
  function dome(ctx, cx, cy, r, L) {
    var hl = L.off ? 0.08 : L.press ? 0.42 : L.hover ? 0.5 : 0.32;
    var g = ctx.createRadialGradient(cx - 0.35 * r, cy - 0.4 * r, 0, cx, cy, r);
    g.addColorStop(0, col(mix('--control-hover', '--text-4', hl)));
    g.addColorStop(0.55, col(L.off ? '--control-active' : '--control-hover'));
    g.addColorStop(1, col(L.off ? mix('--control', '--surface-0', 0.3) : '--control'));
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, 2 * Math.PI); ctx.fill();
  }
  function disc(ctx, cx, cy, r, c) { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 2 * Math.PI); ctx.fill(); }
  function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, h, r) : ctx.rect(x, y, w, h); }
  function ring(ctx, cx, cy, r, k) { var w = LW(2, k) / k; ctx.strokeStyle = col('--accent-text'); ctx.lineWidth = w; ctx.beginPath(); ctx.arc(cx, cy, r - w / 2, 0, 2 * Math.PI); ctx.stroke(); }
  function ringR(ctx, x, y, w, h, r, k) { var lw = LW(2, k) / k; ctx.strokeStyle = col('--accent-text'); ctx.lineWidth = lw; rr(ctx, x + lw / 2, y + lw / 2, w - lw, h - lw, Math.max(0, r - lw / 2)); ctx.stroke(); }
  /* a line of 1 css px (whole device px), axis-aligned ones on pixel centres */
  function line(ctx, k, x1, y1, x2, y2, c, w) {
    var lwd = LW(w || 1, k), lw = lwd / k;
    if (x1 === x2) { x1 = x2 = C(x1, k, lwd); y1 = E(y1, k); y2 = E(y2, k); }
    else if (y1 === y2) { y1 = y2 = C(y1, k, lwd); x1 = E(x1, k); x2 = E(x2, k); }
    ctx.strokeStyle = c; ctx.lineWidth = lw; ctx.lineCap = 'butt';
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  }
  R.dome = dome; R.disc = disc; R.rr = rr; R.line = line; R.ring = ring; R.ringR = ringR;

  /* ---- the hand: pointer captured, local CSS coordinates; looks: hover, press, kbd -------------------------- */
  function hand(el, H) {
    var drag = null;
    function loc(ev) { var r = el.getBoundingClientRect(); return [ev.clientX - r.left, ev.clientY - r.top]; }
    el.addEventListener('pointerdown', function (ev) {
      if (ev.button !== 0 || H.off()) return;
      drag = { id: ev.pointerId };
      try { el.setPointerCapture(ev.pointerId); } catch (e) { /* old */ }
      H.look.press = true; H.look.kbd = false;
      if (ev.pointerType !== 'mouse') ev.preventDefault();
      H.down(ev, loc(ev));
      H.paint();
    });
    el.addEventListener('pointermove', function (ev) { if (drag && ev.pointerId === drag.id) H.move(ev, loc(ev)); });
    function end(ev) {
      if (!drag || ev.pointerId !== drag.id) return;
      drag = null; H.look.press = false;
      if (H.up) H.up(ev); H.paint();
    }
    el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end); el.addEventListener('lostpointercapture', end);
    el.addEventListener('pointerenter', function (ev) { if (ev.pointerType === 'mouse' && matchMedia('(hover:hover)').matches) { H.look.hover = true; H.paint(); } });
    el.addEventListener('pointerleave', function () { if (H.look.hover) { H.look.hover = false; H.paint(); } });
    el.addEventListener('focus', function () { H.look.kbd = el.matches(':focus-visible'); H.paint(); });
    el.addEventListener('blur', function () { H.look.kbd = false; H.paint(); });
  }
  /* the mouse wheel on a control: a fine step a notch, only once the pointer has been over it a moment */
  function notches(el, fn) {
    var inAt = 0, roll = 0;
    el.addEventListener('pointerenter', function () { inAt = performance.now(); roll = 0; });
    el.addEventListener('wheel', function (ev) {
      if (document.activeElement !== el && performance.now() - inAt < 250) return;
      ev.preventDefault();
      var m = ev.deltaMode === 1 ? 33 : ev.deltaMode === 2 ? 100 : 1, side = Math.abs(ev.deltaX) > Math.abs(ev.deltaY);
      roll += (side ? ev.deltaX : -ev.deltaY) * m;
      var n = roll < 0 ? Math.ceil(roll / 100) : Math.floor(roll / 100);
      if (n) { roll -= n * 100; fn(n, ev.shiftKey); }
    }, { passive: false });
  }
  R.hand = hand; R.notches = notches;

  /* ---- a drawn control: the common part --------------------------------------------------------------------- */
  /* spec: size() -> [w, h]; paint(ctx, k, S, w, h); state (object); pointer: down/move/up; keys(ev) -> bool; role;
     aria(S) -> {now, text}; touch ('none' | 'pan-y' | 'manipulation') */
  function Drawn(host, spec) {
    var el = document.createElement('div');
    el.className = 'rg ' + (spec.cls || '');
    el.tabIndex = spec.readonly ? -1 : 0;
    if (spec.role) el.setAttribute('role', spec.role);
    if (spec.label) el.setAttribute('aria-label', spec.label);
    el.style.touchAction = spec.touch || 'none';
    host.appendChild(el);
    var api = { el: el, look: { hover: false, press: false, kbd: false, off: false, end: 0 }, S: spec.state, mirrors: [], listeners: [] };
    var surf = Surface(el, spec.size, function (ctx, k, S, w, h) { spec.paint(ctx, k, S, w, h); }, 1);
    api.surf = surf;
    function full() { var o = {}; for (var a in api.S) o[a] = api.S[a]; o.L = api.look; return o; }
    api.paint = function () {
      var s = full();
      surf.draw(s);
      api.mirrors.forEach(function (m) { m.draw(s); });
      if (spec.aria) { var a = spec.aria(api.S); if (a.now !== undefined) el.setAttribute('aria-valuenow', String(a.now)); if (a.text) el.setAttribute('aria-valuetext', a.text); if (a.min !== undefined) el.setAttribute('aria-valuemin', String(a.min)); if (a.max !== undefined) el.setAttribute('aria-valuemax', String(a.max)); }
      el.classList.toggle('is-off', api.look.off);
    };
    /* a change of state: drawn and sent in this call */
    api.set = function (patch, quiet) {
      var ch = false;
      for (var a in patch) if (api.S[a] !== patch[a]) { api.S[a] = patch[a]; ch = true; }
      if (spec.ends) api.look.end = spec.ends(api.S);
      api.paint();
      if (ch && !quiet) api.listeners.forEach(function (f) { f(api.S); });
      return ch;
    };
    api.on = function (f) { api.listeners.push(f); };
    api.off = function () { return api.look.off; };
    /* the 3x: the device pixels of the control, each one drawn 3 x 3 (no smoothing): what the screen shows, enlarged */
    /* the copy at 3x (or any scale): the same painter on a canvas N times as large, so a drawing and never pixels */
    api.mirror = function (h2, N) { var m = Surface(h2, spec.size, spec.paint, N || 3); api.mirrors.push(m); m.draw(full()); return m; };
    api.still = function (h2, look, state) {      /* a state of the strip: drawn once */
      var w = document.createElement('div'); w.className = 'rg rg-still'; h2.appendChild(w);
      var s = {}; var a; for (a in api.S) s[a] = api.S[a]; if (state) for (a in state) s[a] = state[a];
      var L = { hover: false, press: false, kbd: false, off: false, end: 0 }; for (a in look) L[a] = look[a];
      if (spec.ends && !('end' in look)) L.end = spec.ends(s);
      s.L = L;
      var m = Surface(w, spec.size, spec.paint, 1); m.draw(s); return m;
    };
    /* regolatori 5: the glide of a value of the state (keys, notches, a press that chooses a place) */
    var glides = {};
    api.glide = function (key, to) {
      if (!glides[key]) glides[key] = R.glider(function (v) { var p = {}; p[key] = v; api.set(p); }, function () { return api.S[key]; });
      glides[key].go(to);
    };
    api.retarget = function (key, to) { if (glides[key]) glides[key].retarget(to); else { var p = {}; p[key] = to; api.set(p); } };
    api.goal = function (key) { return glides[key] ? glides[key].goal() : api.S[key]; };
    api.gliding = function (key) { return !!(glides[key] && glides[key].busy()); };
    api.stopGlide = function () { for (var g in glides) glides[g].stop(); };
    if (!spec.readonly) {
      hand(el, { look: api.look, off: api.off, paint: api.paint, down: function (ev, p) { if (!spec.keepGlide) api.stopGlide(); if (spec.down) spec.down(api, ev, p); }, move: function (ev, p) { if (spec.move) spec.move(api, ev, p); }, up: function (ev) { if (spec.up) spec.up(api, ev); } });
      el.addEventListener('keydown', function (ev) { if (!api.look.off && spec.keys && spec.keys(api, ev)) ev.preventDefault(); });
      if (spec.notch) notches(el, function (n, sh) { if (!api.look.off) spec.notch(api, n, sh); });
      if (spec.dbl) el.addEventListener('dblclick', function () { if (!api.look.off) spec.dbl(api); });
    }
    if (spec.ends) api.look.end = spec.ends(api.S);
    api.paint();
    return api;
  }
  R.Drawn = Drawn;
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function snapq(v, q) { return q ? Math.round(v / q) * q : v; }
  R.clamp = clamp; R.snapq = snapq;
  /* board 2: a drag moves the value by whole quanta counted from the value it grabbed, so the first change comes after a
     whole quantum of hand (2 px or more), never after half of one; a value at a stop or off the grid joins the grid of
     the quantum only when it moves */
  R.fromGrab = function (v0, pos, q) {
    if (!q) return pos;
    var n = (pos - v0) / q, m = n > 0 ? Math.floor(n + 1e-9) : Math.ceil(n - 1e-9);
    if (!m) return v0;
    var t = v0 + m * q, g = Math.round(t / q) * q;
    return Math.abs(g - t) < q / 2 ? (m > 0 ? Math.min(g, t) : Math.max(g, t)) : t;
  };
  /* THE RULE OF BOARD 2 for every continuous control: the smallest step a drag can make is the least whole multiple of
     the fine step that asks at least MINPX px of the hand (gain: units per px) */
  R.MINPX = 2;
  R.quantum = function (fine, gain) { return fine * Math.max(1, Math.ceil(R.MINPX * gain / fine - 1e-9)); };
  /* regolatori 5 (2026-12-16, Federico: «quando regolo qualcosa con i regolatori è come se tremolasse tutto e ci sono
     dei glitch»): a drag is followed CONTINUOUSLY, the value is the hand's own (only the figure written is rounded), so
     the model moves at every pixel and never waits a pixel to jump a step. A step of a key, of a notch of the mouse
     wheel or of a press is not a jump either: the value goes there in GLIDE ms (ease out), a new step heads on from
     where the value is to the new goal, and the hand takes the value where it is at once (no glide behind a drag). */
  R.GLIDE = 110;
  var REDUCED = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  /* g: an object kept by the caller; put(v) writes a value; now() reads it */
  R.glider = function (put, now) {
    var G = { to: null, from: 0, t0: 0, raf: 0 };
    function step() {
      G.raf = 0;
      if (G.to === null) return;
      var u = Math.min(1, (performance.now() - G.t0) / R.GLIDE), e = 1 - Math.pow(1 - u, 3), to = G.to;
      if (u >= 1) G.to = null; else G.raf = requestAnimationFrame(step);
      put(u >= 1 ? to : G.from + (to - G.from) * e);
    }
    return {
      go: function (to) {
        var v = now();
        if (REDUCED || v === null || !isFinite(v) || Math.abs(to - v) < 1e-9) { this.stop(); put(to); return; }
        G.from = v; G.to = to; G.t0 = performance.now();
        if (!G.raf) G.raf = requestAnimationFrame(step);
      },
      /* where the value is going (a new step adds to that), else where it is */
      /* the same glide, its end moved (a hand that drags on during it: no new start, so never behind the hand) */
      retarget: function (to) { if (G.to === null) put(to); else G.to = to; },
      goal: function () { return G.to !== null ? G.to : now(); },
      busy: function () { return G.to !== null; },
      stop: function () { if (G.raf) cancelAnimationFrame(G.raf); G.raf = 0; G.to = null; }
    };
  };

  /* ======================================================================== ICONS of the toolbar, drawn (board 3)
     On the 24-unit grid of the site, the glyph a whole number of device px, centred on a whole device px; one stroke
     of whole device px for all (1 at 100 %, 2 at 200 %), the straight ones on pixel centres; the play a filled
     triangle whose centre of area is on the centre of the button. */
  var ICONS = {
    minus: [['l', 5, 12, 19, 12]],
    plus: [['l', 5, 12, 19, 12], ['l', 12, 5, 12, 19]],
    pause: [['l', 8.5, 5.5, 8.5, 18.5], ['l', 15.5, 5.5, 15.5, 18.5]],
    reset: [['p', 4, 9, 4, 4, 9, 4], ['p', 15, 4, 20, 4, 20, 9], ['p', 20, 15, 20, 20, 15, 20], ['p', 9, 20, 4, 20, 4, 15]],
    guide: [['p', 4, 9, 4, 4, 9, 4], ['p', 15, 4, 20, 4, 20, 9], ['p', 20, 15, 20, 20, 15, 20], ['p', 9, 20, 4, 20, 4, 15], ['l', 12, 9.2, 12, 14.8], ['l', 9.2, 12, 14.8, 12]],
    spin: [['a', 12, 12, 8.8, 90, 399.5], ['p', 21.2, 2.6, 21.2, 7.8, 16, 7.8]],
    proj: [['p', 12, 2.2, 21.2, 7, 21.2, 17, 12, 21.8, 2.8, 17, 2.8, 7, 12, 2.2], ['p', 21.2, 7, 12, 12.4, 2.8, 7], ['l', 12, 12.4, 12, 21.8]],
    explode: [['l', 12, 9, 12, 3], ['p', 9.6, 5.4, 12, 3, 14.4, 5.4], ['l', 12, 15, 12, 21], ['p', 9.6, 18.6, 12, 21, 14.4, 18.6], ['l', 9, 12, 3, 12], ['p', 5.4, 9.6, 3, 12, 5.4, 14.4], ['l', 15, 12, 21, 12], ['p', 18.6, 9.6, 21, 12, 18.6, 14.4]],
    play: [['tri']],
    prev: [['p', 15, 6, 9, 12, 15, 18]],
    next: [['p', 9, 6, 15, 12, 9, 18]],
    close: [['l', 6, 6, 18, 18], ['l', 18, 6, 6, 18]]
  };
  /* Everything below is laid out in DEVICE pixels, from the middle of the canvas (Wp / 2, Hp / 2): a shape that is
     symmetric about the middle is snapped on one side and mirrored on the other, so it stays symmetric at 125 and
     150 % too; a line centred on the middle sits on it when its width has the parity of the box, else half a device
     pixel off, the least there is. */
  var TRI_C = 3.31 / 11;   /* the centre of the ink of the stroked play, from its flat side, a part of its width */
  function cD(x, lwd) { return lwd % 2 ? Math.floor(x) + 0.5 : Math.round(x); }      /* a line centre, device px */
  R.icon = function (ctx, k, name, w, h, glyph, color, ox, oy) {
    var Wp = Math.round(w * k), Hp = Math.round(h * k), mx = Wp / 2 + (ox || 0), my = Hp / 2 + (oy || 0);
    var GD = Math.round(glyph * k), u = GD / 24;
    var lwd = Math.max(1, Math.round(1.8 * u)), lw = lwd;
    function X(x) { return mx + (x - 12) * u; } function Y(y) { return my + (y - 12) * u; }
    /* an end of a straight stroke: on a whole device px; mirrored when its partner is the mirror image */
    function eX(a, b) { var v = Math.round(X(a)); return (a + b === 24 && a > b) ? 2 * mx - Math.round(X(b)) : v; }
    function eY(a, b) { var v = Math.round(Y(a)); return (a + b === 24 && a > b) ? 2 * my - Math.round(Y(b)) : v; }
    function lC(v, half) { var c = cD(v, lwd); return c; }
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    (ICONS[name] || []).forEach(function (p) {
      ctx.beginPath();
      if (p[0] === 'l') {
        var x1, y1, x2, y2;
        ctx.lineCap = 'butt';
        if (p[1] === p[3]) { x1 = x2 = lC(X(p[1])); y1 = eY(p[2], p[4]); y2 = eY(p[4], p[2]); }
        else if (p[2] === p[4]) { y1 = y2 = lC(Y(p[2])); x1 = eX(p[1], p[3]); x2 = eX(p[3], p[1]); }
        else { x1 = X(p[1]); y1 = Y(p[2]); x2 = X(p[3]); y2 = Y(p[4]); ctx.lineCap = 'round'; }
        ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); ctx.lineCap = 'round';
      } else if (p[0] === 'p') {
        for (var i = 1; i < p.length; i += 2) {
          var x = X(p[i]), y = Y(p[i + 1]);
          var vx = (i > 1 && p[i] === p[i - 2]) || (i + 2 < p.length && p[i] === p[i + 2]), hy = (i > 1 && p[i + 1] === p[i - 1]) || (i + 2 < p.length && p[i + 1] === p[i + 3]);
          if (vx) x = p[i] > 12 ? 2 * mx - lC(2 * mx - x) : lC(x);
          if (hy) y = p[i + 1] > 12 ? 2 * my - lC(2 * my - y) : lC(y);
          if (i === 1) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();
      } else if (p[0] === 'a') {
        ctx.arc(X(p[1]), Y(p[2]), p[3] * u, (p[4] - 90) * Math.PI / 180, (p[5] - 90) * Math.PI / 180); ctx.stroke();
      } else if (p[0] === 'tri') {
        /* the play of the site (M8 5.2v13.6L19 12z, stroked): the flat side on a pixel centre, chosen of the two
           around the place that puts the centre of the ink (3.31 units from the flat side, round joins) nearest the
           middle; the apex on the middle row, top and bottom mirrored */
        /* regolatori 4 (2026-12-16): the apex free within 0.75 device px of its place, so that the flat side on a
           pixel centre and the centre of the ink on the middle hold together (the centre of the ink moves with the
           width, TRI_C of it from the flat side): under 0.3 device px at every ratio */
        var t = mx - TRI_C * 11 * u, xc = cD(t, lwd), best = null;
        [xc - 1, xc, xc + 1].forEach(function (x0) {
          var w = Math.max(11 * u - 0.75, Math.min(11 * u + 0.75, (mx - x0) / TRI_C)), e = Math.abs(x0 + TRI_C * w - mx);
          if (!best || e < best.e - 1e-6 || (Math.abs(e - best.e) <= 1e-6 && Math.abs(w - 11 * u) < Math.abs(best.w - 11 * u))) best = { x0: x0, w: w, e: e };
        });
        var hh = Math.round(6.8 * u);
        ctx.moveTo(best.x0, my - hh); ctx.lineTo(best.x0, my + hh); ctx.lineTo(best.x0 + best.w, my); ctx.closePath(); ctx.stroke();
      }
    });
    ctx.restore();
  };
  R.iconStroke = function (k, glyph) { return Math.max(1, Math.round(1.8 * Math.round(glyph * k) / 24)); };
  /* the play of a figure: a filled triangle 7 x 8, its centre of area on the middle of the disc, flat side on a whole
     device px, top and bottom mirrored; the stop a square of 6, its side of the parity of the disc so it is centred */
  R.figTri = function (ctx, k, w, h, playing, color) {
    var Wp = Math.round(w * k), Hp = Math.round(h * k), mx = Wp / 2, my = Hp / 2;
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = color;
    function par(v, P) { var r = Math.round(v); return (r - P) % 2 ? (v > r ? r + 1 : r - 1) : r; }
    if (playing) { var sw = par(6 * k, Wp), sh = par(6 * k, Hp); ctx.fillRect((Wp - sw) / 2, (Hp - sh) / 2, sw, sh); ctx.restore(); return; }
    /* the width chosen of 7k and the whole device px around it so that the centre of area (a third of the width from
       the flat side) falls nearest the middle: under half a device px at every ratio (1.5: 10 px, 0.33 off) */
    var tw = 7 * k, x0 = Math.round(mx - tw / 3), th = par(8 * k, Hp), y0 = (Hp - th) / 2;
    [Math.floor(7 * k), Math.ceil(7 * k), 7 * k].forEach(function (w2) { var a = Math.round(mx - w2 / 3); if (Math.abs(a + w2 / 3 - mx) < Math.abs(x0 + tw / 3 - mx) - 1e-6) { tw = w2; x0 = a; } });
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x0 + tw, my); ctx.lineTo(x0, Hp - y0); ctx.closePath(); ctx.fill();
    ctx.restore();
  };
  root.Regs = R;
})(window);

/* THE FAMILY OF BOARD 2 (controls_fix, 2026-12-16): one hand for every drawn regulator. Loaded after regs2.js, it
   adds the common measures and the light, and replaces the drawn controls of board 1 (stick, crank, selector, map)
   and adds the tape (straight and curved) and the quadrant.
   One language: fills only, no outline; a SEAT (a hole of the page fill, --surface-0) where something moves; a PLATE
   or a WELL in the fill of a resting control (--control); a BODY (knob, arm, grip, pin) a step lighter, lit by one
   light from the top left with Lambert plus a soft highlight, computed per device pixel or per gradient stop from
   the normal of the shape (sphere, dish, flat face with a bevel, cylinder), never a gradient by eye. One measure for
   the ticks (TICK: 3, 5, 7 px long, one device px wide below 200 %), one for a rail (RAIL 4), one index: the point
   6 x 4 in the accent of the wheel, the only accent of a control. Figures in the font of the site at --fs-xs, every
   NUMGAP px at most. Every continuous control: the smallest step a drag can make asks at least R.MINPX px of the hand,
   the whole travel at most about STROKE px; the pointer is captured, so a drag counts outside the control too. */
(function (R) {
  'use strict';
  var col = R.col, mix = R.mix, tk = R.tk, E = R.E, clamp = R.clamp, snapq = R.snapq, rr = R.rr, disc = R.disc, RAD = Math.PI / 180;
  /* tokens in px, cached: R.px lays out an element, a painter must never do that */
  var pxc = {}, px0 = R.px, FONT = null;
  R.px = function (n) { var v = pxc[n]; if (v === undefined) v = pxc[n] = px0(n); return v; };
  R.chip = function () { return { w: R.px('--chip-w'), h: R.px('--chip-h') }; };
  window.addEventListener('resize', function () { pxc = {}; FONT = null; }, true);
  /* ======================================================================= THE STYLE SHEET OF EVERY REGULATOR
     (board 3) one table, read by every painter and by the CSS of the board (custom properties written at load); no
     painter keeps a measure of its own. Lengths in CSS px. */
  var STYLE = R.STYLE = {
    NUM_SIZE: '--fs-xs',          /* the one size of every figure and letter of a regulator (the chips' size) */
    NUM_WEIGHT: 400,              /* one weight: the chosen value is told by its tone, never by bold */
    NUM_TONE: '--text-3',         /* a figure of a scale, a station not chosen */
    NUM_ON: '--text-1',           /* the figure of the chosen station */
    NUM_OUT: ['--text-4', 0.55],  /* a figure outside the reachable travel */
    GAP: 4,                       /* the least white between a figure and anything else: tick, edge, index, figure */
    TICK: [3, 5, 7],              /* unit, 5 units, 10 units */
    TICK_INK: [0.5, 0.75, 1],     /* their ink, of --text-4 */
    TICK_TONE: '--text-4',
    TICK_W: 1,                    /* in DEVICE px below 200 %, two at 200 % and over: always whole device px */
    RAIL: 4,                      /* a rail (the slot of the pins) */
    NEEDLE: 2.5,                  /* a needle, a link, a pointer arm */
    TIP: [6, 4],                  /* the index, in --accent: the point of the wheel */
    R_SEAT: 3, R_PLATE: 2,        /* corner radii of a seat (a window) and of what slides in it */
    ROUND: 50,                    /* the one diameter of the round regulators (stick, crank) */
    ARC_R: 230,                   /* the one radius of every curved scale: the curved tapes look alike whatever their range */
    LIGHT: [-0.5, -0.6, 0.62],    /* from the top left, toward the eye */
    LIP: 0.35,                    /* the lower lip of a seat: --control toward --control-hover */
    /* the lit materials: [dark end, light end] as [token, token, mix], ambient, highlight */
    TONE: {
      knob:  { dk: ['--control', '--surface-0', 0.2], lt: ['--control-hover', '--text-3', 0.46], amb: 0.22, spk: 0.32 },
      metal: { dk: ['--control', '--surface-0', 0.1], lt: ['--control-hover', '--text-3', 0.3], amb: 0.22, spk: 0.2 },
      well:  { dk: ['--surface-0', '--control', 0.15], lt: ['--control', '--control-hover', 0.5], amb: 0.3, spk: 0.06 },
      plate: { dk: ['--surface-0', '--control', 0.5], lt: ['--control', '--control-hover', 0.55], amb: 0.35, spk: 0.06 },
      tape:  { dk: ['--surface-0', '--control', 0.4], lt: ['--control', '--control-hover', 0.6], amb: 0.4, spk: 0.06 }
    }
  };
  var F = R.F = { TICK: STYLE.TICK, RAIL: STYLE.RAIL, TIP: STYLE.TIP, TIPZ: STYLE.TIP[1], NUMGAP: 40, STROKE: 480, GAP: STYLE.GAP };
  function font() { if (!FONT) FONT = STYLE.NUM_WEIGHT + ' ' + R.px(STYLE.NUM_SIZE) + 'px ' + getComputedStyle(document.body).fontFamily; return FONT; }
  function capH() { return 0.7 * R.px(STYLE.NUM_SIZE); }
  function tw(k) { return Math.max(1, Math.floor(k + 0.01)); }
  F.font = font; F.tw = tw;

  /* ---------------------------------------------------------------------------------------------- the light */
  function nrm(v) { var l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }
  var LD = nrm(STYLE.LIGHT), HV = nrm([LD[0], LD[1], LD[2] + 1]);
  /* the ends of a lit material: dk where the light does not reach, lt in full light */
  function tones(kind, look) {
    look = look || {};
    var t = STYLE.TONE[kind] || STYLE.TONE.tape, dk = mix(t.dk[0], t.dk[1], t.dk[2]), lt = mix(t.lt[0], t.lt[1], t.lt[2]), spk = t.spk, amb = t.amb;
    if (look.off) { lt = mix(dk, lt, 0.45); spk *= 0.2; }
    else if ((kind === 'knob' || kind === 'metal') && (look.hover || look.press)) lt = mix(lt, '--text-2', 0.18);
    return { dk: dk, lt: lt, sp: tk('--text-1'), spk: spk, amb: amb };
  }
  function shadeAt(T, n) {
    var d = n[0] * LD[0] + n[1] * LD[1] + n[2] * LD[2], h = n[0] * HV[0] + n[1] * HV[1] + n[2] * HV[2];
    var i = T.amb + (1 - T.amb) * (d > 0 ? d : 0), s = h > 0 ? Math.pow(h, 22) * T.spk : 0;
    return [T.dk[0] + (T.lt[0] - T.dk[0]) * i + T.sp[0] * s, T.dk[1] + (T.lt[1] - T.dk[1]) * i + T.sp[1] * s, T.dk[2] + (T.lt[2] - T.dk[2]) * i + T.sp[2] * s];
  }
  /* normals of a unit disc (u right, v down, z to the eye) */
  var N = {
    sphere: function (u, v) { return [u, v, Math.sqrt(Math.max(0, 1 - u * u - v * v))]; },
    dome: function (u, v) { return nrm([0.8 * u, 0.8 * v, Math.sqrt(Math.max(0.05, 1 - 0.64 * (u * u + v * v)))]); },
    dish: function (u, v) { var q = Math.hypot(u, v); return q > 0.9 ? nrm([u * 1.6, v * 1.6, 1]) : nrm([-0.5 * u, -0.5 * v, 1]); },
    flat: function (b) { return function (u, v) { var q = Math.hypot(u, v); if (q < 1 - b) return [0, 0, 1]; var t = Math.min(1, (q - 1 + b) / b) * 1.1; return nrm([u / q * t, v / q * t, 1]); }; },
    tilt: function (n0, b) { return function (u, v) { var q = Math.hypot(u, v); if (q < 1 - b) return n0; var t = Math.min(1, (q - 1 + b) / b) * 0.9; return nrm([n0[0] + u / q * t, n0[1] + v / q * t, n0[2]]); }; }
  };
  F.N = N; F.tones = tones;
  /* a lit ellipse (cx, cy, rx, ry in CSS px of the control), painted per device pixel, 4 x 4 samples on the edge */
  var TMP = document.createElement('canvas'), TX = TMP.getContext('2d');
  function litDisc(ctx, k, cx, cy, rx, ry, T, nf, alpha) {
    recDisc(cx, cy, Math.max(rx, ry));
    var X = cx * k, Y = cy * k, RX = rx * k, RY = ry * k;
    var x0 = Math.floor(X - RX) - 1, y0 = Math.floor(Y - RY) - 1, W = Math.ceil(X + RX) + 2 - x0, H = Math.ceil(Y + RY) + 2 - y0;
    if (W <= 0 || H <= 0 || RX <= 0 || RY <= 0) return;
    if (TMP.width < W || TMP.height < H) { TMP.width = Math.max(TMP.width, W); TMP.height = Math.max(TMP.height, H); }
    var img = TX.createImageData(W, H), d = img.data, e = 1.5 / Math.min(RX, RY), lo = (1 - e) * (1 - e), hi = (1 + e) * (1 + e), A = 255 * (alpha === undefined ? 1 : alpha);
    for (var py = 0; py < H; py++) for (var px = 0; px < W; px++) {
      var u = (x0 + px + 0.5 - X) / RX, v = (y0 + py + 0.5 - Y) / RY, q = u * u + v * v, cov = 1;
      if (q > hi) continue;
      if (q > lo) {
        cov = 0;
        for (var j = 0; j < 4; j++) for (var i = 0; i < 4; i++) { var a = (x0 + px + (i + 0.5) / 4 - X) / RX, b = (y0 + py + (j + 0.5) / 4 - Y) / RY; if (a * a + b * b <= 1) cov++; }
        if (!cov) continue; cov /= 16;
        var r = Math.sqrt(q); if (r > 0.999) { u /= r * 1.001; v /= r * 1.001; }
      }
      var c = shadeAt(T, nf(u, v)), o = 4 * (py * W + px);
      d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = A * cov;
    }
    TX.putImageData(img, 0, 0);
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(TMP, 0, 0, W, H, x0, y0, W, H); ctx.restore();
  }
  F.litDisc = litDisc;
  /* the soft shadow a body throws on what it stands on: a Gaussian fall-off, offset away from the light */
  function shadow(ctx, cx, cy, r, a) {
    var g = ctx.createRadialGradient(cx + 1, cy + 1.4, 0, cx + 1, cy + 1.4, r * 1.45), s0 = tk('--surface-0');
    for (var i = 0; i <= 8; i++) { var t = i / 8; g.addColorStop(t, col(s0, (a || 0.7) * Math.exp(-3.2 * t * t) * (1 - t))); }
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx + 1, cy + 1.4, r * 1.45, 0, 2 * Math.PI); ctx.fill();
  }
  F.shadow = shadow;
  /* a bar (an arm, a needle, a link): a rounded stroke whose shade across it is that of a flattened cylinder */
  function bar(ctx, x1, y1, x2, y2, w, T, flat) {
    var L = Math.hypot(x2 - x1, y2 - y1) || 1, ax = -(y2 - y1) / L, ay = (x2 - x1) / L, mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
    var g = ctx.createLinearGradient(mx - ax * w / 2, my - ay * w / 2, mx + ax * w / 2, my + ay * w / 2), f = flat === undefined ? 0.75 : flat;
    for (var i = 0; i <= 12; i++) { var t = -1 + i / 6, s = t * (1 - f) + (Math.abs(t) > 0.7 ? Math.sign(t) * (Math.abs(t) - 0.7) / 0.3 * f : 0); g.addColorStop(i / 12, col(shadeAt(T, nrm([s * ax, s * ay, Math.sqrt(Math.max(0.02, 1 - s * s))])))); }
    ctx.strokeStyle = g; ctx.lineWidth = w; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    recSeg(x1, y1, x2, y2, w / 2);
  }
  F.bar = bar;
  /* the index: the point of the wheel, 6 x 4, apex at (x, y); ang the way the apex points (0 down, PI up, else any) */
  function tip(ctx, k, x, y, ang, off, free) {
    var w = F.TIP[0], h = F.TIP[1], c = col(off ? '--text-4' : '--accent');
    ctx.save(); ctx.fillStyle = c; ctx.beginPath();
    if (!ang || Math.abs(ang - Math.PI) < 1e-9) {
      var s = ang ? -1 : 1, X = free ? x * k : Math.round(x * k * 2) / 2, Y = Math.round(y * k), hw = w * k / 2, hh = Math.round(h * k);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.moveTo(X - hw, Y - s * hh); ctx.lineTo(X + hw, Y - s * hh); ctx.lineTo(X, Y);
    } else {
      ctx.translate(x, y); ctx.rotate(ang);
      ctx.moveTo(-w / 2, -h); ctx.lineTo(w / 2, -h); ctx.lineTo(0, 0);
    }
    ctx.closePath(); ctx.fill(); ctx.restore();
    var sa = Math.sin(ang || 0), ca = Math.cos(ang || 0), P = function (u, v) { return [x + u * ca - v * sa, y + u * sa + v * ca]; }, A = P(-w / 2, -h), B = P(w / 2, -h);
    recSeg(A[0], A[1], B[0], B[1]); recSeg(B[0], B[1], x, y); recSeg(x, y, A[0], A[1]);
  }
  F.tip = tip;
  /* a tick across x (vertical), on whole device px */
  /* free: a tick of a scale that moves with the value, placed where it is (antialiased) and never on the nearest pixel,
     so it runs smoothly instead of in pixel steps (regolatori 5) */
  function vtick(ctx, k, x, y0, y1, c, free) {
    var t = tw(k), X = free ? x * k - t / 2 : Math.round(x * k - t / 2);
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = c; ctx.fillRect(X, Math.round(y0 * k), t, Math.round(y1 * k) - Math.round(y0 * k)); ctx.restore();
    recSeg((X + t / 2) / k, Math.round(y0 * k) / k, (X + t / 2) / k, Math.round(y1 * k) / k, t / 2 / k);
  }
  function rtick(ctx, k, cx, cy, a, r0, r1, c) {        /* radial, a clockwise from 12 o'clock, radians */
    var s = Math.sin(a), q = Math.cos(a);
    ctx.strokeStyle = c; ctx.lineWidth = tw(k) / k; ctx.lineCap = 'butt';
    ctx.beginPath(); ctx.moveTo(cx + r0 * s, cy - r0 * q); ctx.lineTo(cx + r1 * s, cy - r1 * q); ctx.stroke();
    recSeg(cx + r0 * s, cy - r0 * q, cx + r1 * s, cy - r1 * q, tw(k) / k / 2);
  }
  /* board 3, measuring only: the record of a paint. Every figure's INK box (from the outlines of its glyphs, as the
     font draws them) and every other mark (ticks, edges, needles, the index, discs), in CSS px of the control. A
     figure with a scope (the label of the map, in its pill) is compared only with the marks of its scope. */
  F.rec = null;
  function recNum(b, sc) { if (F.rec) F.rec.push(['n', b, sc || '']); }
  function recSeg(x1, y1, x2, y2, hw, sc) { if (F.rec) F.rec.push(['s', [x1, y1, x2, y2, hw || 0], sc || '']); }
  function recDisc(x, y, r) { if (F.rec) F.rec.push(['d', [x, y, r], '']); }
  function recRect(x0, y0, x1, y1, sc) { recSeg(x0, y0, x1, y0, 0, sc); recSeg(x1, y0, x1, y1, 0, sc); recSeg(x1, y1, x0, y1, 0, sc); recSeg(x0, y1, x0, y0, 0, sc); }
  F.recSeg = recSeg; F.recDisc = recDisc; F.recRect = recRect;
  /* the ink box of a figure */
  function inkBox(ctx, t) {
    ctx.font = font(); var m = ctx.measureText(t);
    return { l: m.actualBoundingBoxLeft, r: m.actualBoundingBoxRight, a: m.actualBoundingBoxAscent, d: m.actualBoundingBoxDescent, w: m.actualBoundingBoxLeft + m.actualBoundingBoxRight, h: m.actualBoundingBoxAscent + m.actualBoundingBoxDescent };
  }
  /* THE one way a figure is written: its ink centred on (x, y), the pen on whole device px; returns the ink box */
  function fig(ctx, k, t, x, y, c, alpha, sc, free) {
    var b = inkBox(ctx, t), X = (x - (b.r - b.l) / 2), Y = (y + (b.a - b.d) / 2);
    if (!free) { X = Math.round(X * k) / k; Y = Math.round(Y * k) / k; }
    if (alpha === 0) return [X - b.l, Y - b.a, X + b.r, Y + b.d];
    ctx.fillStyle = c; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    var ga = ctx.globalAlpha; if (alpha != null) ctx.globalAlpha = ga * alpha; ctx.fillText(t, X, Y); ctx.globalAlpha = ga;
    var box = [X - b.l, Y - b.a, X + b.r, Y + b.d]; if (alpha == null || alpha > 0.05) recNum(box, sc); return box;
  }
  /* a figure set off a point along a unit direction: its ink starts GAP beyond the point */
  function figOff(ctx, k, t, ax, ay, ex, ey, c) {
    var b = inkBox(ctx, t), d = STYLE.GAP + Math.abs(ex) * b.w / 2 + Math.abs(ey) * b.h / 2;
    return fig(ctx, k, t, ax + ex * d, ay + ey * d, c);
  }
  function num(ctx, k, t, x, y, align, c, alpha) { return fig(ctx, k, t, x, y, c, alpha); }   /* y: the middle of the ink */
  F.fig = fig; F.figOff = figOff; F.inkBox = inkBox;
  F.vtick = vtick; F.rtick = rtick; F.num = num;
  var TA = STYLE.TICK_INK;
  function tickKind(u, mid, major) { var e = 1e-6; if (Math.abs(u / major - Math.round(u / major)) < e) return 2; if (mid && Math.abs(u / mid - Math.round(u / mid)) < e) return 1; return 0; }
  /* a seat cut into the column (surface-2): the hollow in the page fill, and its lower lip, which faces the light, one
     device px lighter all along the bottom (the same shape one device px lower, under it): without the lip a seat of
     #0D0D0F on #121216 is dark on dark and vanishes */
  function seat(ctx, k, x, y, w, h, r) {
    var X0 = E(x, k), Y0 = E(y, k), W = E(x + w, k) - X0, H = E(y + h, k) - Y0;
    ctx.fillStyle = col(mix('--control', '--control-hover', 0.35)); rr(ctx, X0, Y0 + 1 / k, W, H, r); ctx.fill();
    ctx.fillStyle = col('--surface-0'); rr(ctx, X0, Y0, W, H, r); ctx.fill();
  }
  F.seat = seat;
  /* the lateral fall-off of a band seen through a window (as the drum of the wheel): Lambert of a cylinder of radius
     R = half / sin(TM); drawn as the page fill over it, so ticks and figures fade with it */
  function falloff(ctx, x0, y0, w, h, TM, keep) {
    var g = ctx.createLinearGradient(x0, 0, x0 + w, 0), R2 = (w / 2) / Math.sin(TM), s0 = tk('--surface-0');
    for (var i = 0; i <= 16; i++) { var x = -w / 2 + w * i / 16, th = Math.asin(clamp(x / R2, -1, 1)), sh = keep + (1 - keep) * Math.pow(Math.cos(th), 1.3); g.addColorStop(i / 16, col(s0, 1 - sh)); }
    ctx.fillStyle = g; ctx.fillRect(x0, y0, w, h);
  }
  /* a geared drag: dx (or the move along a tangent) in px to value, continuous (regolatori 5: the hand's own value,
     the scale and the model move at every pixel; only the figure on the line is rounded) */
  function geared(a, o, du, ev, fr) {
    var g = (ev && ev.shiftKey) ? o.gain / 4 : o.gain, f = fr();
    a.__pos = clamp(a.__pos + du * g, f[0], f[1]);
    a.set({ v: a.__pos });
  }
  /* a step of a key or a notch: on the grid of the fine change, counted from where the value is going, reached in a
     glide */
  function keysLinear(a, ev, o, fr) {
    var n = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[ev.key], f = fr(), put = function (v) { a.glide('v', clamp(snapq(clamp(v, f[0], f[1]), o.fine), f[0], f[1])); };
    if (n) { put(a.goal('v') + n * o.fine * (ev.shiftKey ? 10 : 1)); return true; }
    if (ev.key === 'PageUp' || ev.key === 'PageDown') { put(a.goal('v') + (ev.key === 'PageUp' ? 1 : -1) * o.step); return true; }
    if (ev.key === 'Home' || ev.key === 'End') { put(ev.key === 'Home' ? f[0] : f[1]); return true; }
    return false;
  }

  /* ============================================================================= THE TAPE (straight and curved)
     A scale that runs under a fixed index, seen through a window as tall as a chip; the hand takes the scale and the
     number under the finger stays under the finger (o.pxu px of scale and of hand per unit). Straight: a linear
     travel (platform Z). Curved: a goniometer, the scale printed on the edge of a disc of radius pxu * 180 / PI, so
     an angle reads as an angle (IMTOP tilt, platform joints). The scale exists between the two mechanical stops: at
     a stop its end is in the window. What the frame does not let it reach now is dimmed. */
  R.tape = function (host, o) {
    var curved = !!o.curved;
    o.gain = -1 / o.pxu;                                 /* drag right: the scale goes right, smaller under the index */
    /* curved: the window is a band bent on the same disc (its sag added to the height), so the figures at the ends
       stay inside it */
    /* a page may give the arc its own radius (data-arc-r): the platform's joints, flatter so the column fits */
    var ARC = o.arcR || STYLE.ARC_R;
    function sag(w) { var Rc = ARC; return curved ? Math.ceil(Rc - Math.sqrt(Rc * Rc - w * w / 4)) : 0; }
    /* the window: its edge, the long tick, GAP, the figures, GAP, the edge (board 3: the figures never touch) */
    function winH() { var b = inkBox(TX, '−00'), Rc = ARC, cw = R.chip().w, fm = Math.asin(cw / 2 / Rc); return Math.ceil(2.5 + STYLE.TICK[2] + 2 * STYLE.GAP + b.h + (curved ? (STYLE.GAP + b.h) * (1 / Math.cos(fm) - 1) + b.w / 2 * Math.sin(fm) + 1 : 0)); }
    function size() { var c = R.chip(); return [c.w, F.TIPZ + winH() + sag(c.w)]; }
    function fr() { return o.free ? o.free() : [o.lo, o.hi]; }
    function paint(ctx, k, S, w, h) {
      var L = S.L, y0 = F.TIPZ, H = h - y0 - sag(w), xc = w / 2, f = fr(), v = S.v, T = tones('tape', L), i;
      if (!curved) recRect(1, y0 + 1, w - 1, y0 + H - 1);
      if (L.hover || L.press) T.lt = mix(T.lt, '--control-hover', 0.5);
      var Rc = ARC, AU = o.pxu / Rc, cy = y0 + 1 + Rc, ac = 0;   /* AU: radians a unit of the scale */
      if (curved) {                                      /* an annular sector: outer radius Rc + 1, H thick */
        var al = Math.asin((w / 2) / (Rc + 1)), band = function (r0, r1, a) { ctx.beginPath(); ctx.arc(xc, cy, r0, -Math.PI / 2 - a, -Math.PI / 2 + a); ctx.arc(xc, cy, r1, -Math.PI / 2 + a, -Math.PI / 2 - a, true); ctx.closePath(); };
        ctx.fillStyle = col('--surface-0'); band(Rc + 1, Rc + 1 - H, al); ctx.fill();
        ac = Math.asin((w / 2 - 1) / Rc);
        ctx.save(); band(Rc, Rc + 2 - H, ac); ctx.clip();
        if (F.rec) [Rc, Rc + 2 - H].forEach(function (rr0) { for (var j = 0; j < 24; j++) { var t0 = -ac + 2 * ac * j / 24, t1 = -ac + 2 * ac * (j + 1) / 24; recSeg(xc + rr0 * Math.sin(t0), cy - rr0 * Math.cos(t0), xc + rr0 * Math.sin(t1), cy - rr0 * Math.cos(t1)); } });
        if (F.rec) [-ac, ac].forEach(function (t0) { recSeg(xc + Rc * Math.sin(t0), cy - Rc * Math.cos(t0), xc + (Rc + 2 - H) * Math.sin(t0), cy - (Rc + 2 - H) * Math.cos(t0)); });
      } else {
        seat(ctx, k, 0, y0, w, H, 3);
        ctx.save(); rr(ctx, E(1, k), E(y0 + 1, k), E(w - 1, k) - E(1, k), E(y0 + H - 1, k) - E(y0 + 1, k), 2); ctx.clip();
      }
      function P(u, r) { var a = (u - v) * AU; return [xc + r * Math.sin(a), cy - r * Math.cos(a)]; }
      /* the body of the scale, lit flat; outside the free travel a step darker */
      function body(u0, u1, c) {
        ctx.fillStyle = c; ctx.beginPath();
        if (curved) { ctx.moveTo(xc, cy); ctx.arc(xc, cy, Rc + 2, (u0 - v) * AU - Math.PI / 2, (u1 - v) * AU - Math.PI / 2); ctx.closePath(); }
        else { var xa = xc + (u0 - v) * o.pxu, xb = xc + (u1 - v) * o.pxu; ctx.rect(E(xa, k), y0, E(xb, k) - E(xa, k), H); }
        ctx.fill();
      }
      var ext = 2 / o.pxu;
      body(o.lo - ext, o.hi + ext, col(T.lt));
      var dim = col(mix(T.lt, '--surface-0', 0.45));
      if (f[0] > o.lo) body(o.lo - ext, f[0], dim);
      if (f[1] < o.hi) body(f[1], o.hi + ext, dim);
      /* ticks and figures */
      var half = (w / 2 + 4) / o.pxu, i0 = Math.ceil((Math.max(o.lo, v - half) - 1e-9) / o.minor), i1 = Math.floor((Math.min(o.hi, v + half) + 1e-9) / o.minor);
      var c4 = tk(STYLE.TICK_TONE), yN = y0 + 1 + STYLE.TICK[2] + STYLE.GAP + 0.5 + inkBox(ctx, '0').h / 2;
      for (i = i0; i <= i1; i++) {
        var u = i * o.minor, kd = tickKind(u, o.mid, o.major), out = u < f[0] - 1e-9 || u > f[1] + 1e-9, al = TA[kd] * (out ? 0.4 : 1) * (L.off ? 0.6 : 1);
        if (curved) rtick(ctx, k, xc, cy, (u - v) * AU, Rc, Rc - F.TICK[kd], col(c4, al));
        else vtick(ctx, k, xc + (u - v) * o.pxu, y0 + 1, y0 + 1 + F.TICK[kd], col(c4, al), true);
        if (Math.abs(u / o.every - Math.round(u / o.every)) < 1e-6) {
          var p = curved ? P(u, Rc - 1 - STYLE.TICK[2] - (STYLE.GAP + 0.5 + inkBox(ctx, '0').h / 2) / Math.cos((u - v) * AU)) : [xc + (u - v) * o.pxu, yN], tx = o.lab ? o.lab(u) : String(Math.round(u));
          /* a figure fades out as it nears a side of the window, gone 3 px before it: never cut, never touching */
          var bx = inkBox(ctx, tx), ge;
          if (curved) {                                   /* the least distance of a corner of the ink to a radial side */
            ge = 1e9; [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (q) { var X = p[0] + q[0] * bx.w / 2 - xc, Y = cy - (p[1] + q[1] * bx.h / 2), r = Math.hypot(X, Y), ph = Math.atan2(X, Y); ge = Math.min(ge, r * Math.sin(ac - Math.abs(ph))); });
          } else ge = Math.min(p[0] - bx.w / 2 - 1, w - 1 - (p[0] + bx.w / 2));
          var fa = clamp((ge - STYLE.GAP) / 6, 0, 1);
          fig(ctx, k, tx, p[0], p[1], col(out ? STYLE.NUM_OUT[0] : STYLE.NUM_TONE, out ? STYLE.NUM_OUT[1] : 1), fa, '', true);
        }
      }
      falloff(ctx, 1, y0 + 1, w - 2, h - y0 - 2, 52 * RAD, 0.3);
      ctx.restore();
      tip(ctx, k, xc, y0, 0, L.off);
      if (L.kbd) R.ringR(ctx, 0, y0 - 3, w, h - y0 + 3, 5, k);
    }
    var api = R.Drawn(host, { cls: curved ? 'rg-tape is-curved' : 'rg-tape', label: o.label, role: 'slider', size: size, paint: paint, state: { v: o.v }, touch: 'pan-y',
      ends: function (S) { var f = fr(); return S.v <= f[0] + 1e-9 ? -1 : S.v >= f[1] - 1e-9 ? 1 : 0; },
      aria: function (S) { return { now: S.v, min: fr()[0], max: fr()[1], text: o.fmt(S.v) }; },
      down: function (a, ev) { a.__x = ev.clientX; a.__pos = a.S.v; a.__v0 = a.S.v; },
      move: function (a, ev) { var dx = ev.clientX - a.__x; if (!dx) return; a.__x = ev.clientX; geared(a, o, dx, ev, fr); },
      keys: function (a, ev) { return keysLinear(a, ev, o, fr); },
      notch: function (a, n, sh) { var f = fr(); a.glide('v', clamp(snapq(a.goal('v') + n * o.fine * (sh ? 10 : 1), o.fine), f[0], f[1])); },
      dbl: function (a) { a.glide('v', o.home); }
    });
    return api;
  };

  /* ===================================================================================================== THE STICK
     Two axes of position. The pose is a function of where the hand is only: o.G px of hand per degree of tilt in
     every direction, the rim is the real stop of that direction (o.lim), let go it comes back in BACK ms (the one
     animation of the family). A: a round well, the knob a sphere; the rim is the stop. B: the well is the shape of the
     real stops (14 to 55 degrees with the direction), rings every 10 degrees, a smaller knob. State: x, y, the share
     of the stop (as board 1). */
  R.stick = function (host, o) {
    o = o || {};
    var BACK = 130, back = null, raf = 0, G = o.G || 2, MAX = o.max || 55.5;
    function size() { var c = R.chip(); return [3 * c.h, STYLE.ROUND + 2]; }
    function lim(th) { return o.lim ? o.lim(th) : MAX; }
    function paint(ctx, k, S, w, h) {
      var c = R.chip(), cx = w / 2, cy = h / 2, L = S.L, r = STYLE.ROUND / 2, d = Math.min(1, Math.hypot(S.x, S.y)), th = Math.atan2(S.y, S.x), t = d * lim(th / RAD), kx, ky, rk;
      {
        litDisc(ctx, k, cx, cy, r, r, tones('well', L), N.dish);
        rk = c.h / 2; var T = r - rk - 1.5;
        if (d > 0.999 && !L.off) {
          ctx.strokeStyle = col(mix('--control-hover', '--text-4', 0.35)); ctx.lineWidth = 1.5; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.arc(cx, cy, r - 1.2, -th - 0.5, -th + 0.5); ctx.stroke();
        }
        kx = cx + d * T * Math.cos(th); ky = cy - d * T * Math.sin(th);
      }
      shadow(ctx, kx, ky, rk, 0.75);
      litDisc(ctx, k, kx, ky, rk, rk, tones('knob', L), N.dome);
      disc(ctx, kx, ky, 1.75, col(L.off ? '--text-4' : '--accent'));
      if (L.kbd) R.ring(ctx, cx, cy, w / 2, k);
    }
    function pose(hx, hy) {                               /* hand vector (px, y up) to the state */
      var th = Math.atan2(hy, hx), m = lim(th / RAD), t = Math.min(Math.hypot(hx, hy) / G, m), d = m ? t / m : 0;
      return { x: d * Math.cos(th), y: d * Math.sin(th) };
    }
    var api = R.Drawn(host, { cls: 'rg-stick', label: o.label, role: 'group', size: size, paint: paint, state: { x: 0, y: 0 }, touch: 'none',
      aria: function (S) { return { text: o.text ? o.text(S) : '' }; },
      down: function (a, ev) {
        stopBack();
        var d = Math.hypot(a.S.x, a.S.y), th = Math.atan2(a.S.y, a.S.x), m = lim(th / RAD) * G * d;   /* taken where it is */
        a.__o = [ev.clientX - m * Math.cos(th), ev.clientY + m * Math.sin(th)];
      },
      move: function (a, ev) { a.set(pose(ev.clientX - a.__o[0], -(ev.clientY - a.__o[1]))); },
      up: function (a) { letGo(a); },
      keys: function (a, ev) {
        var A = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[ev.key];
        if (!A) return false;
        var busy = kg && kg.busy(), b0 = busy ? kTo : [a.S.x, a.S.y];
        stopBack();
        var s = ev.shiftKey ? 0.25 : 1, x = A[0] ? A[0] * s : b0[0], y = A[1] ? A[1] * s : b0[1], d = Math.hypot(x, y);
        if (d > 1) { x /= d; y /= d; }
        if (busy && Math.abs(kTo[0] - x) < 1e-9 && Math.abs(kTo[1] - y) < 1e-9) return true;    /* the key held: on its way */
        keyGo(a, x, y);
        return true;
      }
    });
    api.el.addEventListener('keyup', function (ev) { if (/^Arrow/.test(ev.key)) letGo(api); });
    /* regolatori 5: an arrow takes the knob to the rim in a glide of R.GLIDE (both axes in one step, one pose a frame),
       never a jump */
    var kg = null, kFrom = [0, 0], kTo = [0, 0], ku = 1;
    function keyGo(a, x, y) {
      kFrom = [a.S.x, a.S.y]; kTo = [x, y]; ku = 0;
      if (!kg) kg = R.glider(function (u) { ku = u; a.set({ x: kFrom[0] + (kTo[0] - kFrom[0]) * u, y: kFrom[1] + (kTo[1] - kFrom[1]) * u }); }, function () { return ku; });
      kg.go(1);
    }
    function stopBack() { back = null; if (raf) cancelAnimationFrame(raf); raf = 0; if (kg) kg.stop(); }
    function letGo(a) {
      if (kg) kg.stop();
      if (!a.S.x && !a.S.y) return;
      back = { x: a.S.x, y: a.S.y, t0: performance.now() };
      raf = requestAnimationFrame(function step() {
        raf = 0; if (!back) return;
        var s = Math.min(1, (performance.now() - back.t0) / BACK), e = 1 - Math.pow(1 - s, 3);
        a.set({ x: back.x * (1 - e), y: back.y * (1 - e) });
        if (s < 1) raf = requestAnimationFrame(step); else back = null;
      });
    }
    return api;
  };

  /* ===================================================================================================== THE CRANK
     The crank of the bench at its proportions (bench.glb: handle radius 45 mm, grip 19 mm across and 36 long, arm
     ends 9 mm round, pulley 16 mm), on a disc that turns with it and carries 24 ticks (the arrow step, 15 degrees)
     read under the fixed point. Turned by the hand around the hub, endless both ways: one turn of the hand, one turn.
     A: seen from the front. B: from above at 30 degrees, the grip standing on the arm. Value in turns. */
  R.crank = function (host, o) {
    var RY = 1;
    function size() { var c = R.chip(); return [3 * c.h, STYLE.TIP[1] + 1 + STYLE.ROUND + 1]; }
    function geo(w, h) {
      var R0 = STYLE.ROUND / 2; return { cx: w / 2, cy: STYLE.TIP[1] + 1 + R0, R: R0, s: (R0 - 1.5) / 54.5, ry: 1 };
    }
    function paint(ctx, k, S, w, h) {
      var g = geo(w, h), L = S.L, a = S.v * 2 * Math.PI, cx = g.cx, cy = g.cy, s = g.s, i;
      var hr = 45 * s, gx = cx + hr * Math.sin(a), gy = cy - hr * Math.cos(a) * g.ry;
      {
        shadow(ctx, cx, cy, g.R, 0.5);
        litDisc(ctx, k, cx, cy, g.R, g.R, tones('plate', L), N.flat(0.1));
        for (i = 0; i < 24; i++) { var kd = i % 6 ? 0 : 1; rtick(ctx, k, cx, cy, a + i * 15 * RAD, g.R - 1.5, g.R - 1.5 - F.TICK[kd], col('--text-4', TA[kd])); }
        litDisc(ctx, k, cx, cy, 8 * s + 1, 8 * s + 1, tones('metal', L), N.flat(0.35));
        shadow(ctx, (cx + gx) / 2, (cy + gy) / 2, 6, 0.35);
        bar(ctx, cx, cy, gx, gy, 18 * s, tones('metal', L), 0.8);
        litDisc(ctx, k, cx, cy, 4 * s + 0.6, 4 * s + 0.6, tones('knob', L), N.sphere);
        shadow(ctx, gx, gy, 9.5 * s, 0.8);
        litDisc(ctx, k, gx, gy, 9.5 * s, 9.5 * s, tones('knob', L), N.flat(0.45));
        tip(ctx, k, cx, cy - g.R, 0, L.off);
      }
      if (L.kbd) R.ring(ctx, w / 2, h / 2, w / 2, k);
    }
    function ang(p) { var z = size(), g = geo(z[0], z[1]); return Math.atan2(p[0] - g.cx, -(p[1] - g.cy) / g.ry) / RAD; }
    var HUB = 6;
    function near(p) { var z = size(), g = geo(z[0], z[1]); return Math.hypot(p[0] - g.cx, (p[1] - g.cy) / g.ry) < HUB; }
    var api = R.Drawn(host, { cls: 'rg-crank', label: o.label, role: 'slider', size: size, paint: paint, state: { v: o.v || 0 }, touch: 'none',
      aria: function (S) { return { now: +S.v.toFixed(3), text: o.fmt(S.v) }; },
      /* regolatori 5: the angle of the hand is taken only once the hand is HUB px off the hub (near it the angle is
         noise): a press near the middle, then a move out, turns nothing until the hand goes round */
      down: function (a, ev, p) { a.__th = near(p) ? null : ang(p); },
      move: function (a, ev, p) {
        if (near(p)) { a.__th = null; return; }
        var th = ang(p);
        if (a.__th === null) { a.__th = th; return; }
        var d = th - a.__th; a.__th = th;
        while (d > 180) d -= 360; while (d < -180) d += 360;
        if (d) a.set({ v: a.S.v + d / 360 * (ev.shiftKey ? 0.25 : 1) });
      },
      keys: function (a, ev) {
        var n = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[ev.key];
        if (n) { a.glide('v', Math.round((a.goal('v') + n / 24) * 24) / 24); return true; }
        if (ev.key === 'PageUp' || ev.key === 'PageDown') { a.glide('v', a.goal('v') + (ev.key === 'PageUp' ? 1 : -1)); return true; }
        return false;
      },
      notch: function (a, n) { a.glide('v', Math.round((a.goal('v') + n / 24) * 24) / 24); }
    });
    return api;
  };

  /* ===================================================================================== THE SELECTOR OF POSITIONS
     A: the positions on their true arc: a raised band with a hole at every position, a pin in the chosen hole, the
     link from the pivot to the pin, the point outside the band on the chosen one. B: a rotary switch: a knob, its
     positions around it (true angles when they are at least 20 degrees apart, else 30 degrees apart), the point on
     its rim. Press a position, or drag: STATION px of hand along the arc a position (A), or turn the knob (B). */
  R.selector = function (host, o) {
    var STATION = 24, st = o.stations, NST = st.length, FAR = o.pivot === 'far', api = null;
    function size() { var c = R.chip(); return [c.w, o.rows * c.h]; }
    function dirOf(a) { var t = (o.base + o.dir * a) * RAD; return [Math.cos(t), -Math.sin(t)]; }
    /* regolatori 5 (2026-12-16, Federico: «devo poter regolare tutte le posizioni e si devono vedere tutti i buchi»):
       'far', the pivot out of the control, only the band of the arc drawn, as large as the control allows, so every
       hole at its true angle is a hole of its own; the largest radius whose band and figures fit, computed once */
    var FIT = null;
    function rOutOf(r) { return FAR ? r + 4.5 : r + 5.5 + STYLE.TIP[1] + 0.5; }
    function fitFar(ctx, w, h) {
      if (FIT && FIT.w === w && FIT.h === h) return FIT;
      var M = 2, a0 = st[0][0], a1 = st[NST - 1][0], out = null, r, i, j;
      for (r = 600; r >= 20 && !out; r -= 1) {
        var bb = [1e9, 1e9, -1e9, -1e9], ex = 6 / r / RAD;
        var add = function (x, y, rx, ry) { bb[0] = Math.min(bb[0], x - rx); bb[1] = Math.min(bb[1], y - ry); bb[2] = Math.max(bb[2], x + rx); bb[3] = Math.max(bb[3], y + ry); };
        for (j = 0; j <= 32; j++) { var e = dirOf(a0 - ex + (a1 - a0 + 2 * ex) * j / 32); add(e[0] * r, e[1] * r, 4.5, 4.5); }
        RAY = null;
        var g0 = { cx: 0, cy: 0, r: r }, rr = ray(ctx, g0);
        for (i = 0; i < NST; i++) {
          if (!st[i][1]) continue;
          var e2 = dirOf(st[i][0]), b = inkBox(ctx, st[i][1]), d = rOutOf(r) + rr + entry(ctx, st[i][1], e2);
          add(e2[0] * d, e2[1] * d, b.w / 2, b.h / 2);
        }
        if (bb[2] - bb[0] <= w - 2 * M && bb[3] - bb[1] <= h - 2 * M)
          out = { w: w, h: h, r: r, cx: M - bb[0] + (w - 2 * M - (bb[2] - bb[0])) / 2, cy: M - bb[1] + (h - 2 * M - (bb[3] - bb[1])) / 2 };
      }
      RAY = null;
      FIT = out || { w: w, h: h, r: 20, cx: 10, cy: 10 };
      return FIT;
    }
    function geo(w, h) {
      if (FAR) return FIT && FIT.w === w && FIT.h === h ? FIT : { cx: 10, cy: 10, r: Math.min(w, h) };
      return o.pivot === 'tl' ? { cx: 14, cy: 9, r: Math.min(w - 46, h - 38) } : { cx: 10, cy: h - 15, r: Math.min(w - 52, (h - 32) / 0.94) };
    }
    /* the distance from the centre of a figure's ink to where the ray from the pivot enters it */
    function entry(ctx, t, e) { var b = inkBox(ctx, t), ax = Math.abs(e[0]) > 1e-6 ? b.w / 2 / Math.abs(e[0]) : 1e9, ay = Math.abs(e[1]) > 1e-6 ? b.h / 2 / Math.abs(e[1]) : 1e9; return Math.min(ax, ay); }
    /* the one gap along the ray, the same for every figure: the least that keeps every figure GAP from the band and
       from the index standing on its own hole (the base corners of the point reach sideways) */
    var RAY = null;
    function ray(ctx, g) {
      if (RAY !== null) return RAY;
      var G = STYLE.GAP, rOut = rOutOf(g.r), need = G;
      for (var i = 0; i < NST; i++) {
        if (!st[i][1]) continue;
        var e = dirOf(st[i][0]), b = inkBox(ctx, st[i][1]), p = [-e[1], e[0]], s = G;
        var pts = (FAR ? [[rOut, 0], [g.r, -4.5], [g.r, 4.5]] : [[g.r + 5.5, 0], [rOut, -STYLE.TIP[0] / 2], [rOut, STYLE.TIP[0] / 2]]).map(function (q) { return [e[0] * q[0] + p[0] * q[1], e[1] * q[0] + p[1] * q[1]]; });
        for (var it = 0; it < 80; it++, s += 0.25) {
          var d = rOut + s + entry(ctx, st[i][1], e), cx = e[0] * d, cy = e[1] * d, m = 1e9;
          pts.forEach(function (q) { var dx = Math.max(Math.abs(q[0] - cx) - b.w / 2, 0), dy = Math.max(Math.abs(q[1] - cy) - b.h / 2, 0); m = Math.min(m, Math.hypot(dx, dy)); });
          var nx = Math.max(Math.abs(cx) - b.w / 2, 0), ny = Math.max(Math.abs(cy) - b.h / 2, 0);    /* the nearest ink to the pivot */
          if (m >= G && Math.hypot(nx, ny) - (g.r + 4.5) >= G - 1e-9) break;
        }
        need = Math.max(need, s);
      }
      RAY = need;
      return RAY;
    }
    /* the station the pointer is at: by its direction from the pivot (the nearest hole to the finger, however dense) */
    function aim(p) {
      var z = size(), g = geo(z[0], z[1]), dx = p[0] - g.cx, dy = p[1] - g.cy, l = Math.hypot(dx, dy) || 1, best = 0, bd = -2;
      for (var q = 0; q < NST; q++) { var e = dirOf(st[q][0]), d = (dx * e[0] + dy * e[1]) / l; if (d > bd) { bd = d; best = q; } }
      return best;
    }
    /* the angle the pin is drawn at: on its way while it glides to a new hole, else on the chosen one */
    function shownAng(S) { return api && api.gliding('a') && typeof S.a === 'number' ? S.a : st[S.i][0]; }
    function paint(ctx, k, S, w, h) {
      var g = FAR ? fitFar(ctx, w, h) : geo(w, h), L = S.L, i, c4 = tk('--text-4');
      ctx.font = font();
      {
        var a0 = st[0][0], a1 = st[NST - 1][0], t0 = -(o.base + o.dir * a0) * RAD, t1 = -(o.base + o.dir * a1) * RAD, ex = 6 / g.r;
        ctx.strokeStyle = col(shadeAt(tones('plate', L), [0, 0, 1])); ctx.lineWidth = 9; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.arc(g.cx, g.cy, g.r, Math.min(t0, t1) - ex, Math.max(t0, t1) + ex); ctx.stroke();
        if (F.rec) for (var j = 0; j < 24; j++) { var q0 = Math.min(t0, t1) - ex + (Math.abs(t1 - t0) + 2 * ex) * j / 24, q1 = Math.min(t0, t1) - ex + (Math.abs(t1 - t0) + 2 * ex) * (j + 1) / 24; recSeg(g.cx + g.r * Math.cos(q0), g.cy + g.r * Math.sin(q0), g.cx + g.r * Math.cos(q1), g.cy + g.r * Math.sin(q1), 4.5); }
        for (i = 0; i < NST; i++) {
          var e = dirOf(st[i][0]), x = g.cx + e[0] * g.r, y = g.cy + e[1] * g.r;
          if (FAR && i === S.i) { disc(ctx, x, y, 3.7, col(L.off ? '--text-4' : '--accent')); continue; }
          if (FAR) {
            /* regolatori 5 (coordinator, 2026-12-16: «si devono vedere tutti i buchi»): each hole a dark well with a
               light rim, at least 3:1 on the band at DPR 1 and 1.5; the chosen one the only accent */
            ctx.strokeStyle = col(S.hv === i && !L.off ? '--text-2' : '--text-4'); ctx.lineWidth = 1.5;
            disc(ctx, x, y, 3.1, col('--surface-0'));
            ctx.beginPath(); ctx.arc(x, y, 3.1, 0, 2 * Math.PI); ctx.stroke();
            continue;
          }
          litDisc(ctx, k, x, y, FAR ? 2.6 : 2.4, FAR ? 2.6 : 2.4, { dk: tk('--surface-0'), lt: mix('--surface-0', '--control', 0.6), sp: tk('--text-1'), spk: 0, amb: 0.2 }, N.dish);
          if (S.hv === i && i !== S.i && !L.off) disc(ctx, x, y, FAR ? 2.6 : 2.4, col('--text-4', 0.5));
        }
        var d = dirOf(FAR ? shownAng(S) : st[S.i][0]), px = g.cx + d[0] * g.r, py = g.cy + d[1] * g.r;
        if (FAR) {
          /* the selector: its arm from inside the arc to the pin, the pin smaller than the hole, the hole's accent round it */
          var ri = g.r - Math.min(26, g.r * 0.4);
          bar(ctx, g.cx + d[0] * ri, g.cy + d[1] * ri, px, py, 2.5, tones('metal', L), 0.4);
          shadow(ctx, px, py, 2.2, 0.7); litDisc(ctx, k, px, py, 2.2, 2.2, tones('knob', L), N.sphere);
        } else {
          bar(ctx, g.cx, g.cy, px, py, 2.5, tones('metal', L), 0.4);
          shadow(ctx, g.cx, g.cy, 4, 0.6); litDisc(ctx, k, g.cx, g.cy, 4, 4, tones('knob', L), N.sphere);
          shadow(ctx, px, py, 3.6, 0.7); litDisc(ctx, k, px, py, 3.6, 3.6, tones('knob', L), N.sphere);
          tip(ctx, k, px + d[0] * 5.5, py + d[1] * 5.5, Math.atan2(d[0], -d[1]), L.off);
        }
        /* the figures: all on one circle, set off GAP beyond the outer end of the index (the farthest mark) */
        var rOut = rOutOf(g.r);
        for (i = 0; i < NST; i++) {
          if (!st[i][1]) continue;
          var e2 = dirOf(st[i][0]), on = i === S.i;
          /* board 3 (2026-12-16): every figure the same distance from the arc along its radius: the ray from the pivot
             enters its ink GAP beyond the outer end of the index, whatever the direction */
          var d2 = rOut + ray(ctx, g) + entry(ctx, st[i][1], e2);
          fig(ctx, k, st[i][1], g.cx + e2[0] * d2, g.cy + e2[1] * d2, col(on ? STYLE.NUM_ON : STYLE.NUM_TONE));
        }
      }
      if (L.kbd) R.ringR(ctx, 0, 0, w, h, 4, k);
    }
    function nearest(p) {
      var z = size(), g = geo(z[0], z[1]), best = 0, bd = 1e9;
      for (var i = 0; i < NST; i++) { var e = dirOf(st[i][0]), r = g.r; var d = Math.hypot(p[0] - g.cx - e[0] * r, p[1] - g.cy - e[1] * r); if (d < bd) { bd = d; best = i; } }
      return [best, bd];
    }
    /* a new hole: chosen at once (the field, the page), the pin drawn gliding there from where it is shown */
    function pick(a, i) {
      if (i === a.S.i) return;
      if (FAR) { a.S.a = shownAng(a.S); a.set({ i: i }); a.glide('a', st[i][0]); }
      else a.set({ i: i });
    }
    api = R.Drawn(host, { cls: 'rg-sel', label: o.label, role: 'slider', size: size, paint: paint, state: { i: o.i || 0, hv: -1, a: st[o.i || 0][0] }, touch: 'none', keepGlide: FAR,
      ends: function (S) { return S.i === 0 ? -1 : S.i === NST - 1 ? 1 : 0; },
      aria: function (S) { return { now: S.i + 1, min: 1, max: NST, text: o.fmt(S.i) }; },
      down: function (a, ev, p) {
        pick(a, aim(p));                               /* board 3: the hole the finger points at from the pivot, at once */
      },
      move: function (a, ev, p) {
        pick(a, aim(p));
      },
      keys: function (a, ev) {
        var n = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[ev.key];
        if (n) { pick(a, clamp(a.S.i + n, 0, NST - 1)); return true; }
        if (ev.key === 'Home' || ev.key === 'End') { pick(a, ev.key === 'Home' ? 0 : NST - 1); return true; }
        return false;
      },
      notch: function (a, n) { pick(a, clamp(a.S.i + (n > 0 ? 1 : -1), 0, NST - 1)); }
    });
    api.el.addEventListener('pointermove', function (ev) { if (ev.buttons) return; var r = api.el.getBoundingClientRect(), p = [ev.clientX - r.left, ev.clientY - r.top], n = nearest(p); api.set({ hv: n[1] <= (FAR ? 7 : 12) ? n[0] : -1 }, true); });
    api.el.addEventListener('pointerleave', function () { api.set({ hv: -1 }, true); });
    return api;
  };

  /* ================================================================================================= THE POINT MAP
     The plan of the artifact from its CAD (the top view of the figure «Order of the picked points», same way up as
     the window), its 39 divots. The point nearest the pointer is the one a press picks: it grows and shows its name
     before the press. The chosen one: a light bead with the point above it. Arrows: the previous and the next in the
     order of the protocol. A: the plate flat. B: the plate in relief, each surface lit by its own normal (the
     tilted plane, the convex and the concave caps), the divots as lit pits. */
  R.map = function (host, o) {
    var D = o.data, GN = { ref: 'Reference', hor: 'Horizontal', til: 'Tilted', cvx: 'Convex', ccv: 'Concave' };
    var paths = D.paths.map(function (p) { return [p[0], new Path2D(p[1])]; });
    function size() { var w = R.chip().w; return [w, w]; }
    function tf(w) { var b = D.box, s = (w - 10) / Math.max(b[2] - b[0], b[3] - b[1]); return { s: s, X: function (x) { return 5 + (x - b[0]) * s; }, Y: function (y) { return 5 + (y - b[1]) * s; } }; }
    /* the caps of the two spherical surfaces: centre (their first divot) and the radius of their ring of five, from
       the divots of the page */
    function caps() {
      var out = {};
      ['cvx', 'ccv'].forEach(function (g) { var q = D.pts.filter(function (p) { return p[2] === g; }), c = q[0], r = 0; q.forEach(function (p) { r = Math.max(r, Math.hypot(p[0] - c[0], p[1] - c[1])); }); out[g] = [c[0], c[1], r]; });
      return out;
    }
    var CAPS = caps();
    function paint(ctx, k, S, w, h) {
      var T = tf(w), L = S.L, cur = D.pts[S.i], lw = F.tw(k) / k;
      ctx.save(); ctx.translate(T.X(0), T.Y(0)); ctx.scale(T.s, T.s);
      var outline = paths.filter(function (p) { return p[0] === 'fg-o'; });
      ctx.fillStyle = col(mix('--control', '--control-hover', 0.25));
      outline.forEach(function (p) { ctx.fill(p[1], 'evenodd'); });
      ctx.restore();
      ctx.save(); ctx.translate(T.X(0), T.Y(0)); ctx.scale(T.s, T.s);
      ctx.lineWidth = lw / T.s; ctx.lineJoin = 'round';
      paths.forEach(function (p) { ctx.strokeStyle = col('--text-4', p[0] === 'fg-o' ? 0.75 : 0.45); ctx.stroke(p[1]); });
      ctx.restore();
      var same = cur ? cur[2] : null;
      D.pts.forEach(function (p, i) {
        if (i === S.i) return;
        var x = T.X(p[0]), y = T.Y(p[1]), hv = S.hv === i && !L.off, r = hv ? 2.6 : p[2] === 'ref' ? 1.7 : 1.4;
        disc(ctx, x, y, r, col(hv ? '--text-1' : p[2] === same ? '--text-3' : '--text-4', hv ? 1 : p[2] === same ? 1 : 0.8));
      });
      if (cur) {
        var cx = T.X(cur[0]), cy = T.Y(cur[1]);
        shadow(ctx, cx, cy, 2.6, 0.8); litDisc(ctx, k, cx, cy, 2.6, 2.6, tones('knob', L), N.sphere);
        tip(ctx, k, cx, cy - 3.5, 0, L.off);
      }
      /* board 3 (2026-12-16, Federico): no label over the drawing; the name of the point under the pointer is read on
         the line of the row (o.peek), in a muted tone, and becomes the value on the press */
      if (L.kbd) R.ringR(ctx, 0, 0, w, h, 4, k);
    }
    function label(i) { var p = D.pts[i]; return p[2] === 'ref' ? p[3] : GN[p[2]].slice(0, 3) + ' ' + p[3]; }
    function pick(p) {
      var T = tf(size()[0]), best = -1, bd = 1e9;
      D.pts.forEach(function (q, i) { var d = Math.hypot(T.X(q[0]) - p[0], T.Y(q[1]) - p[1]); if (d < bd) { bd = d; best = i; } });
      return best;
    }
    var api = R.Drawn(host, { cls: 'rg-map', label: o.label, role: 'slider', size: size, paint: paint, state: { i: o.i || 0, hv: -1 }, touch: 'none',
      ends: function (S) { return S.i === 0 ? -1 : S.i === D.pts.length - 1 ? 1 : 0; },
      aria: function (S) { return { now: S.i + 1, min: 1, max: D.pts.length, text: o.fmt ? o.fmt(S.i) : label(S.i) }; },
      down: function (a, ev, p) { a.set({ i: pick(p), hv: -1 }); },
      move: function (a, ev, p) { a.set({ i: pick(p) }); },
      keys: function (a, ev) {
        var n = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[ev.key], M = D.pts.length;
        if (n) { a.set({ i: clamp(a.S.i + n, 0, M - 1) }); return true; }
        if (ev.key === 'Home' || ev.key === 'End') { a.set({ i: ev.key === 'Home' ? 0 : M - 1 }); return true; }
        return false;
      },
      notch: function (a, n) { a.set({ i: clamp(a.S.i + (n > 0 ? 1 : -1), 0, D.pts.length - 1) }); }
    });
    function peek() { if (o.peek) o.peek(api.S.hv >= 0 && api.S.hv !== api.S.i && !api.look.off ? (o.name || label)(api.S.hv) : null); }
    api.el.addEventListener('pointermove', function (ev) { if (ev.buttons || ev.pointerType !== 'mouse') return; var r = api.el.getBoundingClientRect(); api.set({ hv: pick([ev.clientX - r.left, ev.clientY - r.top]) }, true); peek(); });
    api.el.addEventListener('pointerleave', function () { api.set({ hv: -1 }, true); peek(); });
    api.on(function () { peek(); });
    api.label = label;
    return api;
  };

  /* =============================================================================== THE SLIDE (pins, 1 mm detents)
     The rail of the family with its true scale under it, a lit carriage with the point above it, the walls of the two
     mechanical stops. Detents where the real pin has them (whole mm, plus the two stops). Press the carriage: taken
     where it is; press the rail: it goes there; the hand moves it 1 : 1. */
  R.slide = function (host, o) {
    function size() { var c = R.chip(); return [c.w, c.h + F.TIPZ]; }
    function geom(w) { return { a0: 8, a1: w - 8, y: F.TIPZ + 7 }; }
    function at(g, v) { return g.a0 + (v - o.lo) / (o.hi - o.lo) * (g.a1 - g.a0); }
    function paint(ctx, k, S, w, h) {
      var g = geom(w), L = S.L, j, c4 = tk('--text-4');
      seat(ctx, k, g.a0 - 5, g.y - F.RAIL / 2, g.a1 - g.a0 + 10, F.RAIL, 2);
      for (j = Math.ceil(o.lo / o.minor - 1e-9); j * o.minor <= o.hi + 1e-9; j++) {
        var u = j * o.minor, kd = tickKind(u, 0, o.major), x = at(g, u);
        vtick(ctx, k, x, g.y + F.RAIL / 2 + 2, g.y + F.RAIL / 2 + 2 + F.TICK[kd === 2 ? 2 : 0], col(c4, TA[kd === 2 ? 2 : 0]));
      }
      [[o.lo, -1], [o.hi, 1]].forEach(function (s) {
        var x = at(g, s[0]) + s[1] * 4;
        ctx.fillStyle = col(L.end === s[1] ? '--text-2' : '--text-4'); ctx.fillRect(E(x - 1, k), E(g.y - 4, k), E(2, k), E(8, k));
      });
      var cx = at(g, S.v), M = tones('knob', L);
      shadow(ctx, cx, g.y, 4, 0.7);
      var gr = ctx.createLinearGradient(cx - 3, 0, cx + 3, 0);
      for (j = 0; j <= 8; j++) { var t = -1 + j / 4; gr.addColorStop(j / 8, col(shadeAt(M, nrm([t * 0.9, -0.2, Math.sqrt(Math.max(0.05, 1 - 0.81 * t * t))])))); }
      ctx.fillStyle = gr; rr(ctx, cx - 3, g.y - 5, 6, 10, 2); ctx.fill();
      tip(ctx, k, cx, g.y - 6, 0, L.off, true);
      if (L.kbd) R.ringR(ctx, 0, 0, w, h, 4, k);
    }
    function q(v) { var c = [clamp(Math.round(v / o.detent) * o.detent, o.lo, o.hi), o.lo, o.hi]; c.sort(function (a, b) { return Math.abs(a - v) - Math.abs(b - v); }); return c[0]; }
    /* regolatori 5: keys, notches and a press on the rail go to a detent in a glide; the hand drags the carriage
       continuously (1 : 1, at every pixel), and where it lets go the pin stays */
    function put(a, v) { a.glide('v', q(clamp(v, o.lo, o.hi))); }
    var api = R.Drawn(host, { cls: 'rg-slide', label: o.label, role: 'slider', size: size, paint: paint, state: { v: o.v }, touch: 'pan-y',
      ends: function (S) { return S.v <= o.lo + 1e-9 ? -1 : S.v >= o.hi - 1e-9 ? 1 : 0; },
      aria: function (S) { return { now: S.v, min: o.lo, max: o.hi, text: o.fmt(S.v) }; },
      down: function (a, ev, p) {
        var z = size(), g = geom(z[0]), per = (o.hi - o.lo) / (g.a1 - g.a0);
        a.__pos = a.S.v; a.__x = ev.clientX; a.__per = per;
        /* a press on the rail: the carriage goes there, and a drag then carries it on from there */
        if (Math.abs(p[0] - at(g, a.S.v)) > 6) { a.__pos = clamp(o.lo + (p[0] - g.a0) * per, o.lo, o.hi); a.glide('v', a.__pos); }
      },
      move: function (a, ev) {
        var dx = ev.clientX - a.__x; if (!dx) return; a.__x = ev.clientX;
        a.__pos = clamp(a.__pos + dx * a.__per * (ev.shiftKey ? 0.25 : 1), o.lo, o.hi);
        if (a.gliding('v')) a.retarget('v', a.__pos); else a.set({ v: a.__pos });
      },
      keys: function (a, ev) {
        var n = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[ev.key], st = o.detent;
        if (n) { var gv = a.goal('v'); put(a, n > 0 ? Math.min(o.hi, Math.floor(gv / st + 1e-9) * st + st) : Math.max(o.lo, Math.ceil(gv / st - 1e-9) * st - st)); return true; }
        if (ev.key === 'Home' || ev.key === 'End') { put(a, ev.key === 'Home' ? o.lo : o.hi); return true; }
        return false;
      },
      notch: function (a, n) { a.el.dispatchEvent(new KeyboardEvent('keydown', { key: n > 0 ? 'ArrowRight' : 'ArrowLeft' })); },
      dbl: function (a) { put(a, o.home); }
    });
    return api;
  };
})(window.Regs);

/* ---- 13 (toolbar). THE TOOLBAR AND THE CLIP BAR OF BOARD 3 (controls_fix, approved by Federico on 2026-12-16).
   The icons of a window's toolbar (.win-tools .ct: zoom, turntable, projection, starting view, explode, play and
   pause, the guided look) are painted in device pixels by Regs.icon: the glyph a whole number of device px centred on
   a whole device px, one stroke of whole device px for all, the straight ones on pixel centres. The blocks above
   still write their SVG; a button is known by the paths of its SVG (or by data-icon), the SVG leaves and a canvas
   takes its place. The ink follows the button: pressed in the accent, disabled faint, under the mouse or the
   keyboard focus bright, else the grey of the toolbar; the fills stay those of .ct in slant.css. A block that
   changes an icon writes data-icon. The cursor of a clip (.clip-rail): a rail of 3 px on a whole device px with the
   dot round it, the accent up to the dot, the ring of the keyboard round the dot; the native input lies on top of
   it, transparent, and calls __paint whenever its value is written. */
(function (R) {
  'use strict';
  if (!R || !R.icon || !R.Surface || !window.ResizeObserver) return;
  var BY_D = {
    'M12 5v14M5 12h14': 'plus',
    'M5 12h14': 'minus',
    'M20.8 12a8.8 8.8 0 1 1-3.2-6.8|M21.2 2.6v5.2H16': 'spin',
    'M12 2.2 21.2 7v10L12 21.8 2.8 17V7z|M12 12.4 21.2 7M12 12.4 2.8 7M12 12.4v9.4': 'proj',
    'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5': 'reset',
    'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5|M12 9.2v5.6M9.2 12h5.6': 'guide',
    'M8 5.2v13.6L19 12z': 'play',
    'M8.5 5.5v13M15.5 5.5v13': 'pause',
    'M12 9V3M9.6 5.4 12 3l2.4 2.4M12 15v6M9.6 18.6 12 21l2.4-2.4M9 12H3M5.4 9.6 3 12l2.4 2.4M15 12h6M18.6 9.6 21 12l-2.4 2.4': 'explode',
    'M15 6l-6 6 6 6': 'prev',
    'M9 6l6 6-6 6': 'next',
    'M6 6l12 12M18 6 6 18': 'close'
  };
  function svgName(b) {
    var s = b.querySelector('svg');
    if (!s) return null;
    return BY_D[Array.prototype.map.call(s.querySelectorAll('path'), function (p) { return p.getAttribute('d'); }).join('|')] || null;
  }
  function tone(b, L) {
    if (b.getAttribute('aria-disabled') === 'true' || b.disabled) return '--text-4';
    if (b.getAttribute('aria-pressed') === 'true') return '--accent-text';
    return L.hover || L.kbd ? '--text-1' : '--text-3';
  }
  /* THE BOX ON THE PIXELS: a toolbar often starts between two device pixels (the page above it is laid out in
     fractions), and a box of an even number of device pixels has its middle on a pixel corner, where a line of one
     device pixel cannot be centred. The button is moved by less than half a device px (the translate property,
     which the grow of the hover, a transform, leaves alone) so that its middle falls where the stroke of its icon
     is centred: on a pixel centre for an odd stroke, on a pixel corner for an even one; the canvas is put on whole
     device px and the icon is drawn about the true middle of the button. Again whenever the page may have moved it. */
  var BOXES = [], boxPend = 0;
  function placeAll() {
    boxPend = 0;
    var d = window.devicePixelRatio || 1;
    BOXES = BOXES.filter(function (o) { return o.b.isConnected; });
    BOXES.forEach(function (o) {
      var r = o.b.getBoundingClientRect();
      if (!r.width) return;
      var c = R.px('--ct'), odd = R.iconStroke(d, R.px('--ct-glyph')) % 2 === 1, Wp = Math.round(c * d);
      var X = ((r.left + r.right) / 2 - o.tx) * d, Y = ((r.top + r.bottom) / 2 - o.ty) * d;
      var TX = odd ? Math.floor(X) + 0.5 : Math.round(X), TY = odd ? Math.floor(Y) + 0.5 : Math.round(Y);
      o.tx = (TX - X) / d; o.ty = (TY - Y) / d;
      o.b.style.translate = Math.abs(o.tx) > 0.001 || Math.abs(o.ty) > 0.001 ? o.tx.toFixed(4) + 'px ' + o.ty.toFixed(4) + 'px' : '';
      /* the canvas: its first pixel on a whole device px, the icon drawn about TX, TY */
      var bl = TX - c * d / 2, bt = TY - c * d / 2, cl = Math.round(bl), ct = Math.round(bt);
      o.cv.__dx = (cl - bl) / d; o.cv.__dy = (ct - bt) / d;
      o.cv.style.transform = 'translate(' + o.cv.__dx.toFixed(4) + 'px,' + o.cv.__dy.toFixed(4) + 'px)';
      var ox = TX - (cl + Wp / 2), oy = TY - (ct + Wp / 2);
      if (ox !== o.ox || oy !== o.oy) { o.ox = ox; o.oy = oy; o.draw(); }
    });
  }
  function place() { if (!boxPend) boxPend = requestAnimationFrame(placeAll); }
  window.addEventListener('scroll', place, { passive: true });
  window.addEventListener('resize', place);
  var boxRO = new ResizeObserver(place);
  boxRO.observe(document.body);
  function button(b) {
    if (b.__ct) return;
    var name = b.getAttribute('data-icon') || svgName(b);
    if (!name) return;
    var L = { hover: false, kbd: false }, s = b.querySelector('svg'), box = { b: b, tx: 0, ty: 0, ox: 0, oy: 0 };
    if (s) s.parentNode.removeChild(s);
    b.setAttribute('data-icon', name);
    b.classList.add('ct-d');
    var surf = R.Surface(b, function () { var c = R.px('--ct'); return [c, c]; }, function (ctx, k, S, w, h) {
      R.icon(ctx, k, S.icon, w, h, R.px('--ct-glyph'), R.col(S.tone), box.ox, box.oy);
    }, 1);
    function draw() { surf.draw({ icon: b.getAttribute('data-icon'), tone: tone(b, L) }); }
    b.__ct = { draw: draw };
    box.cv = surf.cv; box.draw = draw;
    BOXES.push(box);
    place();
    boxRO.observe(b);
    b.addEventListener('pointerenter', function (ev) { if (ev.pointerType !== 'touch') { L.hover = true; draw(); } });
    b.addEventListener('pointerleave', function () { if (L.hover) { L.hover = false; draw(); } });
    b.addEventListener('pointerdown', function () { if (L.kbd) { L.kbd = false; draw(); } });
    b.addEventListener('focus', function () { L.kbd = b.matches(':focus-visible'); draw(); });
    b.addEventListener('blur', function () { L.kbd = false; draw(); });
    new MutationObserver(function () {
      /* an SVG written into it again by an older block: its name, and the canvas back */
      var n = svgName(b);
      if (n) { b.innerHTML = ''; b.appendChild(surf.cv); b.setAttribute('data-icon', n); }
      draw();
    }).observe(b, { attributes: true, attributeFilter: ['aria-pressed', 'aria-disabled', 'data-icon', 'disabled'], childList: true });
    draw();
  }
  function rail(w) {
    var inp = w.querySelector('.clip-range');
    if (!inp || w.__rail) return;
    w.__rail = true;
    var L = { hover: false, kbd: false };
    var surf = R.Surface(w, function () { return [w.getBoundingClientRect().width || R.px('--clip-w'), R.px('--ct')]; },
      function (ctx, k, S, W, H) {
        var top = Math.floor((H - 3) / 2), x0 = 5.5, x1 = W - 5.5, x = R.E(x0 + S.p * (x1 - x0), k);
        ctx.fillStyle = R.col('--control-hover'); R.rr(ctx, 0, R.E(top, k), W, R.E(3, k), 1.5); ctx.fill();
        if (S.p > 0) { ctx.fillStyle = R.col('--accent'); R.rr(ctx, 0, R.E(top, k), x, R.E(3, k), 1.5); ctx.fill(); }
        R.disc(ctx, x, R.E(top, k) + 1.5, 5.5, R.col(S.hover ? '--accent-hover' : '--accent'));
        if (S.kbd) {
          ctx.strokeStyle = R.col('--accent-text'); ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(x, R.E(top, k) + 1.5, 9, 0, 2 * Math.PI); ctx.stroke();
        }
      }, 1);
    surf.cv.classList.add('clip-cv');
    w.insertBefore(surf.cv, inp);
    function draw() {
      var max = +inp.max || 1;
      surf.draw({ p: Math.max(0, Math.min(1, (+inp.value - (+inp.min || 0)) / max)), hover: L.hover, kbd: L.kbd });
    }
    inp.__paint = draw;
    new ResizeObserver(function () { surf.refit(); }).observe(w);
    inp.addEventListener('input', draw);
    inp.addEventListener('pointerenter', function (ev) { if (ev.pointerType !== 'touch') { L.hover = true; draw(); } });
    inp.addEventListener('pointerleave', function () { if (L.hover) { L.hover = false; draw(); } });
    inp.addEventListener('pointerdown', function () { if (L.kbd) { L.kbd = false; draw(); } });
    inp.addEventListener('focus', function () { L.kbd = inp.matches(':focus-visible'); draw(); });
    inp.addEventListener('blur', function () { L.kbd = false; draw(); });
    draw();
  }
  function scan(root) {
    Array.prototype.forEach.call(root.querySelectorAll('.ct'), button);
    Array.prototype.forEach.call(root.querySelectorAll('.clip-rail'), rail);
  }
  Array.prototype.forEach.call(document.querySelectorAll('.win-tools'), function (t) {
    scan(t);
    /* buttons that come later (explode, once the model has said it can) */
    new MutationObserver(function (list) {
      list.forEach(function (m) {
        Array.prototype.forEach.call(m.addedNodes, function (n) {
          if (n.nodeType !== 1) return;
          if (n.matches('.ct')) button(n);
          else if (n.matches('.clip-rail')) rail(n);
          else scan(n);
        });
      });
    }).observe(t, { childList: true, subtree: true });
  });
})(window.Regs);

/* ---- 13. THE CONTROLS OF A TRY (2026-12-11 evening, Federico: the wheel of the morning was «un
   mix mascherato di slider», and «nessuna isteresi e nessuna inerzia fra il comando e il
   modello»). A row of a try, whoever built it (block 11, or the script of a page), is
       <div class="try-row" data-control="wheel|step"><input class="try-v" type="number" ...></div>
   The field carries the value and is not shown: min, max, value, disabled, and
     step            what one ridge of the wheel, one press of − or +, one arrow key and one notch
                     of the mouse wheel are worth (data-step when the field keeps step="any");
     data-fine       the finest change of a drag on the wheel (default a tenth of the step; the
                     step itself for a wheel that clicks); Shift makes a drag ten times slower
                     and an arrow key or a notch one fine change;
     data-digits     decimals shown (default those of the fine change, or of the step);
     data-unit       a symbol written after the value: mm, °, %; a longer unit stays in the name;
     data-sign       "always": a plus before a positive value;
     data-home       where a double click on the wheel goes back to (default the value the row
                     was made with);
     data-stop-min, data-stop-max   what holds the value at that end, in words: shown while the
                     value is there, in one note at the foot of the try (.try-stop), after the
                     actions, so nothing moves when it comes and goes.
   THE WHEEL (data-control="wheel"; 2026-12-15, drawn again, see the drum below): a short slot on a
   knurled cylinder seen edge on, turning with the value. No cursor travels, no bar fills, no end
   is drawn. It is worked by a drag along it (pointer capture: it counts anywhere until the hand
   lets go; the whole span in WH_STROKE px of drag, the same on every wheel, a quarter with
   Shift; data-stroke and data-span on the field change the gain), the mouse wheel and the arrow
   keys (a fine change each, ten with Shift; Page Up and Down a step), Home and End (the two
   ends), a double click (home). At an end the value and the surface stop dead. Only a
   continuous, fine setting of a real quantity is a wheel.
   THE SYRINGE (data-control="syringe"): see syringeUp below.
   THE STEPPER (data-control="step", and every row without the attribute): − value +, a step a
   press, repeated while the button is held. A row that brings its own two .try-step buttons
   keeps them and their listeners (the pages written before this block): the block only
   repeats their click while they are held. The two signs are drawn, not typed: two bars of
   whole device pixels in the middle of the button (.is-minus, .is-plus).
   NO INERTIA: the value is written in the field inside the event, and "input" and "change"
   leave at once, in that call; the ridges and the figures are redrawn in the same call. A page
   answers "change" by setting its nodes and asking for a render in that same call, never
   through a spring, an ease or a follower; when it writes the field itself (field.value = x,
   min, max, disabled) the row follows in that call too. Nothing moves after the hand stops.
   window.tryControls.scan(root) makes the rows of a root that is not a chip column. */
(function () {
  /* THE DRUM OF A WHEEL (2026-12-15, Federico: «ste manopole non sembrano dei veri asset 3D ... le barrette non
     rimangono parallele quando si ruotano, si avvicinano e si allontanano»; prototype drafts/research/controls_fix,
     variant A, point 6 x 4). No element per ridge and no rounding: one <canvas> whose memory is its CSS box in device
     pixels (device-pixel-content-box, so whole device pixels at 100, 125, 150, 200 % and after a zoom), painted
     analytically column by column of device pixels, WH_SUB samples a column. The model: a knurled cylinder, axis
     vertical, seen edge on through a slot of 56 x 8 px; the slot shows the arc +-WH_TM of it, R = 28 / sin(WH_TM), the
     column at x shows the angle asin(x / R). The ridges are at a constant angular pitch WH_PITCH / R and the drum turns
     by s / R, s the arc rolled under the hand (a float): a ridge is where R asin(x / R) - s is a whole number of
     pitches plus a half, a smooth crest (WH_DUTY of the pitch at half height, smoothstep flanks), never a step. Light
     from the top left as on the rest of the site: a Lambert fall-off to the two sides, crests light and grooves dark,
     one soft highlight a little left of the middle, a bevel of 1 px at top (lit) and bottom (shade), corners rounded by
     1.5 px. The drum lies in a seat of the page fill one px wider all round: no stroke anywhere. The one fixed mark is
     a point in the accent, 6 x 4, above the middle, its apex on the top edge of the drum; nothing on the drum is in
     the accent. Under the mouse and under the hand the crests are a step lighter. */
  var WH_W = 56, WH_H = 8, WH_SEAT = 1, WH_PITCH = 4, WH_DUTY = 0.45, WH_SOFT = 0.34, WH_SUB = 16;
  var WH_LAMB = 1.3, WH_BEVEL = 1, WH_CORNER = 1.5, WH_HOVER = 1.12, WH_HLX = -5, WH_HLW = 9;
  var WH_TM = 42 * Math.PI / 180, WH_TIP = [6, 4];
  var WH_STROKE = 480;      /* px of drag for the whole travel of a wheel, the same on every wheel of the site */
  var WH_SHIFT = 0.25;      /* a drag with Shift: a quarter */
  var WH_ENDLESS = 1000;    /* a wheel of more steps than this has no ends (the crank of the bench): it keeps the ratio
                               of the drum of before, a step every WH_STEP_PX of drag (a groove every 7.5 degrees of a
                               drum of radius 28 at its middle) */
  var WH_STEP_PX = 28 * 7.5 * Math.PI / 180;
  function whRgb(s) {
    s = (s || '').trim();
    var m;
    if ((m = /^#([0-9a-f]{3,8})$/i.exec(s))) {
      var h = m[1];
      if (h.length <= 4) h = h.split('').map(function (c) { return c + c; }).join('');
      return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
    }
    if ((m = /rgba?\(([^)]+)\)/i.exec(s))) return m[1].split(/[ ,/]+/).slice(0, 3).map(Number);
    return [128, 128, 128];
  }
  function whMix(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
  function whTokens(el) {
    var cs = getComputedStyle(el), g = function (n) { return whRgb(cs.getPropertyValue(n)); };
    return { s0: g('--surface-0'), ctl: g('--control'), t1: g('--text-1'), t4: g('--text-4'), acc: g('--accent') };
  }
  /* coverage 0-1 per device pixel of a rounded rectangle */
  function whRect(Wp, Hp, x0, y0, x1, y1, r) {
    var a = new Float32Array(Wp * Hp), N = 4;
    for (var py = Math.max(0, Math.floor(y0)); py < Math.min(Hp, Math.ceil(y1)); py++) {
      for (var px = Math.max(0, Math.floor(x0)); px < Math.min(Wp, Math.ceil(x1)); px++) {
        var c = 0;
        for (var j = 0; j < N; j++) for (var i = 0; i < N; i++) {
          var X = px + (i + 0.5) / N, Y = py + (j + 0.5) / N;
          if (X < x0 || X > x1 || Y < y0 || Y > y1) continue;
          var dx = Math.max(x0 + r - X, 0, X - (x1 - r)), dy = Math.max(y0 + r - Y, 0, Y - (y1 - r));
          if (dx * dx + dy * dy <= r * r) c++;
        }
        a[py * Wp + px] = c / (N * N);
      }
    }
    return a;
  }
  /* coverage of the point: a triangle, apex down on the top edge of the drum */
  function whTip(Wp, Hp, xc, yApex, sx, sy) {
    var a = new Float32Array(Wp * Hp), N = 8, b = WH_TIP[0] / 2 * sx, h = WH_TIP[1] * sy, top = yApex - h;
    for (var py = Math.max(0, Math.floor(top) - 1); py < Math.min(Hp, Math.ceil(yApex) + 1); py++) {
      for (var px = Math.max(0, Math.floor(xc - b) - 1); px < Math.min(Wp, Math.ceil(xc + b) + 1); px++) {
        var c = 0;
        for (var j = 0; j < N; j++) for (var i = 0; i < N; i++) {
          var X = px + (i + 0.5) / N, Y = py + (j + 0.5) / N;
          if (Y >= top && Y <= yApex && Math.abs(X - xc) <= b * (yApex - Y) / h) c++;
        }
        a[py * Wp + px] = c / (N * N);
      }
    }
    return a;
  }
  /* what does not depend on the turn, for a canvas of Wp x Hp device pixels over a box of cssW x cssH: the masks, and
     per column the arc R asin(x / R) of every sample, the share of the drum, the Lambert fall-off and the highlight */
  function whLayout(Wp, Hp, cssW, cssH) {
    var sx = Wp / cssW, sy = Hp / cssH;
    var bx0 = Math.round(WH_SEAT * sx), bx1 = Wp - bx0;
    var bh = Math.max(1, Math.round(WH_H * sy)), by0 = Math.round((Hp - bh) / 2), by1 = by0 + bh;
    var sy0 = by0 - Math.round(WH_SEAT * sy), sy1 = by1 + Math.round(WH_SEAT * sy), xc = (bx0 + bx1) / 2;
    var L = {
      Wp: Wp, Hp: Hp, sx: sx, by0: by0, by1: by1, sy1: sy1, xc: xc, hw: (bx1 - bx0) / 2 / sx,
      bev: Math.max(1, Math.round(WH_BEVEL * sy)), top: Math.max(0, Math.floor(by0 - WH_TIP[1] * sy) - 1),
      seat: whRect(Wp, Hp, 0, sy0, Wp, sy1, (WH_CORNER + WH_SEAT) * sx),
      body: whRect(Wp, Hp, bx0, by0, bx1, by1, WH_CORNER * sx),
      tip: whTip(Wp, Hp, xc, by0, sx, sy)
    };
    var R = L.hw / Math.sin(WH_TM);
    L.arcs = new Float32Array(Wp * WH_SUB); L.cnt = new Uint8Array(Wp); L.lam = new Float32Array(Wp); L.hl = new Float32Array(Wp);
    for (var px = 0; px < Wp; px++) {
      var n = 0, la = 0, h = 0;
      for (var j = 0; j < WH_SUB; j++) {
        var X = px + (j + 0.5) / WH_SUB;
        if (X < bx0 || X >= bx1) continue;
        var x = (X - xc) / sx, t = x / R, th = Math.asin(t > 1 ? 1 : t < -1 ? -1 : t);
        L.arcs[px * WH_SUB + n] = R * th;
        la += Math.pow(Math.cos(th), WH_LAMB);
        var e = (x - WH_HLX) / WH_HLW;
        h += Math.exp(-e * e);
        n++;
      }
      L.cnt[px] = n; L.lam[px] = n ? la / n : 0; L.hl[px] = n ? h / n : 0;
    }
    L.colM = new Float32Array(Wp * 3); L.colT = new Float32Array(Wp * 3); L.colB = new Float32Array(Wp * 3);
    return L;
  }
  /* paint the drum into img (RGBA, Wp x Hp) for the arc s; look: hover, off, colours */
  function whPaint(L, img, s, look) {
    var Wp = L.Wp, C = look.c, arcs = L.arcs, IP = 1 / WH_PITCH, colM = L.colM, colT = L.colT, colB = L.colB;
    var G = whMix(C.s0, C.ctl, 0.3), K = whMix(C.ctl, C.t4, 0.55);
    if (look.off) K = whMix(G, K, 0.45);
    else if (look.hover) K = [K[0] * WH_HOVER, K[1] * WH_HOVER, K[2] * WH_HOVER];
    var hlK = look.off ? 0.3 : 1, A0 = WH_DUTY / 2 / WH_SOFT + 0.5, IS = 1 / WH_SOFT, px, c;
    for (px = 0; px < Wp; px++) {
      var n = L.cnt[px];
      if (!n) continue;
      var pc = 0, b0 = px * WH_SUB;
      for (var j = 0; j < n; j++) {
        var u = (arcs[b0 + j] - s) * IP, d = u - Math.floor(u) - 0.5, e = A0 - (d < 0 ? -d : d) * IS;
        pc += e <= 0 ? 0 : e >= 1 ? 1 : e * e * (3 - 2 * e);
      }
      pc /= n;
      var sh = 0.26 + 0.74 * L.lam[px], hl = L.hl[px], q = 3 * px;
      for (c = 0; c < 3; c++) {
        var mid = (G[c] + (K[c] - G[c]) * pc) * sh + C.t1[c] * hl * (0.06 + 0.2 * pc) * hlK;
        colM[q + c] = mid;
        colT[q + c] = (G[c] + (K[c] - G[c]) * (0.55 + 0.25 * pc)) * sh * 1.12 + C.t1[c] * hl * 0.12 * hlK;
        colB[q + c] = mid * 0.5;
      }
    }
    var d8 = img.data, A = look.off ? C.t4 : C.acc, S = C.s0;
    for (var py = L.top; py < L.sy1; py++) {
      var kind = py < L.by0 || py >= L.by1 ? 0 : py < L.by0 + L.bev ? 1 : py >= L.by1 - L.bev ? 3 : 2;
      var cols = kind === 1 ? colT : kind === 3 ? colB : colM;
      for (px = 0; px < Wp; px++) {
        var i = py * Wp + px, o = 4 * i, sa = L.seat[i], ba = kind ? L.body[i] : 0, ta = L.tip[i];
        var r = S[0], g = S[1], b = S[2], a = sa;
        if (ba > 0) {
          var na = ba + a * (1 - ba), qx = 3 * px, k1 = a * (1 - ba);
          r = (cols[qx] * ba + r * k1) / na; g = (cols[qx + 1] * ba + g * k1) / na; b = (cols[qx + 2] * ba + b * k1) / na;
          a = na;
        }
        if (ta > 0) {
          var nt = ta + a * (1 - ta), k2 = a * (1 - ta);
          r = (A[0] * ta + r * k2) / nt; g = (A[1] * ta + g * k2) / nt; b = (A[2] * ta + b * k2) / nt;
          a = nt;
        }
        d8[o] = r; d8[o + 1] = g; d8[o + 2] = b; d8[o + 3] = a * 255;
      }
    }
  }
  window.tryWheelPaint = { layout: whLayout, paint: whPaint, tokens: whTokens, PITCH: WH_PITCH, TM: WH_TM };
  var SIGN = 0.42;          /* the − and the + of a stepper are this long, of the height of their button */
  var HOLD_MS = 380;        /* a button held this long starts to repeat */
  var REPEAT_MS = 70;       /* then a step every this long */
  var NOTCH = 100;          /* what a notch of a mouse wheel scrolls, px: a step */
  var HOVER_MS = 250;       /* a mouse wheel rolled sooner than this after the pointer came in scrolls the page */
  var SCROLL_MS = 400;      /* and so does one rolled while the page is scrolling */
  var WATCH = ['min', 'max', 'step', 'disabled', 'aria-label', 'data-step', 'data-fine', 'data-digits',
    'data-unit', 'data-sign', 'data-stop-min', 'data-stop-max'];
  var VAL = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value');
  var lastScroll = 0;
  window.addEventListener('scroll', function () { lastScroll = performance.now(); }, { passive: true, capture: true });
  function num(x) { var v = parseFloat(x); return isFinite(v) ? v : null; }
  function decimals(q) {
    var s = String(+Number(q).toFixed(6)), i = s.indexOf('.');
    return i < 0 ? 0 : Math.min(6, s.length - i - 1);
  }
  function snap(v, q) { return Math.round(v / q) * q; }
  /* what is drawn on device pixels (the grooves of a wheel, the signs of a stepper) is placed
     again when the zoom or the screen changes */
  var drawn = [];
  window.addEventListener('resize', function () {
    for (var i = drawn.length - 1; i >= 0; i--) {
      if (drawn[i].el.isConnected === false) drawn.splice(i, 1); else drawn[i].fn();
    }
  });
  /* a sign of a stepper: a glyph sits where its font puts it, under the middle of the disc and
     soft. Two bars instead, of whole device pixels on whole device pixels, their length and
     their thickness both odd or both even: the cross has four equal arms, at any zoom */
  function sign(b) {
    var r = b.getBoundingClientRect();
    if (!r.width || !r.height) return;
    var dpr = window.devicePixelRatio || 1;
    var t = Math.max(1, Math.round(dpr)), l = t + 2 * Math.round((r.height * SIGN * dpr - t) / 2);
    /* a half pixel that is left over goes above and to the left: a sign a hair high reads as centred */
    var x = Math.ceil((r.width * dpr - l) / 2 - 0.5), y = Math.ceil((r.height * dpr - l) / 2 - 0.5);
    var key = l + ' ' + t + ' ' + x + ' ' + y + ' ' + dpr;
    if (b.__sign === key) return;
    b.__sign = key;
    b.style.setProperty('--sign', l / dpr + 'px');
    b.style.setProperty('--sign-w', t / dpr + 'px');
    b.style.setProperty('--sign-x', x / dpr + 'px');
    b.style.setProperty('--sign-y', y / dpr + 'px');
  }
  /* the stop notes at the foot of a try are gone (REVIEW_2 C6, 2026-12-11): a state that matters is a
     line of the readout. The attributes data-stop-min and data-stop-max are still read, and ignored */
  function stops() {}
  /* Reset shows only once something has been moved (C7): a row away from the value it was made with,
     or a choice of the try away from where it stood */
  function tryOf(el) { return el && el.closest ? el.closest('.try') : null; }
  function resetOf(box) {
    var b = box.querySelectorAll('button'), i;
    for (i = 0; i < b.length; i++) if (b[i].textContent.trim() === 'Reset') return b[i];
    return null;
  }
  function chosen(box) {
    return Array.prototype.map.call(box.querySelectorAll('.surf button'), function (b) { return b.getAttribute('aria-pressed'); }).join();
  }
  function moved(box) {
    if (!box) return;
    var r = resetOf(box);
    if (!r) return;
    if (box.__chosen === undefined) box.__chosen = chosen(box);
    var rows = box.querySelectorAll('.try-row'), m = chosen(box) !== box.__chosen;
    for (var i = 0; !m && i < rows.length; i++) if (rows[i].__away && rows[i].__away()) m = true;
    box.__away = m;      /* Reset stays in its place, dimmed at rest: block 19 (2026-12-16) */
  }
  document.addEventListener('click', function (ev) {
    var box = tryOf(ev.target);
    if (box && resetOf(box)) window.setTimeout(function () { moved(box); }, 0);
  }, true);
  /* the readout (C5): the lines a page writes as "name   value" become a name on the left and the
     value on the right, in the type of the site with tabular figures */
  function lines(out) {
    if (out.__own === out.textContent) return;
    var t = out.textContent, frag = document.createDocumentFragment();
    t.split('\n').forEach(function (ln) {
      if (!ln.trim()) return;
      var m = /^(.*?\S)\s{2,}(\S.*)$/.exec(ln) || /^(.*\D)\s+([\u2212+\-]?\d.*)$/.exec(ln);
      var row = document.createElement('span'), a = document.createElement('span'), b = document.createElement('span');
      row.className = 'try-l';
      a.textContent = m ? m[1].trim() : ln.trim();
      b.textContent = m ? m[2].trim() : '';
      row.appendChild(a); row.appendChild(b);
      frag.appendChild(row);
    });
    out.textContent = '';
    out.appendChild(frag);
    out.__own = out.textContent;
  }
  function readouts(root) {
    var o = root.querySelectorAll ? root.querySelectorAll('.try-out') : [];
    Array.prototype.forEach.call(o, function (out) {
      if (out.__lines) return;
      out.__lines = true;
      lines(out);
      if (window.MutationObserver) new MutationObserver(function () { lines(out); }).observe(out, { childList: true, characterData: true, subtree: true });
    });
  }

  /* THE SYRINGE (2026-12-15, the mould, «Silicone poured»; Federico: «molto più grande, verticale, molto meno diretta:
     a grande spostamento corrisponde piccolo riempimento»; in the lab the mould is cast with the real 100 ml
     catheter-tip syringe, in more than one fill; he chose ONE syringe, prototype S1 of drafts/research/controls_fix).
     The fifth control of the site, only for a volume poured. The page writes
         <div class="try-row" data-control="syringe" data-mode="S1">
           <input class="try-v" type="number" min="0" max=V value="0" data-volume=V data-unit="ml" data-digits="0"
                  data-home="0" data-fill="#AC8168" aria-label=...></div>
     V, the ml to pour (from the CAD), takes N = ceil(V / 100) fills of the syringe, the last one only the rest. The
     field holds the TOTAL POURED in ml, shown on the line of the name; the fill shown is chosen by a stepper
     «− Fill n of N +», a row of this block (data-control="step") put under the syringe. A change writes the field,
     sets field.__syringe = { k, content, poured, contents } (k from 1, content the ml left in syringe k, poured the
     total) and sends, in that call, "input" and "change" on the field and "syringe" (the same detail) on the row; a
     change of the fill sends "syringe" only. Reset: the page writes field.value = 0, every fill is full again and the
     stepper is back on fill 1 (a value above 0 is shared out from fill 1).
     THE DRAWING is the syringe of the scene (drafts/research/src/mould/syringe_geo.py, mm): barrel outside 39.5,
     bore 34 (1 ml = 1.101 mm of stroke), 0 ml at the inner front face, flange 66 x 2.2, catheter tip, dark seal with
     two ribs whose front face reads the scale, rod, thumb disc and ring; an opaline barrel with a black line every
     10 ml. Standing, tip down, at the largest scale that puts it in the room the chip column has left beside the
     scene (SY_MIN to SY_MAX px tall, true proportions); under 600 px, and where that room is under SY_MIN (a low
     window), it lies, tip to the right, as long as the row.
     THE HAND: the plunger is taken anywhere on the drawing and pushed toward the tip (down, or right when lying):
     SY_DRAG px of drag pour 100 ml at every size (Shift a quarter), captured, no inertia, the plunger drawn follows
     in proportion in the same frame; mouse wheel and arrows 1 ml (Shift 10), Page Up/Down 10 ml, Home full, End
     empty, double click full. */
  var SY_NS = 'http://www.w3.org/2000/svg';
  var SY_ID = 34, SY_OD = 39.5, SY_ML = 1000 / (Math.PI * 17 * 17), SY_T1 = 20, SY_T2 = 17;
  var SY_Z0 = SY_T2 + 1.5 + SY_T1 + 3.4, SY_ZF = SY_Z0 + 110 + 23, SY_CAP = 100;
  var SY_ROD = (SY_ZF + 2.2 + 50) - (SY_Z0 + 40 * SY_ML + 13);   /* seal back to disc: 50 mm out of the barrel at 40 ml */
  var SY_FL = 66, SY_FT = 2.2, SY_Z1 = SY_T2, SY_Z2 = SY_Z1 + 1.5, SY_Z3 = SY_Z2 + SY_T1;
  var SY_OUTER = [[3.1, 0], [3.1, 0.3], [3.65, SY_Z1], [5.4, SY_Z1], [5.4, SY_Z2], [4.8, SY_Z2], [5.2, SY_Z3], [6.5, SY_Z3 + 0.4],
    [17, SY_Z0 - 1.2], [SY_OD / 2 - 0.6, SY_Z0 - 0.4], [SY_OD / 2, SY_Z0 + 0.4], [SY_OD / 2, SY_ZF - 5], [SY_OD / 2 + 0.8, SY_ZF - 5],
    [SY_OD / 2 + 0.8, SY_ZF]];
  var SY_LTOT = SY_Z0 + SY_CAP * SY_ML + 13 + SY_ROD + 2 + 2.5 + 30;  /* tip to the top of the ring, drawn out to 100 ml */
  var SY_MIN = 240, SY_MAX = 400, SY_DRAG = 200, SY_NARROW = '(max-width:600px)';
  var SY_SC = 1 / SY_ML;    /* board 3: standing, 100 ml are 100 px (the syringe 298 px tall); the hand 2 px a ml */
  var syUid = 0;
  function syEl(tag, attrs, parent) {
    var n = document.createElementNS(SY_NS, tag);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }
  function f3(x) { return (Math.round(x * 1000) / 1000).toString(); }
  /* the syringe in an <svg>: o 'v' (tip down) or 'h' (tip right), sc px/mm, the figures every `every` ml */
  function syDraw(svg, o, sc, every, fs, uid) {
    var W = SY_FL / 2, w, h;
    if (o === 'v') { w = 2 * W * sc; h = SY_LTOT * sc; } else { w = SY_LTOT * sc; h = 2 * W * sc; }
    svg.setAttribute('width', f3(w)); svg.setAttribute('height', f3(h));
    svg.setAttribute('viewBox', '0 0 ' + f3(w) + ' ' + f3(h));
    var c = W * sc;
    function P(z, r) { return o === 'v' ? [c + r * sc, (SY_LTOT - z) * sc] : [(SY_LTOT - z) * sc, c - r * sc]; }
    function poly(pts) { return pts.map(function (p, i) { var q = P(p[0], p[1]); return (i ? 'L' : 'M') + f3(q[0]) + ' ' + f3(q[1]); }).join(' ') + ' Z'; }
    function side(prof) {
      var a = prof.map(function (p) { return [p[1], p[0]]; }), b = prof.slice().reverse().map(function (p) { return [p[1], -p[0]]; });
      return poly(a.concat(b));
    }
    function box(z0, z1, r0, r1) { return poly([[z0, r0], [z1, r0], [z1, r1], [z0, r1]]); }
    var defs = syEl('defs', {}, svg);
    function across(id, stops) {
      var g = syEl('linearGradient', { id: uid + id, x1: '0', y1: '0', x2: o === 'v' ? '1' : '0', y2: o === 'v' ? '0' : '1' }, defs);
      stops.forEach(function (s) { syEl('stop', { offset: s[0], 'class': s[1], 'stop-opacity': s[2] }, g); });
      return 'url(#' + uid + id + ')';
    }
    var gGlass = across('g', [[0, 'sy-c1', 0.10], [0.16, 'sy-c1', 0.30], [0.26, 'sy-c1', 0.14], [0.62, 'sy-c1', 0.05], [0.78, 'sy-c1', 0.16], [0.9, 'sy-c1', 0.06], [1, 'sy-c1', 0.10]]);
    var gSil = across('s', [[0, 'sy-fill', 0.72], [0.3, 'sy-fill', 1], [1, 'sy-fill', 0.78]]);
    var gSeal = across('r', [[0, 'sy-s0', 1], [0.25, 'sy-ctl', 1], [0.55, 'sy-s0', 1], [1, 'sy-s0', 1]]);
    var gRod = across('p', [[0, 'sy-c1', 0.30], [0.3, 'sy-c1', 0.55], [1, 'sy-c1', 0.32]]);
    /* the opaline body first, then what it holds seen through the wall, then the reflections, the walls, the print */
    syEl('path', { 'class': 'sy-glass', d: side(SY_OUTER) }, svg);
    var inside = syEl('g', { 'class': 'sy-inside' }, svg);
    var sil = syEl('path', { fill: gSil, 'class': 'sy-sil' }, inside);
    var mv = syEl('g', { 'class': 'sy-move' }, inside);
    var zs = SY_Z0, h2 = SY_ID / 2 - 0.05;
    syEl('path', { fill: gSeal, d: side([[0, zs - 3], [6, zs - 2.8], [12.5, zs - 1.4], [15.5, zs - 0.4], [h2, zs + 0.4], [h2, zs + 2.6],
      [h2 - 1, zs + 3.4], [h2 - 1, zs + 9.6], [h2, zs + 10.4], [h2, zs + 12.4], [h2 - 1.5, zs + 13], [0, zs + 13]]) }, mv);
    var zr0 = zs + 13, zd = zr0 + SY_ROD;
    syEl('path', { 'class': 'sy-rod', fill: gRod, d: box(zr0, zr0 + 2, -14.5, 14.5) }, mv);
    syEl('path', { 'class': 'sy-rod', fill: gRod, d: box(zr0 + 2, zd, -15.5, 15.5) }, mv);
    syEl('path', { 'class': 'sy-rib', d: box(zr0 + 2, zd, -1, 1) }, mv);
    syEl('path', { 'class': 'sy-disc', d: side([[17.6, zd], [18, zd + 0.4], [18, zd + 1.6], [17.6, zd + 2]]) }, mv);
    var cz = zd + 2 + 2.5 + 15, q = P(cz, 0), r1 = 15 * sc, r2 = 12.6 * sc;
    syEl('path', { 'class': 'sy-disc', d: box(zd + 2, cz - 14.6, -2.5, 2.5) }, mv);
    syEl('path', { 'class': 'sy-disc', 'fill-rule': 'evenodd', d:
      'M' + f3(q[0] - r1) + ' ' + f3(q[1]) + ' a' + f3(r1) + ' ' + f3(r1) + ' 0 1 0 ' + f3(2 * r1) + ' 0 a' + f3(r1) + ' ' + f3(r1) + ' 0 1 0 ' + f3(-2 * r1) + ' 0 Z ' +
      'M' + f3(q[0] - r2) + ' ' + f3(q[1]) + ' a' + f3(r2) + ' ' + f3(r2) + ' 0 1 0 ' + f3(2 * r2) + ' 0 a' + f3(r2) + ' ' + f3(r2) + ' 0 1 0 ' + f3(-2 * r2) + ' 0 Z' }, mv);
    syEl('path', { fill: gGlass, d: side(SY_OUTER) }, svg);
    syEl('path', { 'class': 'sy-wall', d: box(SY_Z0, SY_ZF - 5, SY_ID / 2, SY_OD / 2) }, svg);
    syEl('path', { 'class': 'sy-wall', d: box(SY_Z0, SY_ZF - 5, -SY_OD / 2, -SY_ID / 2) }, svg);
    var fr = 2.2, fl = SY_FL / 2;
    syEl('path', { 'class': 'sy-flange', d: poly([[SY_ZF, -fl + fr], [SY_ZF, fl - fr], [SY_ZF + 0.6, fl], [SY_ZF + SY_FT - 0.6, fl], [SY_ZF + SY_FT, fl - fr],
      [SY_ZF + SY_FT, -fl + fr], [SY_ZF + SY_FT - 0.6, -fl], [SY_ZF + 0.6, -fl]]) }, svg);
    /* the print: a line every 10 ml on whole device pixels, the figures every `every` ml */
    var dpr = window.devicePixelRatio || 1, pr = syEl('g', { 'class': 'sy-print' }, svg);
    /* board 3: the lines as long as leaves a figure of three digits GAP from its line and from the wall */
    var GAP = window.Regs && window.Regs.STYLE ? window.Regs.STYLE.GAP : 4;
    var len = o === 'h' ? 0.42 * SY_OD : Math.max(0.12 * SY_OD, Math.min(0.42 * SY_OD, ((SY_ID + SY_OD) / 2 * sc - 2 * GAP - 0.5 - 1.8 * fs) / sc));
    for (var m = 0; m <= SY_CAP; m += 10) {
      var z = SY_Z0 + m * SY_ML, a = P(z, SY_OD / 2 - 0.3), b = P(z, SY_OD / 2 - len);
      if (o === 'v') { var y = (Math.floor(a[1] * dpr) + 0.5) / dpr; syEl('line', { x1: f3(a[0]), x2: f3(b[0]), y1: f3(y), y2: f3(y) }, pr); }
      else { var x = (Math.floor(a[0] * dpr) + 0.5) / dpr; syEl('line', { x1: f3(x), x2: f3(x), y1: f3(a[1]), y2: f3(b[1]) }, pr); }
      /* no figures where even every 50 ml they would touch; none that cannot keep GAP from the flange */
      var fy = P(SY_ZF, 0), my2 = P(z, 0), clearF = o !== 'v' || Math.abs(fy[1] - my2[1]) - 0.37 * fs >= GAP;
      if (every && m > 0 && m % every === 0 && clearF) {
        var tx = syEl('text', { 'class': 'sy-n', 'dominant-baseline': 'central' }, pr), e = P(z, SY_OD / 2 - len);
        if (o === 'v') { tx.setAttribute('x', f3(e[0] - GAP - 0.5)); tx.setAttribute('y', f3(e[1])); tx.setAttribute('text-anchor', 'end'); }
        else { tx.setAttribute('x', f3(e[0])); tx.setAttribute('y', f3(e[1] + 1.5 + fs * 0.55)); tx.setAttribute('text-anchor', 'middle'); }
        tx.textContent = String(m);
      }
    }
    /* board 3 (2026-12-16, Federico): a figure over the dark rubber of the seal is drawn again in a light tone, clipped
       to the seal, so every figure reads at every level («100» at rest sits on the seal) */
    var clip = syEl('clipPath', { id: uid + 'k' }, defs), crect = syEl('rect', { x: '0', y: '0', width: '0', height: '0' }, clip);
    var lit = syEl('g', { 'class': 'sy-print is-on', 'clip-path': 'url(#' + uid + 'k)' }, svg);
    Array.prototype.forEach.call(pr.querySelectorAll('text'), function (t) { lit.appendChild(t.cloneNode(true)); });
    function seal(ml) {
      var a = P(SY_Z0 + ml * SY_ML - 3, SY_OD / 2), b = P(SY_Z0 + ml * SY_ML + 13, -SY_OD / 2);
      crect.setAttribute('x', f3(Math.min(a[0], b[0]))); crect.setAttribute('y', f3(Math.min(a[1], b[1])));
      crect.setAttribute('width', f3(Math.abs(b[0] - a[0]))); crect.setAttribute('height', f3(Math.abs(b[1] - a[1])));
    }
    return {
      w: w, h: h, sc: sc, o: o,
      /* the plunger and the silicone for ml in the syringe */
      set: function (ml) {
        var d = ml * SY_ML * sc;
        mv.setAttribute('transform', o === 'v' ? 'translate(0 ' + f3(-d) + ')' : 'translate(' + f3(-d) + ' 0)');
        var s = SY_Z0 + ml * SY_ML;
        seal(ml);
        sil.setAttribute('d', ml <= 1e-6 ? '' : side([[1.45, 0.3], [1.5, SY_Z3], [2.6, SY_Z0 - 2.4], [SY_ID / 2 - 2, SY_Z0 - 0.3], [h2, SY_Z0], [h2, s + 0.4],
          [15.5, s - 0.4], [12.5, s - 1.4], [6, s - 2.8], [0, s - 3]]));
      }
    };
  }
  /* the room the chip column leaves for the standing syringe: the column ends with the scene (the model-viewer), the
     Reset of the try counted even while it is hidden, so the drawing does not change when it comes */
  function syRoom(row, cur) {
    var col = row.closest ? row.closest('.mv-parts') : null, stage = col && col.parentNode;
    var mv = stage && stage.querySelector ? stage.querySelector('model-viewer') : null;
    if (!col || !mv) return SY_MAX;
    var bottom = mv.getBoundingClientRect().bottom, used = 0, extra = 0;
    var walk = function (p) {
      for (var n = p.firstElementChild; n; n = n.nextElementSibling) {
        if (n.hidden) {
          if (n.tagName === 'BUTTON' && n.textContent.trim() === 'Reset') {
            var any = col.querySelector('.mv-part:not([hidden])');
            extra += (any ? any.getBoundingClientRect().height : 20) + 4 + 3;
          }
          continue;
        }
        var r = n.getBoundingClientRect();
        if (r.height) used = Math.max(used, r.bottom);
      }
    };
    walk(col);
    Array.prototype.forEach.call(col.querySelectorAll(':scope > .try'), walk);
    var pad = parseFloat(getComputedStyle(col).paddingBottom) || 0;
    return Math.min(SY_MAX, cur + bottom - used - pad - extra);
  }
  function syringeUp(row) {
    var field = row.querySelector('.try-v');
    var out = document.createElement('output'), figs = document.createTextNode(''), unit = document.createElement('span');
    out.className = 'try-num'; unit.className = 'try-u';
    out.appendChild(figs); out.appendChild(unit);
    out.setAttribute('aria-hidden', 'true');
    var wrap = document.createElement('div');
    wrap.className = 'try-syringes';
    row.classList.add('is-ctl', 'is-syringe');
    row.insertBefore(wrap, row.firstChild);
    row.insertBefore(out, wrap.nextSibling);
    var poured = [], b = null, dr = null, cur = 0, P = null, hgt = SY_MAX;
    function raw() { return VAL && VAL.get ? VAL.get.call(field) : field.value; }
    function setRaw(x) { if (VAL && VAL.set) VAL.set.call(field, x); else field.value = x; }
    function vol() { return num(field.getAttribute('data-volume')) || num(field.max) || SY_CAP; }
    function N() { return Math.max(1, Math.ceil(vol() / SY_CAP - 1e-9)); }
    function capOf(k) { return Math.min(SY_CAP, vol() - k * SY_CAP); }
    function total() { return poured.reduce(function (a, c) { return a + c; }, 0); }
    function off() { return field.disabled; }
    function share(t) {
      poured = [];
      for (var k = 0; k < N(); k++) { var p = Math.max(0, Math.min(capOf(k), t)); poured.push(p); t -= p; }
      if (total() <= 1e-9) cur = 0;
      cur = Math.min(cur, N() - 1);
    }
    share(num(raw()) || 0);
    /* the fills (board 3, 2026-12-16): one segment a fill under the name «Fill», the level of each segment is what is
       left in that fill, the chosen one tinted; a press or the arrows choose the fill the syringe shows */
    var fname = document.createElement('span'), seg = document.createElement('div'), cells = [];
    fname.className = 'try-n'; fname.textContent = 'Fill';
    seg.className = 'try-fills';
    seg.setAttribute('role', 'radiogroup');
    seg.setAttribute('aria-label', 'Fill of the syringe shown');
    row.parentNode.insertBefore(fname, row.nextSibling);
    row.parentNode.insertBefore(seg, fname.nextSibling);
    function choose(k) {
      if (off() || k === cur) return;
      if (glide) glide.stop();
      cur = k;
      show();
      var d = detail(cur);
      field.__syringe = d;
      row.dispatchEvent(new CustomEvent('syringe', { bubbles: true, detail: d }));
    }
    function cellsUp() {
      var n = N();
      if (cells.length === n) return;
      while (seg.firstChild) seg.removeChild(seg.firstChild);
      cells = [];
      for (var k = 0; k < n; k++) {
        var c = document.createElement('button'), i = document.createElement('i');
        c.type = 'button'; c.className = 'try-fill';
        c.setAttribute('role', 'radio');
        c.appendChild(document.createTextNode(String(k + 1)));
        i.appendChild(document.createElement('b'));
        c.appendChild(i);
        c.addEventListener('click', choose.bind(null, k));
        c.addEventListener('keydown', function (ev) {
          var d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[ev.key];
          if (!d) return;
          ev.preventDefault();
          var k2 = Math.max(0, Math.min(N() - 1, cur + d));
          choose(k2);
          cells[k2].focus({ preventScroll: true });
        });
        seg.appendChild(c);
        cells.push(c);
      }
    }
    /* lying under 600 px, and wherever the column leaves less than SY_MIN px for it standing (a low window): never a
       squeezed syringe in between */
    function orient(room) { return (window.matchMedia && matchMedia(SY_NARROW).matches) || room < SY_LTOT * SY_SC - 0.5 ? 'h' : 'v'; }
    /* the drawing, made again when the orientation, the width, the room, the volume or the type change */
    function build() {
      var Wc = wrap.clientWidth, fs = parseFloat(getComputedStyle(wrap).fontSize) || 11;
      if (!Wc) return;
      var room = syRoom(row, b ? b.getBoundingClientRect().height : 0), o = orient(room);
      if (o === 'v') hgt = room;
      var k = [o, Wc, Math.round(hgt), vol(), fs].join();
      if (P === k) return;
      P = k;
      while (wrap.firstChild) wrap.removeChild(wrap.firstChild);
      var sc = o === 'v' ? SY_SC : Wc / SY_LTOT;
      var pitch = 10 * SY_ML * sc, need = o === 'v' ? fs * 1.15 : fs * 1.75 + 3, every = pitch >= need ? 10 : 2 * pitch >= need ? 20 : 5 * pitch >= need ? 50 : 0;
      wrap.classList.toggle('is-h', o === 'h');
      var had = b && document.activeElement === b;
      b = document.createElement('div');
      b.className = 'try-syringe';
      b.tabIndex = 0;
      b.setAttribute('role', 'slider');
      b.setAttribute('aria-orientation', o === 'v' ? 'vertical' : 'horizontal');
      var svg = syEl('svg', { 'aria-hidden': 'true', focusable: 'false' }, b);
      dr = syDraw(svg, o, sc, every, fs, 'sy' + (++syUid) + '-');
      wrap.appendChild(b);
      hand(b);
      if (had) b.focus({ preventScroll: true });
    }
    function show() {
      build();
      if (!dr) return;
      var k = cur, cap = capOf(k), left = cap - poured[k];
      dr.set(left);
      b.setAttribute('aria-label', (field.getAttribute('aria-label') || 'Silicone poured') + ', fill ' + (k + 1) + ' of ' + N());
      b.setAttribute('aria-valuemin', '0');
      b.setAttribute('aria-valuemax', f3(cap));
      b.setAttribute('aria-valuenow', f3(poured[k]));
      var pr = Math.round(poured[k]);   /* whole ml that add up: poured and left from the same rounding */
      b.setAttribute('aria-valuetext', pr + ' ml poured, ' + Math.max(0, Math.round(cap - pr)) + ' ml left of ' + Math.round(cap));
      if (off()) b.setAttribute('aria-disabled', 'true'); else b.removeAttribute('aria-disabled');
      var t = total(), u = field.getAttribute('data-unit') || 'ml', dg = num(field.getAttribute('data-digits')) || 0;
      var tx = typeof field.__show === 'function' ? field.__show(t) : t.toFixed(dg);
      if (figs.nodeValue !== tx) figs.nodeValue = tx;
      if (unit.textContent !== u) unit.textContent = u;
      if (row.classList.contains('is-off') !== off()) row.classList.toggle('is-off', off());
      cellsUp();
      cells.forEach(function (c, k) {
        var on = k === cur, cap = capOf(k), left = cap - poured[k], w = (100 * left / cap).toFixed(2) + '%';
        if (c.getAttribute('aria-checked') !== String(on)) c.setAttribute('aria-checked', String(on));
        c.tabIndex = on ? 0 : -1;
        if (c.disabled !== off()) c.disabled = off();
        c.setAttribute('aria-label', 'Fill ' + (k + 1) + ' of ' + N() + ', ' + Math.round(left) + ' ml left');
        if (c.lastChild.firstChild.style.width !== w) c.lastChild.firstChild.style.width = w;
      });
      var fc = field.getAttribute('data-fill') || row.getAttribute('data-fill');
      if (fc && wrap.__fill !== fc) { wrap.__fill = fc; wrap.style.setProperty('--syr-fill', fc); }
      moved(tryOf(row));
    }
    function detail(k) {
      return { k: k + 1, content: capOf(k) - poured[k], poured: total(), contents: poured.map(function (p, i) { return capOf(i) - p; }) };
    }
    /* fill k poured p ml: the field, the row, then the page, in this call */
    function put(k, p) {
      if (off()) return false;
      p = Math.max(0, Math.min(capOf(k), p));
      if (Math.abs(p - poured[k]) < 1e-9) return false;
      poured[k] = p;
      setRaw(String(+total().toFixed(6)));
      show();
      var d = detail(k);
      field.__syringe = d;
      field.dispatchEvent(new Event('input', { bubbles: true }));
      field.dispatchEvent(new Event('change', { bubbles: true }));
      row.dispatchEvent(new CustomEvent('syringe', { bubbles: true, detail: d }));
      return true;
    }
    if (VAL && VAL.get && VAL.set) {
      try {
        Object.defineProperty(field, 'value', { configurable: true,
          get: function () { return VAL.get.call(field); },
          set: function (x) { if (glide) glide.stop(); VAL.set.call(field, x); share(num(x) || 0); show(); field.__syringe = detail(cur); } });
      } catch (e) { /* follows at its next change */ }
    }
    if (window.MutationObserver) new MutationObserver(function () { share(Math.min(total(), vol())); P = null; show(); }).observe(field, { attributes: true,
      attributeFilter: ['disabled', 'aria-label', 'data-unit', 'data-digits', 'data-volume', 'data-fill'] });
    /* regolatori 5: a key, a notch or a double click pours in a glide (the fill shown); the hand stops it */
    var glide = window.Regs && window.Regs.glider ? window.Regs.glider(function (p) { put(cur, p); }, function () { return poured[cur]; }) : null;
    function pourTo(p) { p = Math.max(0, Math.min(capOf(cur), p)); if (glide) glide.go(p); else put(cur, p); }
    function goal() { return glide ? glide.goal() : poured[cur]; }
    function hand(el) {
      var drag = null, pos = 0, inAt = 0, roll = 0;
      el.addEventListener('pointerdown', function (ev) {
        if (ev.button !== 0 || off()) return;
        if (glide) glide.stop();
        drag = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, p0: poured[cur] };
        pos = poured[cur];
        try { el.setPointerCapture(ev.pointerId); } catch (e) { /* an old browser */ }
        el.classList.add('is-held');
        row.classList.add('is-turning');
      });
      el.addEventListener('pointermove', function (ev) {
        if (!drag || ev.pointerId !== drag.id) return;
        var da = dr.o === 'v' ? ev.clientY - drag.y : ev.clientX - drag.x;
        drag.x = ev.clientX; drag.y = ev.clientY;
        if (!da) return;
        /* toward the tip pours, SY_DRAG px for 100 ml at every size */
        pos = Math.max(0, Math.min(capOf(cur), pos + da * SY_CAP / SY_DRAG * (ev.shiftKey ? 0.25 : 1)));
        /* regolatori 5: the plunger where the hand is, continuous (only the figure is whole ml) */
        put(cur, pos);
      });
      function end(ev) {
        if (!drag || (ev && ev.pointerId !== drag.id)) return;
        var id = drag.id;
        drag = null;
        el.classList.remove('is-held');
        row.classList.remove('is-turning');
        try { el.releasePointerCapture(id); } catch (e) { /* already */ }
      }
      el.addEventListener('pointerup', end);
      el.addEventListener('pointercancel', end);
      el.addEventListener('lostpointercapture', end);
      el.addEventListener('dblclick', function () { pourTo(0); });
      el.addEventListener('pointerenter', function () { inAt = performance.now(); roll = 0; });
      el.addEventListener('wheel', function (ev) {
        var now = performance.now();
        if (off() || (document.activeElement !== el && (now - inAt < HOVER_MS || now - lastScroll < SCROLL_MS))) return;
        ev.preventDefault();
        var k = ev.deltaMode === 1 ? NOTCH / 3 : ev.deltaMode === 2 ? NOTCH : 1;
        roll += (Math.abs(ev.deltaX) > Math.abs(ev.deltaY) ? ev.deltaX : ev.deltaY) * k;
        var n = roll < 0 ? Math.ceil(roll / NOTCH) : Math.floor(roll / NOTCH);
        if (n) { roll -= n * NOTCH; pourTo(Math.round(goal()) + n * (ev.shiftKey ? 10 : 1)); }
      }, { passive: false });
      el.addEventListener('keydown', function (ev) {
        var n = 0, big = ev.shiftKey ? 10 : 1;
        if (ev.key === 'ArrowDown' || ev.key === 'ArrowRight') n = big;
        else if (ev.key === 'ArrowUp' || ev.key === 'ArrowLeft') n = -big;
        else if (ev.key === 'PageDown') n = 10;
        else if (ev.key === 'PageUp') n = -10;
        else if (ev.key === 'Home' || ev.key === 'End') { ev.preventDefault(); pourTo(ev.key === 'Home' ? 0 : capOf(cur)); return; }
        if (!n) return;
        ev.preventDefault();
        pourTo(Math.round(goal()) + n);
      });
    }
    if (window.ResizeObserver) {
      var ro = new ResizeObserver(function () { show(); });
      ro.observe(wrap);
      var col = row.closest ? row.closest('.mv-parts') : null, mvw = col && col.parentNode && col.parentNode.querySelector('model-viewer');
      if (mvw) ro.observe(mvw);
    }
    if (window.matchMedia) { var mq = matchMedia(SY_NARROW); if (mq.addEventListener) mq.addEventListener('change', show); else mq.addListener(show); }
    row.__away = function () { return total() > 1e-9; };
    row.__syringe = { els: function () { return [b]; }, poured: function () { return poured.slice(); }, fill: function () { return cur; },
      scale: function () { return dr ? dr.sc : 0; }, height: function () { return hgt; } };
    show();
  }

  /* THE DRAWN REGULATORS (board 3 of drafts/research/controls_fix, approved by Federico 2026-12-16: «stesso stile,
     lettere e numeri non attaccati, ben proporzionati, parti di una stessa libreria»). Each is one <canvas> painted in
     device pixels by window.Regs (above this block): one style sheet (Regs.STYLE), one light, one index (the point 6 x 4
     in the accent), figures in the site font at --fs-xs with at least GAP px of white round their ink. A row
         <div class="try-row" data-control="tape|tape-curved|slide|crank|holes|map"><input class="try-v" ...></div>
     reads its field as the wheel does (min, max, value, step, data-fine, data-digits, data-unit, data-sign, data-home,
     aria-label, field.__show) and writes it back in the call of the pointer or key event that moved it, then "input"
     and "change" leave in that call (the page sets its nodes and asks for a frame there: the model is drawn in the
     next frame, the regulator in this one). A page that writes field.value, min, max or disabled is followed in that
     call. Per kind:
       tape          a straight graduated tape under the fixed point (a linear travel: Z of the platform). The scale is
                     the mechanical range (data-lo, data-hi, else min and max as the row was made); min and max are what
                     is free now (the rest dimmed). data-pxu px of hand a unit (2), data-ticks "minor,mid,major,every"
                     (1,5,10,20). The hand takes the scale: drag right, smaller values under the point.
       tape-curved   the same tape bent on the one radius ARC_R (an angle: joints, tilt), pxu 4 when the range fits in
                     480 px, else 2; figures signed.
       slide         a rail with its scale, a lit carriage and the two stops (the sliding pins of the guide): detents
                     every data-detent (else step) plus the two stops; data-major ticks (5 detents).
       crank         the crank of the bench at its proportions, endless both ways: the field in turns, one turn of the
                     hand round the hub one turn; arrows 1/24 turn, Page one turn.
       holes         positions on their true arc, a pin in the chosen hole and the link from the pivot (the release hole
                     of the bench): the stations min, min + step ... max, in degrees from the vertical; data-labels the
                     stations that carry a figure (all if absent). Press or drag: the hole the finger points at.
       map           the plan of the points (the artifact): data in <script type="application/json" class="try-map">
                     inside the row ({box, paths, pts}); the field is the index from 1. The name of the point under the
                     mouse is read on the line of the row in a muted tone, and becomes the value on the press. */
  var RG_KINDS = { tape: 1, 'tape-curved': 1, slide: 1, crank: 1, holes: 1, map: 1 };
  function rgUp(row, kind) {
    var R = window.Regs, field = row.querySelector('.try-v');
    if (!R || !R.tape) return false;
    var out = document.createElement('output'), figs = document.createTextNode(''), unit = document.createElement('span');
    out.className = 'try-num'; unit.className = 'try-u';
    out.appendChild(figs); out.appendChild(unit);
    out.setAttribute('aria-hidden', 'true');
    row.classList.add('is-ctl', 'is-rg', 'is-' + kind);
    function raw() { return VAL && VAL.get ? VAL.get.call(field) : field.value; }
    function setRaw(x) { if (VAL && VAL.set) VAL.set.call(field, x); else field.value = x; }
    function at(n) { return num(field.getAttribute(n)); }
    function value() { return num(raw()); }
    var lo0 = at('data-lo'), hi0 = at('data-hi');
    if (lo0 === null) lo0 = num(field.min);
    if (hi0 === null) hi0 = num(field.max);
    var stp = at('data-step') || num(field.step) || 1, fine = at('data-fine') || stp, rest = value();
    function free() { var a = num(field.min), b = num(field.max); return [a === null ? lo0 : a, b === null ? hi0 : b]; }
    function digits() { var d = at('data-digits'); return d !== null ? Math.max(0, Math.min(6, Math.round(d))) : decimals(fine); }
    function text(v) {
      if (v === null || v === undefined) return raw();
      if (typeof field.__show === 'function') return field.__show(v);
      var t = Math.abs(v).toFixed(digits()), zero = Number(t) === 0;
      if (v < 0 && !zero) return '−' + t;
      return (v > 0 && !zero && field.getAttribute('data-sign') === 'always' ? '+' : '') + t;
    }
    function said(v) { var u = field.getAttribute('data-unit') || ''; return text(v) + (u === '°' || u === '%' ? u : u ? ' ' + u : ''); }
    var home = at('data-home');
    if (home === null) home = rest === null ? 0 : rest;
    var api = null, st = null, map = null, peeking = null;
    var o = { label: field.getAttribute('aria-label') || '', fmt: said, home: home, v: rest === null ? 0 : rest };
    if (kind === 'tape' || kind === 'tape-curved') {
      var curved = kind === 'tape-curved', tks = (field.getAttribute('data-ticks') || '').split(',').map(Number);
      var pxu = at('data-pxu') || (curved ? ((hi0 - lo0) * 4 <= 480 ? 4 : 2) : 2);
      o.lo = lo0; o.hi = hi0; o.fine = fine; o.step = stp; o.pxu = pxu; o.curved = curved; o.free = free; o.arcR = at('data-arc-r');
      o.minor = tks[0] || 1; o.mid = tks[1] || 5; o.major = tks[2] || 10; o.every = tks[3] || (curved && pxu === 4 ? 10 : 20);
      if (curved) o.lab = function (u) { return (u > 0 ? '+' : u < 0 ? '−' : '') + Math.abs(Math.round(u)); };
      api = R.tape(row, o);
    } else if (kind === 'slide') {
      var det = at('data-detent') || stp;
      o.lo = lo0; o.hi = hi0; o.detent = det; o.fine = det; o.step = det; o.minor = det; o.major = at('data-major') || 5 * det;
      api = R.slide(row, o);
    } else if (kind === 'crank') {
      api = R.crank(row, o);
    } else if (kind === 'holes') {
      var labs = (field.getAttribute('data-labels') || '').split(',').filter(Boolean).map(Number), list = [];
      for (var h = lo0; h <= hi0 + 1e-9; h += stp) list.push(+h.toFixed(6));
      st = list;
      o.stations = list.map(function (v) { return [v, !labs.length || labs.some(function (l) { return Math.abs(l - v) < 1e-9; }) ? String(Math.round(v)) : '']; });
      o.rows = at('data-rows') || 4; o.pivot = field.getAttribute('data-pivot') || 'tl';
      o.base = at('data-base') === null ? -90 : at('data-base'); o.dir = at('data-dir') || 1;
      o.i = idx(o.v);
      o.fmt = function (i) { return said(st[i]); };
      api = R.selector(row, o);
    } else if (kind === 'map') {
      var src = row.querySelector('script.try-map');
      try { map = JSON.parse(src ? src.textContent : 'null'); } catch (e) { map = null; }
      if (!map) return false;
      o.data = map; o.i = Math.max(-1, Math.round(o.v) - 1);
      o.name = function (i) { return typeof field.__show === 'function' ? field.__show(i + 1) : String(i + 1); };
      o.fmt = function (i) { return o.name(i); };
      /* the name under the mouse on the line only: the state is not read back from the field here, since the map calls
         this before the hand's value has reached the field (a press was undone, regolatori 4) */
      o.peek = function (t) { peeking = t; line(); };
      api = R.map(row, o);
    }
    function idx(v) {
      var b = 0;
      for (var i = 1; i < st.length; i++) if (Math.abs(st[i] - v) < Math.abs(st[b] - v)) b = i;
      return b;
    }
    /* the state of the drawing from the value of the field */
    function stateOf(v) {
      if (v === null) return null;
      if (kind === 'holes') return { i: idx(v) };
      /* the map: no divot chosen below 1 (the artifact, its pointer on the board), drawn without its index */
      if (kind === 'map') return { i: Math.max(-1, Math.min(map.pts.length - 1, Math.round(v) - 1)) };
      return { v: v };
    }
    function valueOf(S) { return kind === 'holes' ? st[S.i] : kind === 'map' ? S.i + 1 : S.v; }
    row.insertBefore(out, row.firstChild);
    var lbl = o.label;
    function line() {
      var v = value(), u = field.getAttribute('data-unit') || '', tx = peeking || text(v);
      if (figs.nodeValue !== tx) figs.nodeValue = tx;
      var uu = peeking ? '' : u;
      if (unit.textContent !== uu) { unit.textContent = uu; unit.classList.toggle('is-tight', uu === '°' || uu === '%' || uu === ''); }
      out.classList.toggle('is-peek', !!peeking);
    }
    function sync() {
      var v = value(), off = field.disabled;
      line();
      if (row.classList.contains('is-off') !== off) row.classList.toggle('is-off', off);
      var l2 = field.getAttribute('aria-label') || '';
      if (l2 !== lbl) { lbl = l2; api.el.setAttribute('aria-label', l2); }
      var s = stateOf(v), ch = api.look.off !== off;
      api.look.off = off;
      if (s) api.set(s, true); else if (ch) api.paint();
      moved(tryOf(row));
    }
    /* the hand moved it: the field, the line, then the page, in this call */
    api.on(function (S) {
      var v = valueOf(S);
      if (field.disabled || v === null || v === undefined) return;
      var v0 = value();
      if (v0 !== null && Math.abs(v - v0) < 1e-9) return;
      setRaw(String(+(+v).toFixed(6)));
      peeking = null;
      sync();
      field.dispatchEvent(new Event('input', { bubbles: true }));
      field.dispatchEvent(new Event('change', { bubbles: true }));
    });
    if (VAL && VAL.get && VAL.set) {
      try {
        Object.defineProperty(field, 'value', { configurable: true,
          get: function () { return VAL.get.call(field); },
          set: function (x) {
            /* a page that writes another value (Reset) ends a glide; the same value written back does not */
            var was = value(); VAL.set.call(field, x);
            if (api.stopGlide && was !== null && Math.abs((num(x) || 0) - was) > 1e-6) api.stopGlide();
            sync();
          } });
      } catch (e) { /* the row then follows at its next change */ }
    }
    if (window.MutationObserver) new MutationObserver(sync).observe(field, { attributes: true, attributeFilter: WATCH });
    row.__away = function () { var v = value(); return rest !== null && v !== null && Math.abs(v - rest) > 1e-9; };
    row.__rg = api;
    sync();
    return true;
  }

  function upgrade(row) {
    if (row.__try) return;
    var field = row.querySelector('.try-v');
    if (!field) return;
    row.__try = true;
    if (row.getAttribute('data-control') === 'syringe') { syringeUp(row); return; }
    if (RG_KINDS[row.getAttribute('data-control')] && rgUp(row, row.getAttribute('data-control'))) return;
    var isWheel = row.getAttribute('data-control') === 'wheel';
    var old = row.querySelectorAll('.try-step');
    var down = old.length > 1 ? old[0] : null, up = old.length > 1 ? old[old.length - 1] : null;
    var own = !down;                          /* the buttons are made here */
    var out = document.createElement('output'), figs = document.createTextNode(''), unit = document.createElement('span');
    out.className = 'try-num';
    unit.className = 'try-u';
    out.appendChild(figs);
    out.appendChild(unit);
    var wheel = null, cv = null, ctx = null, WL = null, img = null, key = '', pos = null, look = null, note = null, drag = null;

    function raw() { return VAL && VAL.get ? VAL.get.call(field) : field.value; }
    function setRaw(x) { if (VAL && VAL.set) VAL.set.call(field, x); else field.value = x; }
    function lo() { return num(field.min); }
    function hi() { return num(field.max); }
    function clamp(v) { return Math.max(lo(), Math.min(hi(), v)); }
    function numeric() { return field.type === 'number' && lo() !== null && hi() !== null && hi() >= lo(); }
    function off() { return field.disabled; }
    function value() { return num(raw()); }
    function stepOf() {
      var s = num(field.getAttribute('data-step')) || num(field.step) || num(field.getAttribute('data-key-step'));
      return s && s > 0 ? s : Math.max(1e-6, (hi() - lo()) / 100);
    }
    function fineOf() {
      var f = num(field.getAttribute('data-fine'));
      if (f && f > 0) return f;
      return isWheel ? stepOf() / 10 : stepOf();
    }
    function digits() {
      var d = num(field.getAttribute('data-digits'));
      if (d !== null) return Math.max(0, Math.min(6, Math.round(d)));
      return own || isWheel ? decimals(isWheel ? fineOf() : stepOf()) : 0;
    }
    /* the value as the row shows it: its digits, an English point, a true minus */
    function text() {
      var v = value();
      if (field.type !== 'number' || v === null) return raw();
      if (typeof field.__show === 'function') return field.__show(v);
      var t = Math.abs(v).toFixed(digits()), zero = Number(t) === 0;
      if (v < 0 && !zero) return '−' + t;
      return (v > 0 && !zero && field.getAttribute('data-sign') === 'always' ? '+' : '') + t;
    }
    /* THE WHEEL: the drum is painted (whPaint) for the arc s rolled, in px, in the call that changes the value or
       the hand. A drag rolls the surface as far as the hand: the whole span of the control in WH_STROKE px (or
       data-stroke on the field or the row), whatever the size of the drum; the span is data-span, else max - min as
       the row was made, so a page that tightens min and max as other axes move does not change the gain. A wheel
       with no ends (more than WH_ENDLESS steps) keeps the ratio of before, a step every WH_STEP_PX. The surface holds
       what the hand rolled while it stands within half a fine change of the value; a stop holds both. */
    var span = 0, ref = null, cssW = 0, cssH = 0;
    function spanOf() {
      if (!(span > 0)) span = num(field.getAttribute('data-span')) || ((hi() || 0) - (lo() || 0));
      return span > 0 ? span : 1;
    }
    function gain() {
      var st = num(field.getAttribute('data-stroke')) || num(row.getAttribute('data-stroke'));
      if (!st && spanOf() / stepOf() > WH_ENDLESS) return stepOf() / WH_STEP_PX;
      return spanOf() / (st > 0 ? st : WH_STROKE);
    }
    function arc() {
      var p = pos === null ? value() : pos;
      if (ref === null) ref = p === null ? 0 : p;
      return ((p === null ? ref : p) - ref) / gain();
    }
    function turn() {
      if (!WL) return;
      var s = arc(), k = s.toFixed(4) + look.hover + look.off;
      if (k === key) return;
      key = k;
      whPaint(WL, img, s, look);
      ctx.putImageData(img, 0, 0);
    }
    /* the canvas in whole device pixels: device-pixel-content-box where the browser gives it, else CSS x ratio */
    function measure(w, h, W, H) {
      if (!w || !h) return false;
      var d = window.devicePixelRatio || 1;
      /* the device box is taken when it agrees with the ratio (an emulated ratio does not move it) */
      if (Math.abs(W - w * d) > 1.5 || Math.abs(H - h * d) > 1.5) W = H = 0;
      W = W || Math.round(w * d);
      H = H || Math.round(h * d);
      if (WL && W === WL.Wp && H === WL.Hp && w === cssW && h === cssH) return true;
      cssW = w; cssH = h;
      cv.width = W; cv.height = H;
      look.c = whTokens(wheel);
      WL = whLayout(W, H, w, h);
      img = ctx.createImageData(W, H);
      key = '';
      turn();
      return true;
    }
    /* everything the row shows, from the field as it is now */
    function sync() {
      var tx = text(), u = field.getAttribute('data-unit') || '', v = value(), o = off(), n = numeric();
      var atLo = n && v !== null && v <= lo() + 1e-9, atHi = n && v !== null && v >= hi() - 1e-9;
      if (figs.nodeValue !== tx) figs.nodeValue = tx;
      if (unit.textContent !== u) {
        unit.textContent = u;
        unit.classList.toggle('is-tight', u === '°' || u === '%' || u === '');
      }
      if (row.classList.contains('is-off') !== o) row.classList.toggle('is-off', o);
      if (own && down) { down.disabled = o || atLo; up.disabled = o || atHi; }
      var label = field.getAttribute('aria-label') || '';
      if (wheel) {
        if (n) {
          wheel.setAttribute('aria-valuemin', String(lo()));
          wheel.setAttribute('aria-valuemax', String(hi()));
          if (v !== null) wheel.setAttribute('aria-valuenow', String(v));
        }
        wheel.setAttribute('aria-valuetext', tx + (u ? ' ' + u : ''));
        if (label) wheel.setAttribute('aria-label', label);
        if (o) wheel.setAttribute('aria-disabled', 'true'); else wheel.removeAttribute('aria-disabled');
        /* the surface stands where the value is (regolatori 5: the value is the hand's own, continuous; a page that
           writes the field, a reset, a stop or a glide, puts it there too, at every change and not by half steps) */
        if (v !== null) pos = v;
        look.off = o;
        turn();
      } else if (label) {
        out.setAttribute('aria-label', label + ': ' + tx + (u ? ' ' + u : ''));
      }
      var sMin = field.getAttribute('data-stop-min'), sMax = field.getAttribute('data-stop-max');
      if (sMin !== null || sMax !== null || note !== null) {
        var s = atLo && sMin ? sMin : atHi && sMax ? sMax : '';
        if (s !== note) { note = s; stops(row, s); }
      }
      moved(tryOf(row));
    }
    /* a new value: the field, the row, then the page, all in this call */
    function put(v) {
      if (off() || !numeric()) return false;
      v = clamp(v);
      var v0 = value();
      if (v0 !== null && Math.abs(v - v0) < 1e-9) return false;
      setRaw(String(+v.toFixed(6)));
      sync();
      field.dispatchEvent(new Event('input', { bubbles: true }));
      field.dispatchEvent(new Event('change', { bubbles: true }));
      return true;
    }
    /* regolatori 5: a step (a key, a notch, a press of − or +) is reached in a glide, counted from where the value is
       going; the hand stops the glide and takes the value where it is */
    var glide = window.Regs && window.Regs.glider ? window.Regs.glider(function (v) { put(v); turn(); }, value) : null;
    function goTo(v) { if (off() || !numeric()) return; v = clamp(v); if (glide) glide.go(v); else put(v); }
    function stepBy(n, fine) {
      if (off() || !numeric()) return;
      var v0 = glide ? glide.goal() : value();
      if (v0 === null) v0 = clamp(0);
      goTo(snap(v0 + n * (fine ? fineOf() : stepOf()), fineOf()));
    }
    /* the wheel: a fine step a notch or an arrow, ten with Shift */
    function fineBy(n, ten) { stepBy(n * (ten ? 10 : 1), true); }

    /* the page writes the field when it likes (a clamp, a reset): the row follows in that call */
    if (VAL && VAL.get && VAL.set) {
      try {
        Object.defineProperty(field, 'value', {
          configurable: true,
          get: function () { return VAL.get.call(field); },
          set: function (x) {
            var was = value(); VAL.set.call(field, x);
            if (glide && glide.busy() && was !== null && Math.abs((num(x) || 0) - was) > 1e-6) glide.stop();
            sync();
          }
        });
      } catch (e) { /* the row then follows at its next change */ }
    }
    if (window.MutationObserver) {
      new MutationObserver(sync).observe(field, { attributes: true, attributeFilter: WATCH });
    }

    /* a button held repeats its own click; the click the release sends was done at the press */
    function hold(b) {
      var t1 = 0, t2 = 0, swallow = false;
      function fire() { if (b.disabled) stop(); else b.click(); }
      function stop() {
        window.clearTimeout(t1);
        window.clearInterval(t2);
        t1 = t2 = 0;
        window.removeEventListener('pointerup', release, true);
        window.removeEventListener('pointercancel', release, true);
      }
      function release() { stop(); window.setTimeout(function () { swallow = false; }, 0); }
      b.addEventListener('pointerdown', function (ev) {
        if (ev.button !== 0 || b.disabled || t1 || t2) return;
        var touch = ev.pointerType === 'touch';       /* a finger may be scrolling: its first step waits for the click */
        if (!touch) { swallow = true; fire(); }
        t1 = window.setTimeout(function () {
          t1 = 0;
          swallow = true;
          if (touch) fire();
          t2 = window.setInterval(fire, REPEAT_MS);
        }, HOLD_MS);
        window.addEventListener('pointerup', release, true);
        window.addEventListener('pointercancel', release, true);
      });
      row.addEventListener('click', function (ev) {
        if (swallow && ev.isTrusted && (ev.target === b || b.contains(ev.target))) { ev.stopPropagation(); ev.preventDefault(); }
      }, true);
    }
    function button(sign) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'try-step';
      b.textContent = sign < 0 ? '−' : '+';
      b.addEventListener('click', function (ev) { stepBy(sign, ev.shiftKey); });
      return b;
    }

    row.classList.add('is-ctl');
    if (isWheel) {
      wheel = document.createElement('div');
      wheel.className = 'try-wheel';
      cv = document.createElement('canvas');
      cv.className = 'try-wheel-c';
      cv.setAttribute('aria-hidden', 'true');
      wheel.appendChild(cv);
      ctx = cv.getContext('2d');
      look = { hover: false, off: false, c: null };
      wheel.tabIndex = 0;
      wheel.setAttribute('role', 'slider');
      wheel.setAttribute('aria-orientation', 'horizontal');
      out.setAttribute('aria-hidden', 'true');
      if (down) down.hidden = up.hidden = true;
      row.classList.add('is-wheel');
      row.insertBefore(wheel, row.firstChild);
      row.insertBefore(out, wheel.nextSibling);
    } else {
      if (own) {
        down = button(-1);
        up = button(1);
        row.insertBefore(down, row.firstChild);
        row.appendChild(up);
      }
      row.insertBefore(out, down.nextSibling);
      down.classList.add('is-minus');
      up.classList.add('is-plus');
      hold(down);
      hold(up);
      var signs = function () { sign(down); sign(up); };
      signs();
      if (window.ResizeObserver) new ResizeObserver(signs).observe(up);
      drawn.push({ el: up, fn: signs });
    }
    var first = value(), rest = first === null ? null : first;
    row.__away = function () { var v = value(); return rest !== null && v !== null && Math.abs(v - rest) > 1e-9; };
    function home() {
      var h = num(field.getAttribute('data-home'));
      return h !== null ? h : rest;
    }
    function label() {
      /* the buttons made here are named after the field */
      var name = field.getAttribute('aria-label') || '';
      if (own && down && name) { down.setAttribute('aria-label', name + ', down'); up.setAttribute('aria-label', name + ', up'); }
    }
    label();

    if (wheel) {
      /* a drag along the wheel: captured, so it counts anywhere, past the drum and out of the window; linear; the
         press focuses the wheel as any press does (no ring from the mouse, the keys work after it) */
      wheel.addEventListener('pointerdown', function (ev) {
        if (ev.button !== 0 || off() || !numeric()) return;
        if (glide) glide.stop();
        var v = value();
        pos = v === null ? clamp(0) : v;
        drag = { id: ev.pointerId, x: ev.clientX, moved: false };
        try { wheel.setPointerCapture(ev.pointerId); } catch (e) { /* an old browser */ }
        look.hover = true;
        turn();
      });
      wheel.addEventListener('pointermove', function (ev) {
        if (!drag || ev.pointerId !== drag.id) return;
        var dx = ev.clientX - drag.x;
        if (!dx) return;
        drag.x = ev.clientX;
        if (!drag.moved) { drag.moved = true; row.classList.add('is-turning'); }
        /* the surface rolls as far as the hand (a quarter with Shift); at a stop the value and the surface stop.
           regolatori 5: the value is where the hand is, continuous, never rounded to a step (only its figure is) */
        pos = clamp(pos + dx * gain() * (ev.shiftKey ? WH_SHIFT : 1));
        var v = pos;
        if (put(v)) {
          /* the page may have held it (a stop that moved): the hand holds what the field holds */
          var got = value();
          if (got !== null && Math.abs(got - v) > 1e-9) pos = got;
        }
        turn();
      });
      var end = function (ev) {
        if (!drag || (ev && ev.pointerId !== drag.id)) return;
        var id = drag.id;
        drag = null;
        row.classList.remove('is-turning');
        look.hover = wheel.matches(':hover') && !!window.matchMedia && matchMedia('(hover:hover)').matches;
        try { wheel.releasePointerCapture(id); } catch (e) { /* already */ }
        turn();
      };
      wheel.addEventListener('pointerup', end);
      wheel.addEventListener('pointercancel', end);
      wheel.addEventListener('lostpointercapture', end);
      wheel.addEventListener('dblclick', function () {
        var h = home();
        if (h !== null && !off() && numeric()) goTo(h);
      });
      /* the mouse wheel and the trackpad: a notch, a fine change (ten with Shift) */
      var inAt = 0, roll = 0;
      wheel.addEventListener('pointerenter', function (ev) {
        inAt = performance.now();
        roll = 0;
        if (ev.pointerType === 'mouse' && !off()) { look.hover = true; turn(); }
      });
      wheel.addEventListener('pointerleave', function () { if (!drag && look.hover) { look.hover = false; turn(); } });
      wheel.addEventListener('wheel', function (ev) {
        var now = performance.now();
        if (off() || !numeric() || (document.activeElement !== wheel && (now - inAt < HOVER_MS || now - lastScroll < SCROLL_MS))) return;
        ev.preventDefault();
        var k = ev.deltaMode === 1 ? NOTCH / 3 : ev.deltaMode === 2 ? NOTCH : 1;
        var side = Math.abs(ev.deltaX) > Math.abs(ev.deltaY);
        roll += (side ? (ev.shiftKey ? -ev.deltaX : ev.deltaX) : -ev.deltaY) * k;
        var n = roll < 0 ? Math.ceil(roll / NOTCH) : Math.floor(roll / NOTCH);
        if (n) { roll -= n * NOTCH; fineBy(n, ev.shiftKey); }
      }, { passive: false });
      wheel.addEventListener('keydown', function (ev) {
        var n = 0;
        if (ev.key === 'ArrowRight' || ev.key === 'ArrowUp') n = 1;
        else if (ev.key === 'ArrowLeft' || ev.key === 'ArrowDown') n = -1;
        else if (ev.key === 'PageUp') n = 10;
        else if (ev.key === 'PageDown') n = -10;
        else if (ev.key === 'Home' || ev.key === 'End') {
          ev.preventDefault();
          if (!off() && numeric()) goTo(ev.key === 'Home' ? lo() : hi());
          return;
        }
        if (!n) return;
        ev.preventDefault();
        if (Math.abs(n) === 1) fineBy(n, ev.shiftKey); else stepBy(n / 10, false);
      });
      row.__arc = arc;
      var again = function () { var r = cv.getBoundingClientRect(); measure(r.width, r.height); };
      if (window.ResizeObserver) {
        var ro = new ResizeObserver(function (en) {
          var e = en[0], r = e.contentRect, d = e.devicePixelContentBoxSize && e.devicePixelContentBoxSize[0];
          measure(r.width, r.height, d ? d.inlineSize : 0, d ? d.blockSize : 0);
        });
        try { ro.observe(cv, { box: 'device-pixel-content-box' }); } catch (e) { ro.observe(cv); }
      } else {
        drawn.push({ el: wheel, fn: again });
        again();
      }
    }
    sync();
  }

  /* THE STICK (2026-12-15, Federico: «un analogico come quello del joystick della PlayStation o dell'Xbox»): the
     fourth control, only for a continuous setting on two axes. The page writes
         <div class="try-stick" aria-label="Marker tilt"></div>
     (optional: data-dead, a dead zone as a share of the travel, default 0; data-curve, the power of the curve,
     default 1; class is-off or aria-disabled="true" to switch it off) and listens to its event "stick",
     detail = { x, y, rx, ry, held, end }:
       x, y   WHERE THE KNOB IS, each in [-1, 1] inside the unit disc, x to the right, y up (past the dead zone,
              raised to the curve: with the defaults x = rx, y = ry);
       rx, ry the raw deflection (where the knob is drawn), held true while a hand or a key holds it, end true on
              the last event of a return (x = y = 0).
     COMMAND OF POSITION (2026-12-15 evening, Federico: «deve essere molto più reattivo col movimento e univoco,
     deterministico [...] se l'analogico tende a tornare al centro, al centro quindi la faccia deve essere nella
     posizione corretta»): the page makes its pose a function of x, y only, no speed, no integration, no state. The
     event leaves in the same call as the pointer move that moved the knob, so the page can set its nodes before the
     next frame; a knob held still sends nothing and nothing moves. Let go, the knob goes back to the middle by
     itself in STICK_BACK ms on a smooth curve (an event every frame, the last with end = true at exactly 0), as a
     real stick does. The knob is grabbed where it is pressed (anywhere in the well, also halfway back) and follows
     the hand as far as the rim; the mouse, a finger (touch-action none, pointer captured) and the arrow keys (a held
     arrow pushes the knob toward the rim at a constant speed, the whole travel in STICK_KEY s, Shift four times
     slower, two arrows together go diagonally; let go, the knob goes back). el.stick is { x, y, rx, ry, held }. */
  /* the drawing and the hand of the stick are Regs.stick (board 3, form A, approved 2026-12-16): a round well and a
     lit dome as knob, the rim the stop in that direction, data-g px of hand a degree (2) up to data-max degrees (55.5),
     data-lim the 36 real stops every 10 degrees (from the direction to the right, counterclockwise) when they differ
     with the direction; arrows put the knob on the rim on that side (Shift a quarter), let go it comes back to the
     middle in 130 ms, the one animation. */
  function stickUp(el) {
    if (el.__stick) return;
    var R = window.Regs;
    if (!R || !R.stick) return;
    el.__stick = true;
    var old = el.querySelector('.try-stick-knob');
    if (old) old.parentNode.removeChild(old);
    el.removeAttribute('tabindex');
    /* data-lim is read again whenever it changes (regolatori 4): the page writes it once the model and the camera
       are known, since the joint's stop in a direction of the knob depends on how the window sees the marker */
    var limS = null, L36 = [];
    function lim(th) {
      var t = el.getAttribute('data-lim') || '';
      if (t !== limS) { limS = t; L36 = t.split(',').map(Number).filter(function (x) { return isFinite(x) && x > 0; }); }
      if (L36.length !== 36) return num(el.getAttribute('data-max')) || 55.5;
      var x = ((th % 360) + 360) % 360 / 10, i = Math.floor(x) % 36, j = (i + 1) % 36, s = x - Math.floor(x);
      return L36[i] * (1 - s) + L36[j] * s;
    }
    var keyHeld = false, wasHeld = false;
    el.stick = { x: 0, y: 0, rx: 0, ry: 0, held: false };
    function isOff() { return el.classList.contains('is-off') || el.getAttribute('aria-disabled') === 'true'; }
    var api = R.stick(el, { G: num(el.getAttribute('data-g')) || 2, max: num(el.getAttribute('data-max')) || 55.5, lim: lim,
      label: el.getAttribute('aria-label') || 'Stick',
      text: function (S) { var d = Math.min(1, Math.sqrt(S.x * S.x + S.y * S.y)); return d ? Math.round(d * 100) + ' percent of the stop, toward ' + Math.round((Math.atan2(S.y, S.x) * 180 / Math.PI + 360) % 360) + ' degrees' : 'Centre'; } });
    api.el.setAttribute('aria-roledescription', 'joystick');
    function send(S) {
      var held = api.look.press || keyHeld;
      el.stick.x = el.stick.rx = S.x; el.stick.y = el.stick.ry = S.y; el.stick.held = held;
      el.classList.toggle('is-held', held);
      var end = !held && !S.x && !S.y;
      if (end && !wasHeld && !el.__moved) return;
      wasHeld = held; el.__moved = !end;
      el.dispatchEvent(new CustomEvent('stick', { bubbles: true, detail: { x: S.x, y: S.y, rx: S.x, ry: S.y, held: held, end: end } }));
    }
    api.on(send);
    api.el.addEventListener('keydown', function (ev) { if (/^Arrow/.test(ev.key) && !isOff()) keyHeld = true; }, true);
    api.el.addEventListener('keyup', function (ev) { if (/^Arrow/.test(ev.key)) keyHeld = false; }, true);
    function offNow() {
      var o = isOff();
      if (o === api.look.off) return;
      api.look.off = o;
      if (o) { keyHeld = false; api.set({ x: 0, y: 0 }); } else api.paint();
    }
    if (window.MutationObserver) new MutationObserver(function () { el.classList.toggle('is-off', el.getAttribute('aria-disabled') === 'true'); offNow(); })
      .observe(el, { attributes: true, attributeFilter: ['aria-disabled'] });
    offNow();
  }

  function scan(root) {
    if (!root || root.nodeType !== 1 && root.nodeType !== 9) return;
    if (root.classList && root.classList.contains('try-stick')) stickUp(root);
    var sticks = root.querySelectorAll ? root.querySelectorAll('.try-stick') : [];
    for (var si = 0; si < sticks.length; si++) stickUp(sticks[si]);
    if (root.classList && root.classList.contains('try-row')) upgrade(root);
    else if (root.closest) { var up = root.closest('.try-row'); if (up) upgrade(up); }
    var rows = root.querySelectorAll ? root.querySelectorAll('.try-row') : [];
    for (var i = 0; i < rows.length; i++) upgrade(rows[i]);
    readouts(root.nodeType === 9 ? root : (tryOf(root) || root));
    var boxes = root.querySelectorAll ? root.querySelectorAll('.try') : [];
    for (i = 0; i < boxes.length; i++) moved(boxes[i]);
    moved(tryOf(root));
  }
  window.tryControls = { scan: scan };
  function start() {
    scan(document);
    if (!window.MutationObserver) return;
    /* the rows go in the chip column of a window, when its model has loaded: only those are watched */
    var mo = new MutationObserver(function (list) {
      for (var i = 0; i < list.length; i++) {
        var a = list[i].addedNodes;
        for (var j = 0; j < a.length; j++) if (a[j].nodeType === 1) scan(a[j]);
      }
    });
    Array.prototype.forEach.call(document.querySelectorAll('.mv-parts, [data-try-root]'), function (c) {
      mo.observe(c, { childList: true, subtree: true });
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();

/* ---- 14. FIG-PLAY (REVIEW_5 M, 2026-12-12, Federico: «l'animazione deve essere direttamente nello schemino, non
   nella finestra principale col 3D»). A figure with data-play="seconds" (2 to 6) and a button.fig-play in its title
   row moves its own drawing: elements or groups of its svg.fg carry data-a = rot | mov | draw | fade and data-k =
   keys "t values; t values" in seconds, linear between two keys (a law that is not linear comes as dense keys):
     rot  degrees about data-o="cx cy" (units of the viewBox)      mov  dx dy in units of the viewBox
     draw the drawn fraction 0-1 of the stroke                       fade opacity 0-1
   Two channels on one piece are two nested groups. The cycle is closed: at the end every channel is back to its value
   at 0, and when the run ends or is stopped the drawing is put back exactly as it was written (the drawing at rest,
   the one its labels and leaders are right for). One drawing at a time; requestAnimationFrame, stopped at the end;
   per frame only transform, opacity and stroke-dashoffset. Not shown with prefers-reduced-motion. Never the scene,
   never a scroll, never another picture. */
(function () {
  'use strict';
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var current = null;
  function keys(el) {
    return (el.getAttribute('data-k') || '').split(';').map(function (row) {
      return row.trim().split(/[\s,]+/).filter(Boolean).map(Number);
    }).filter(function (row) { return row.length >= 2 && row.every(isFinite); });
  }
  function at(k, t) {
    if (t <= k[0][0]) return k[0].slice(1);
    for (var i = 1; i < k.length; i++) {
      if (t <= k[i][0]) {
        var a = k[i - 1], b = k[i], u = b[0] > a[0] ? (t - a[0]) / (b[0] - a[0]) : 1;
        return a.slice(1).map(function (v, j) { return v + (b[j + 1] - v) * u; });
      }
    }
    return k[k.length - 1].slice(1);
  }
  function setup(fig) {
    var btn = fig.querySelector('.fig-play'), svg = fig.querySelector('svg.fg') || fig.querySelector('.eqs');   /* a block of equations too (2026-12-15) */
    var dur = parseFloat(fig.getAttribute('data-play'));
    if (!btn || !svg || !(dur > 0)) return;
    if (reduce) { btn.hidden = true; return; }
    var parts = Array.prototype.map.call(svg.querySelectorAll('[data-a]'), function (el) {
      var o = (el.getAttribute('data-o') || '0 0').split(/[\s,]+/).map(Number);
      var p = { el: el, a: el.getAttribute('data-a'), k: keys(el), o: o, t0: el.getAttribute('transform') || '',
                op: el.style.opacity, strokes: [] };
      /* draw: the element itself when it is a stroke, else every stroke inside the group (fig_sch.ANIM writes a <g>) */
      if (p.a === 'draw') {
        var list = el.getTotalLength && el.tagName.toLowerCase() !== 'g' ? [el] : Array.prototype.slice.call(el.querySelectorAll('path, line, polyline, polygon, circle, ellipse, rect'));
        list.forEach(function (x) { var L = 0; try { L = x.getTotalLength(); } catch (e) { L = 0; } if (L > 0) p.strokes.push([x, L]); });
      }
      return p;
    }).filter(function (p) { return p.k.length; });
    if (!parts.length) { btn.hidden = true; return; }
    /* board 3 (2026-12-16): the triangle and the square drawn in device pixels (Regs.figTri): the flat side on a whole
       device px, the centre of area within half a device px of the centre of the disc at every ratio */
    if (window.Regs && window.Regs.Surface && !btn.__drawn) {
      var RG = window.Regs;
      btn.__drawn = true;
      btn.classList.add('is-drawn');
      var surf = RG.Surface(btn, function () { var h = RG.px('--chip-h'); return [h, h]; },
        function (ctx, k, S, w, h) { RG.figTri(ctx, k, w, h, S.on, RG.col('--accent')); }, 1);
      var redraw = function () { surf.draw({ on: btn.getAttribute('aria-pressed') === 'true' }); };
      redraw();
      if (window.MutationObserver) new MutationObserver(redraw).observe(btn, { attributes: true, attributeFilter: ['aria-pressed'] });
    }
    var raf = 0, start = 0;
    function put(t) {
      parts.forEach(function (p) {
        var v = at(p.k, t);
        if (p.a === 'rot') p.el.setAttribute('transform', (p.t0 ? p.t0 + ' ' : '') + 'rotate(' + v[0].toFixed(3) + ' ' + p.o[0] + ' ' + p.o[1] + ')');
        else if (p.a === 'mov') p.el.setAttribute('transform', (p.t0 ? p.t0 + ' ' : '') + 'translate(' + v[0].toFixed(3) + ' ' + (v[1] || 0).toFixed(3) + ')');
        else if (p.a === 'fade') p.el.style.opacity = Math.max(0, Math.min(1, v[0])).toFixed(3);
        else if (p.a === 'draw') {
          var f = 1 - Math.max(0, Math.min(1, v[0]));
          p.strokes.forEach(function (x) {
            x[0].style.strokeDasharray = x[1].toFixed(2) + ' ' + x[1].toFixed(2);
            x[0].style.strokeDashoffset = (x[1] * f).toFixed(2);
          });
        }
      });
    }
    function rest() {
      parts.forEach(function (p) {
        if (p.t0) p.el.setAttribute('transform', p.t0); else p.el.removeAttribute('transform');
        p.el.style.opacity = p.op || '';
        p.strokes.forEach(function (x) { x[0].style.strokeDasharray = ''; x[0].style.strokeDashoffset = ''; });
      });
    }
    function stop() {
      if (raf) window.cancelAnimationFrame(raf);
      raf = 0;
      rest();
      btn.setAttribute('aria-pressed', 'false');
      btn.setAttribute('aria-label', 'Play the drawing');
      if (current === ctl) current = null;
    }
    function tick(now) {
      var t = (now - start) / 1000;
      if (t >= dur) { stop(); return; }
      put(t);
      raf = window.requestAnimationFrame(tick);
    }
    function play() {
      if (current && current !== ctl) current.stop();
      current = ctl;
      btn.setAttribute('aria-pressed', 'true');
      btn.setAttribute('aria-label', 'Stop the drawing');
      put(0);
      start = window.performance.now();
      raf = window.requestAnimationFrame(tick);
    }
    var ctl = { stop: stop, fig: fig };
    btn.setAttribute('aria-pressed', 'false');
    if (!btn.getAttribute('aria-label')) btn.setAttribute('aria-label', 'Play the drawing');
    btn.addEventListener('click', function () { if (raf) stop(); else play(); });
    fig.__figPlay = { play: play, stop: stop, put: put, dur: dur };
  }
  function scan() { Array.prototype.forEach.call(document.querySelectorAll('figure[data-play]'), setup); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', scan);
  else scan();
})();

/* ---- 15. SOFT BEAMS (2026-12-14, Federico: «tutti i fasci ora sono discretizzati ... Vietatissimo: continuo e
   fluido»). A beam of a scene (what a visor or a camera looks at, the field of a tracker, a light) is exported as N
   shells one inside the other, open cones or pyramids from one apex, each with the same faint alpha: a ray through
   the beam crosses twice every shell whose scale s is above the smallest scale sigma it passes at, so the light
   steps up by two layers at every silhouette and the steps show as rings. Here the shells are read once per model
   and only the outer one is drawn: its fragment computes, in the shader, the smallest sigma along its own view ray
   (golden section on a convex function: the gauge of the cross-section, divided by the depth) and takes the count of
   shells it would have crossed as a smooth function of it, N smoothstep((1 - sigma) / (1 - inner)), whose mean is
   the mean of the staircase; the alpha is 1 - (1 - a)^count, a the alpha of the material and of the vertex as
   before, plus a dither of half a level against the banding of 8 bits. Colour, light, form and rules are the
   file's. A mesh is a beam when its material blends at an alpha of at most 0.25 and its geometry is at least three
   nested shells about one apex: the apex is the point shared by every triangle, or the least-squares point of the
   planes of the faces (a frustum); the cross-section, at unit depth along the axis, is fitted as a parallelogram
   (four corners) or a rounded rectangle (a circle and a square are both). Several beams in one mesh (the scan
   lights of the platform) each keep their own frame. A beam whose shells move by morph targets (the foot on a
   marker) has its frame fitted again, by least squares on the outer shell, before each render in which the targets
   changed. Everything per beam travels in vertex attributes, so meshes may share a material. Nothing changes when
   the geometry is not read as shells. ?beams=raw in the address keeps the file as it is (before and after). */
(function () {
  'use strict';
  if (/[?&]beams=raw\b/.test(window.location.search)) return;
  if (typeof WeakMap !== 'function') return;
  var MAX_ALPHA = 0.25;
  var BEAM_NAME = /(beam|light|cone)\b/i;   /* the materials of the beams: «... beam», «... light», «magnifier cone» */
  var SWITCH = 0.15;   /* s: the light of a beam comes up after its switch on and goes down before its switch off */
  var STATE = new WeakMap();   /* geometry -> its beams, or false when it is not read as beams */

  function sceneOf(viewer) {
    var s = Object.getOwnPropertySymbols(viewer);
    for (var i = 0; i < s.length; i++) if (s[i].description === 'scene') return viewer[s[i]];
    return null;
  }
  function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
  function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function norm(a) { var l = Math.sqrt(dot(a, a)) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
  /* 3 x 3, row major */
  function inv3(m) {
    var a = m[0], b = m[1], c = m[2], d = m[3], e = m[4], f = m[5], g = m[6], h = m[7], i = m[8];
    var A = e * i - f * h, B = f * g - d * i, C = d * h - e * g, det = a * A + b * B + c * C;
    if (!isFinite(det) || Math.abs(det) < 1e-30) return null;
    var k = 1 / det;
    return [A * k, (c * h - b * i) * k, (b * f - c * e) * k, B * k, (a * i - c * g) * k, (c * d - a * f) * k,
      C * k, (b * g - a * h) * k, (a * e - b * d) * k];
  }
  function mv3(m, v) { return [m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[3] * v[0] + m[4] * v[1] + m[5] * v[2], m[6] * v[0] + m[7] * v[1] + m[8] * v[2]]; }

  /* the point nearest, in least squares weighted by area, to the planes of the given triangles */
  function planesPoint(P, tris) {
    var S = [0, 0, 0, 0, 0, 0, 0, 0, 0], r = [0, 0, 0], ws = 0, rows = [];
    for (var t = 0; t < tris.length; t += 3) {
      var a = P[tris[t]], n = cross(sub(P[tris[t + 1]], a), sub(P[tris[t + 2]], a)), w = Math.sqrt(dot(n, n));
      if (!(w > 0)) continue;
      var u = [n[0] / w, n[1] / w, n[2] / w], d = dot(u, a);
      for (var i = 0; i < 3; i++) { for (var j = 0; j < 3; j++) S[i * 3 + j] += w * u[i] * u[j]; r[i] += w * u[i] * d; }
      ws += w; rows.push(u, d, w);
    }
    if (!ws) return null;
    var Si = inv3(S);
    if (!Si) return null;
    var A = mv3(Si, r), e2 = 0;
    for (var k = 0; k < rows.length; k += 3) { var q = dot(rows[k], A) - rows[k + 1]; e2 += rows[k + 2] * q * q; }
    return { A: A, rms: Math.sqrt(e2 / ws) };
  }

  /* the gauge of the rounded rectangle (hx, hy, corner r) at (x, y): the scale at which its outline passes there */
  function gauge(x, y, hx, hy, r) {
    x = Math.abs(x); y = Math.abs(y);
    var s0 = Math.max(x / hx, y / hy);
    if (r <= 0) return s0;
    var a = hx - r, b = hy - r;
    if (x > s0 * a && y > s0 * b) {
      var A = a * a + b * b - r * r, B = x * a + y * b, C = x * x + y * y;
      return C / (B + Math.sqrt(Math.max(B * B - A * C, 0)));
    }
    return s0;
  }

  /* 2D convex hull (monotone chain) of [x, y] points; counter-clockwise */
  function hull(pts) {
    var p = pts.slice().sort(function (u, v) { return u[0] - v[0] || u[1] - v[1]; });
    if (p.length < 3) return p;
    function cr(o, a, b) { return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]); }
    var lo = [], up = [], i;
    for (i = 0; i < p.length; i++) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], p[i]) <= 0) lo.pop(); lo.push(p[i]); }
    for (i = p.length - 1; i >= 0; i--) { while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], p[i]) <= 0) up.pop(); up.push(p[i]); }
    lo.pop(); up.pop();
    return lo.concat(up);
  }

  /* the cross-section of a beam, from the vectors d from the apex to the vertices of its outer shell. A section is
     a plane {d . n = 1} and an outline in it; P - A = x E1 + y E2 + b C, with b = 1 on that plane, C on it at the
     centre of the outline, and the outline the rounded rectangle (hx, hy, r) in (x, y). Four corners: the
     parallelogram of the four far vertices, in their own plane (a foot laid on a tilted marker: hx = hy = 1, r = 0).
     Else the rounded rectangle of least area, in the plane across the axis or, when it fits badly there (a frame
     seen at a slant), in the plane, tilted up to 50 degrees, where it fits best. */
  function section(dirs, axis) {
    function basis(n) {
      var t0 = Math.abs(n[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0];
      var u = norm(cross(n, t0));
      return [u, cross(n, u)];
    }
    function project(n, e) {
      return dirs.map(function (d) { var k = 1 / dot(d, n); return [dot(d, e[0]) * k, dot(d, e[1]) * k]; });
    }
    /* corners are looked for on the far end (a frustum: the rings near the apex are not copies of it) */
    var far2 = 0;
    dirs.forEach(function (d) { far2 = Math.max(far2, dot(d, d)); });
    var all = dirs;
    dirs = dirs.filter(function (d) { return dot(d, d) >= 0.64 * far2; });
    var E0 = basis(axis), pts0 = project(axis, E0), span = 0;
    pts0.forEach(function (p) { span = Math.max(span, Math.abs(p[0]), Math.abs(p[1])); });
    var h = hull(pts0), tol = span * 1e-3, corners = [];
    /* corners of the hull: drop the points that lie on a straight run */
    for (var i = 0; i < h.length; i++) {
      var a = h[(i + h.length - 1) % h.length], b = h[i], c = h[(i + 1) % h.length];
      var ab = [b[0] - a[0], b[1] - a[1]], bc = [c[0] - b[0], c[1] - b[1]];
      var l1 = Math.hypot(ab[0], ab[1]), l2 = Math.hypot(bc[0], bc[1]);
      if (l1 < tol || l2 < tol) continue;
      if (Math.abs(ab[0] * bc[1] - ab[1] * bc[0]) / (l1 * l2) > 0.02) corners.push(b);
    }
    if (corners.length === 4) {
      /* the far vertex at each corner (a frustum has a ring at every depth) */
      var H = corners.map(function (q) {
        var best = null, bl = -1;
        for (var k = 0; k < dirs.length; k++) {
          if (Math.hypot(pts0[k][0] - q[0], pts0[k][1] - q[1]) > span * 0.02) continue;
          var l = dot(dirs[k], dirs[k]);
          if (l > bl) { bl = l; best = dirs[k]; }
        }
        return best;
      });
      var Cq = [0, 1, 2].map(function (j) { return (H[0][j] + H[1][j] + H[2][j] + H[3][j]) / 4; });
      var E1q = [0, 1, 2].map(function (j) { return (H[0][j] - H[1][j] + H[3][j] - H[2][j]) / 4; });
      var E2q = [0, 1, 2].map(function (j) { return (H[0][j] - H[3][j] + H[1][j] - H[2][j]) / 4; });
      return { C: Cq, E1: E1q, E2: E2q, hx: 1, hy: 1, r: 0, fit: 0, kind: 'quad' };
    }
    dirs = all;
    /* the rounded rectangle in the plane across n: least area box (turn by `step` degrees, then a twentieth of a
       degree about the best), corner radius from the reach along the diagonal; fit = the worst |gauge - 1| */
    function rounded(n, step, refine) {
      for (var q = 0; q < dirs.length; q++) if (!(dot(dirs[q], n) > 0)) return { fit: Infinity };
      var e = basis(n), pts = project(n, e);
      function box(th) {
        var c = Math.cos(th), s = Math.sin(th), x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
        for (var k = 0; k < pts.length; k++) {
          var x = pts[k][0] * c + pts[k][1] * s, y = -pts[k][0] * s + pts[k][1] * c;
          if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
        }
        return { th: th, area: (x1 - x0) * (y1 - y0), cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, hx: (x1 - x0) / 2, hy: (y1 - y0) / 2 };
      }
      var best = box(0), d, bx;
      for (d = step; d < 90; d += step) { bx = box(d * Math.PI / 180); if (bx.area < best.area * (1 - 1e-9)) best = bx; }
      var th0 = best.th, fine = step > 1 ? step : 1;
      if (refine) for (d = -20; d <= 20; d++) { bx = box(th0 + d * fine * Math.PI / 3600); if (bx.area < best.area * (1 - 1e-9)) best = bx; }
      var c = Math.cos(best.th), s = Math.sin(best.th), diag = 0;
      var loc = pts.map(function (p) {
        var x = p[0] * c + p[1] * s - best.cx, y = -p[0] * s + p[1] * c - best.cy;
        diag = Math.max(diag, Math.abs(x) + Math.abs(y));
        return [x, y];
      });
      var r = Math.max(0, Math.min(best.hx, best.hy, (best.hx + best.hy - diag) / (2 - Math.SQRT2)));
      if (r < 0.02 * Math.min(best.hx, best.hy)) r = 0;
      var fit = 0;
      loc.forEach(function (p) { fit = Math.max(fit, Math.abs(gauge(p[0], p[1], best.hx, best.hy, r) - 1)); });
      var e1 = e[0], e2 = e[1];
      var f1 = [e1[0] * c + e2[0] * s, e1[1] * c + e2[1] * s, e1[2] * c + e2[2] * s];
      var f2 = [-e1[0] * s + e2[0] * c, -e1[1] * s + e2[1] * c, -e1[2] * s + e2[2] * c];
      var C = [n[0] + f1[0] * best.cx + f2[0] * best.cy, n[1] + f1[1] * best.cx + f2[1] * best.cy, n[2] + f1[2] * best.cx + f2[2] * best.cy];
      return { C: C, E1: f1, E2: f2, hx: best.hx, hy: best.hy, r: r, fit: fit, kind: 'round' };
    }
    var out = rounded(axis, 1, true);
    if (out.fit <= 0.01) return out;
    /* a slanted plane: search its tilt, coarse then fine */
    function tilted(tx, ty) {
      var n = norm([axis[0] + E0[0][0] * tx + E0[1][0] * ty, axis[1] + E0[0][1] * tx + E0[1][1] * ty, axis[2] + E0[0][2] * tx + E0[1][2] * ty]);
      return n;
    }
    var bestT = [0, 0], bestF = out.fit, ix, iy, rr;
    for (ix = -10; ix <= 10; ix++) for (iy = -10; iy <= 10; iy++) {
      if (!ix && !iy) continue;
      rr = rounded(tilted(Math.tan(ix * 5 * Math.PI / 180), Math.tan(iy * 5 * Math.PI / 180)), 5, false);
      if (rr.fit < bestF) { bestF = rr.fit; bestT = [ix * 5, iy * 5]; }
    }
    var c0 = bestT.slice();
    for (ix = -5; ix <= 5; ix++) for (iy = -5; iy <= 5; iy++) {
      var ax = c0[0] + ix, ay = c0[1] + iy;
      rr = rounded(tilted(Math.tan(ax * Math.PI / 180), Math.tan(ay * Math.PI / 180)), 3, true);
      if (rr.fit < bestF) { bestF = rr.fit; bestT = [ax, ay]; }
    }
    rr = rounded(tilted(Math.tan(bestT[0] * Math.PI / 180), Math.tan(bestT[1] * Math.PI / 180)), 1, true);
    rr.tilt = bestT;
    return rr.fit < out.fit ? rr : out;
  }

  /* the frame of a beam: P - A = x E1 + y E2 + b C; Minv takes P - A to (x, y, b) */
  function frameOf(A, sec) {
    var M = [sec.E1[0], sec.E2[0], sec.C[0], sec.E1[1], sec.E2[1], sec.C[1], sec.E1[2], sec.E2[2], sec.C[2]];
    return inv3(M);
  }

  /* read a geometry as beams, or return null */
  /* the vertices as the morph targets put them at the influences infl (none: as in the file) */
  function posed(geo, infl) {
    var pa = geo.attributes.position, mt = geo.morphAttributes.position || [], rel = geo.morphTargetsRelative, P = new Array(pa.count);
    for (var i = 0; i < pa.count; i++) {
      var p = [pa.getX(i), pa.getY(i), pa.getZ(i)];
      if (infl) for (var k = 0; k < mt.length; k++) {
        var w = infl[k] || 0;
        if (!w) continue;
        if (rel) { p[0] += w * mt[k].getX(i); p[1] += w * mt[k].getY(i); p[2] += w * mt[k].getZ(i); }
        else { p[0] += w * (mt[k].getX(i) - pa.getX(i)); p[1] += w * (mt[k].getY(i) - pa.getY(i)); p[2] += w * (mt[k].getZ(i) - pa.getZ(i)); }
      }
      P[i] = p;
    }
    return P;
  }

  function analyse(geo, infl) {
    function no(w) { analyse.why = w; return null; }
    analyse.why = 0;
    var pa = geo.attributes.position;
    if (!pa || pa.count < 9 || pa.count > 60000) return no(1);
    var n = pa.count, P = posed(geo, infl), i, j, t;
    var idx = geo.index ? Array.prototype.slice.call(geo.index.array) : null;
    if (!idx) { idx = []; for (i = 0; i < n; i++) idx.push(i); }
    var nt = idx.length / 3;
    if (nt < 9) return no(2);
    var lo = [1e30, 1e30, 1e30], hi = [-1e30, -1e30, -1e30];
    P.forEach(function (p) { for (var k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], p[k]); hi[k] = Math.max(hi[k], p[k]); } });
    var size = Math.sqrt(dot(sub(hi, lo), sub(hi, lo)));
    if (!(size > 0)) return no(3);
    var eps = size * 1e-5;
    /* the apex: a point every triangle touches (a fan), else the point of the planes (a frustum) */
    function key(p) { return Math.round(p[0] / eps) + ',' + Math.round(p[1] / eps) + ',' + Math.round(p[2] / eps); }
    var touch = {}, bestK = null, bestN = 0;
    for (t = 0; t < nt; t++) {
      var seen = {};
      for (j = 0; j < 3; j++) {
        var kk = key(P[idx[t * 3 + j]]);
        if (seen[kk]) continue;
        seen[kk] = 1;
        touch[kk] = (touch[kk] || 0) + 1;
        if (touch[kk] > bestN) { bestN = touch[kk]; bestK = kk; }
      }
    }
    var A = null, fan = false, isApex = new Uint8Array(n);
    if (bestN >= nt * 0.98) {
      for (i = 0; i < n; i++) if (key(P[i]) === bestK) { isApex[i] = 1; if (!A) A = P[i].slice(); }
      fan = true;
    } else {
      var pp = planesPoint(P, idx);
      if (!pp || pp.rms > size * 1e-2) return no(4);
      A = pp.A;
      for (i = 0; i < n; i++) if (Math.sqrt(dot(sub(P[i], A), sub(P[i], A))) < size * 1e-4) isApex[i] = 1;
    }
    /* the shells: connected pieces once the apex is taken out */
    var par = new Int32Array(n);
    for (i = 0; i < n; i++) par[i] = i;
    function find(x) { while (par[x] !== x) { par[x] = par[par[x]]; x = par[x]; } return x; }
    function join(a, b) { if (isApex[a] || isApex[b]) return; a = find(a); b = find(b); if (a !== b) par[a] = b; }
    for (t = 0; t < nt; t++) { join(idx[t * 3], idx[t * 3 + 1]); join(idx[t * 3 + 1], idx[t * 3 + 2]); join(idx[t * 3 + 2], idx[t * 3]); }
    /* vertices split by flat normals are one point of the shell */
    var at = {};
    for (i = 0; i < n; i++) {
      if (isApex[i]) continue;
      var pk = key(P[i]);
      if (at[pk] === undefined) at[pk] = i; else join(i, at[pk]);
    }
    var comps = {}, list = [];
    for (i = 0; i < n; i++) {
      if (isApex[i]) continue;
      var root = find(i), d = sub(P[i], A), l = Math.sqrt(dot(d, d));
      if (!(l > eps)) continue;
      if (!comps[root]) { comps[root] = { verts: [], sum: [0, 0, 0] }; list.push(comps[root]); }
      comps[root].verts.push(i);
      comps[root].sum[0] += d[0] / l; comps[root].sum[1] += d[1] / l; comps[root].sum[2] += d[2] / l;
    }
    if (list.length < 3) return no(5);
    list.forEach(function (c) {
      c.axis = norm(c.sum);
      var mx = 0;
      c.verts.forEach(function (v) { mx = Math.max(mx, Math.acos(Math.min(1, dot(norm(sub(P[v], A)), c.axis)))); });
      c.ang = mx;
    });
    /* shells about one axis are one beam */
    list.sort(function (a, b) { return b.ang - a.ang; });
    var beams = [];
    list.forEach(function (c) {
      for (var k = 0; k < beams.length; k++) {
        var bm = beams[k];
        if (Math.acos(Math.min(1, dot(c.axis, bm.axis))) <= 0.3 * bm.ang + 1e-4) { bm.comps.push(c); c.beam = bm; return; }
      }
      var nb = { axis: c.axis, ang: c.ang, comps: [c] };
      c.beam = nb;
      beams.push(nb);
    });
    for (var q = 0; q < beams.length; q++) if (beams[q].comps.length < 3) return no(6);
    var out = [];
    for (q = 0; q < beams.length; q++) {
      var B = beams[q], outer = B.comps[0];
      /* the section from the far part of the outer shell: near the apex a frustum is not a cone */
      var dv = outer.verts.map(function (v) { return sub(P[v], A); }), far = 0;
      dv.forEach(function (d) { far = Math.max(far, dot(d, d)); });
      var sec = section(dv.filter(function (d) { return dot(d, d) >= 0.0225 * far; }), B.axis);
      var Mi = frameOf(A, sec);
      if (!Mi) return no(7);
      var scales = [], blo = 1e30, bhi = -1e30, spread = 0;
      B.comps.forEach(function (c) { c.verts.forEach(function (v) { var b = mv3(Mi, sub(P[v], A))[2]; blo = Math.min(blo, b); bhi = Math.max(bhi, b); }); });
      B.comps.forEach(function (c) {
        var g = [];
        c.verts.forEach(function (v) {
          var w = mv3(Mi, sub(P[v], A));
          if (w[2] >= 0.15 * bhi) g.push(gauge(w[0] / w[2], w[1] / w[2], sec.hx, sec.hy, sec.r));
        });
        if (!g.length) g.push(0);
        g.sort(function (a, b) { return a - b; });
        c.s = g[g.length >> 1];
        spread = Math.max(spread, (g[g.length - 1] - g[0]) / (c.s || 1));
        scales.push(c.s);
      });
      if (!(blo > -1e-6 * bhi) || !(bhi > 0)) return no(8);
      scales.sort(function (a, b) { return b - a; });
      var s1 = scales[0], inner = scales[scales.length - 1] / s1;
      if (!(inner < 0.95) || spread > 0.35) return no(9);
      B.comps.sort(function (a, b) { return b.s - a.s; });
      outer = B.comps[0];
      out.push({ A: A, Mi: Mi, sec: sec, hx: sec.hx * s1, hy: sec.hy * s1, r: sec.r * s1, N: scales.length, inner: inner,
        blo: fan ? 0 : Math.max(0, blo), bhi: bhi, outer: outer, comps: B.comps, spread: spread, kind: sec.kind, outline: sec.fit, tilt: sec.tilt });
    }
    return { P: P, idx: idx, A: A, fan: fan, isApex: isApex, beams: out };
  }

  /* A CONE OF REVOLUTION (2026-12-15, Federico: «il fascio ... sembra in qualche modo piatto: se ruoto la visuale è
     come se si restringesse; essendo un fascio conico deve rimanere conico»). The shells of a file are pyramids or
     flattened cones (a field of view of 43 x 29 degrees, a rounded rectangle, or a cone sheared by its morph targets
     as it follows its target): seen from the narrow side such a beam is much thinner than from the broad side. Here
     every beam is drawn as a cone of revolution about its axis (the line from the apex through the centre of its
     section) with the area of its section: the frame of the beam is made isotropic (two unit vectors across the axis,
     the centre of the section as third), the section a circle in it (hx = hy = r), and the vertex shader moves each
     vertex of the outer shell out along its own direction across the axis to the radius INF that holds the whole
     circle inside the drawn polygon (from the widest gap between its vertices), so the fragments cover the cone and
     the light inside it is computed for a circle: the same width from every side. The apex, the length, the end, the
     target, the switches and the light are the file's. A beam moved by morph targets gets the same at each refit.
     ?cone=off draws the sections of the file. */
  var CONE = !/[?&]cone=off\b/.test(window.location.search);   /* on since 2026-12-15 (approved D); ?cone=off for the shells */
  var OLD_CONE = false;   /* the first way (outer shell pushed out in the vertex shader): left a hard end and lobes */
  /* the isotropic frame of a section {C, E1, E2} with the outline (hx, hy, r) at b = 1: u along C, e1 and e2 unit
     across it; rho the radius per unit of length along the axis of the circle of the same area; Mi takes P - A to
     (x, y, b) with P - A = x e1 + y e2 + b C */
  function isoFrame(C, E1, E2, hx, hy, r) {
    var u = norm(C), h = dot(C, u);
    if (!(h > 0)) return null;
    var area = 0, prev = null;
    for (var i = 0; i <= 128; i++) {
      var ph = 2 * Math.PI * i / 128, cx = Math.cos(ph), cy = Math.sin(ph), g = gauge(cx, cy, hx, hy, r);
      var x = cx / g, y = cy / g;
      var d = [x * E1[0] + y * E2[0] + C[0], x * E1[1] + y * E2[1] + C[1], x * E1[2] + y * E2[2] + C[2]], a = dot(d, u);
      if (!(a > 0)) return null;
      var rv = [d[0] / a - u[0], d[1] / a - u[1], d[2] / a - u[2]];
      if (prev) area += 0.5 * dot(cross(prev, rv), u);
      prev = rv;
    }
    var rho = Math.sqrt(Math.abs(area) / Math.PI);
    if (!(rho > 0) || !isFinite(rho)) return null;
    var e1 = norm(cross(u, Math.abs(u[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0])), e2 = cross(u, e1);
    var Mi = inv3([e1[0], e2[0], C[0], e1[1], e2[1], C[1], e1[2], e2[2], C[2]]);
    return Mi ? { Mi: Mi, R: rho * h, u: u, h: h } : null;
  }
  /* the radius (per unit of b) the outer vertices are moved to so that their polygon holds the circle of radius R: the
     widest angular gap g between them, R / cos(g / 2), a little more; null when the gap is too wide (a flat fan) */
  function inflate(dirs2, R) {
    var an = dirs2.filter(function (q) { return q[0] * q[0] + q[1] * q[1] > 1e-18; }).map(function (q) { return Math.atan2(q[1], q[0]); }).sort(function (a, b) { return a - b; });
    if (an.length < 3) return null;
    var gap = 0;
    for (var i = 0; i < an.length; i++) gap = Math.max(gap, (i + 1 < an.length ? an[i + 1] : an[0] + 2 * Math.PI) - an[i]);
    if (gap >= 0.8 * Math.PI) return null;
    return R / Math.cos(gap / 2) * 1.01;
  }
  /* the cone of beam b from its frame in the file (b.F: C, E1, E2 of the section, outline hx, hy, r) and the vertices
     P (as the shells are now) of its outer shell and of all its shells: frame, radius, inflation, range along b */
  function coneOf(b, A, F, P) {
    var f = isoFrame(F.C, F.E1, F.E2, F.hx, F.hy, F.r);
    if (!f) return null;
    var lo = 1e30, hi = -1e30, d2 = [];
    for (var k = 0; k < b.all.length; k++) {
      var v = b.all[k], w = mv3(f.Mi, sub(P(v), A));
      if (b.isApexV && b.isApexV[v]) continue;
      lo = Math.min(lo, w[2]); hi = Math.max(hi, w[2]);
    }
    for (var q = 0; q < b.outer.verts.length; q++) {
      var w2 = mv3(f.Mi, sub(P(b.outer.verts[q]), A));
      if (w2[2] > 1e-9) d2.push([w2[0] / w2[2], w2[1] / w2[2]]);
    }
    var inf = inflate(d2, f.R);
    if (!inf || !(hi > 0)) return null;
    /* the end: the cap of the file is square to the file's axis, not always to the cone's, so its ring spans some
       depth along the cone; the light ends (its tail included) at the nearest point of that ring, where the mesh is
       still whole all round, otherwise the mesh would cut the tail with a hard edge on one side */
    var mid = 0.5 * (Math.max(0, lo) + hi), far = hi;
    for (var e = 0; e < b.outer.verts.length; e++) {
      if (b.isApexV && b.isApexV[b.outer.verts[e]]) continue;
      var z = mv3(f.Mi, sub(P(b.outer.verts[e]), A))[2];
      if (z > mid) far = Math.min(far, z);
    }
    return { Mi: f.Mi, R: f.R, inf: inf, blo: b.fan ? 0 : Math.max(0, lo), bhi: far };
  }

  /* the tail of a beam (THE END below), as GLSL literals */
  var TAIL = '0.15', TAIL_MIN = '0.030', TAIL_MAX = '0.080';
  var VERT_HEAD = 'attribute vec4 beamA;\nattribute vec3 beamR0;\nattribute vec3 beamR1;\nattribute vec3 beamR2;\n' +
    'attribute vec4 beamShape;\nattribute vec4 beamRange;\nattribute vec2 beamCone;\nvarying vec4 vBeamP;\nvarying vec4 vBeamO;\n' +
    'varying vec4 vBeamShape;\nvarying vec4 vBeamRange;\nvarying float vBeamF;\n';
  /* the cone (A CONE OF REVOLUTION): a vertex of the outer shell goes out, along its own direction across the axis, to
     the radius beamCone.x at its depth, so the polygon drawn holds the circle; the apex stays */
  var VERT_PRE = [
    '{',
    '  vec3 sbV = transformed - beamA.xyz;',
    '  float sbB = dot(beamR2, sbV);',
    '  vec2 sbXY = vec2(dot(beamR0, sbV), dot(beamR1, sbV));',
    '  float sbXL = length(sbXY);',
    '  if (beamCone.x > 0.0 && sbB > 0.0 && sbXL > 1e-12 * max(sbB, 1e-12)) {',
    '    mat3 sbF = inverse(transpose(mat3(beamR0, beamR1, beamR2)));',
    '    transformed = beamA.xyz + sbF * vec3(sbXY * (beamCone.x * sbB / sbXL), sbB);',
    '  }',
    '}'].join('\n');
  var VERT_BODY = [
    '{',
    '  vec3 sbL = transformed - beamA.xyz;',
    '  vBeamF = beamA.w;',
    '  vBeamP = vec4(dot(beamR0, sbL), dot(beamR1, sbL), dot(beamR2, sbL), 0.0);',
    '  mat4 sbI = inverse(modelViewMatrix);',
    '  if (isPerspectiveMatrix(projectionMatrix)) {',
    '    vec3 sbO = (sbI * vec4(0.0, 0.0, 0.0, 1.0)).xyz - beamA.xyz;',
    '    vBeamO = vec4(dot(beamR0, sbO), dot(beamR1, sbO), dot(beamR2, sbO), 1.0);',
    '  } else {',
    '    vec3 sbD = (sbI * vec4(0.0, 0.0, -1.0, 0.0)).xyz;',
    '    vBeamO = vec4(dot(beamR0, sbD), dot(beamR1, sbD), dot(beamR2, sbD), 0.0);',
    '  }',
    '  vBeamShape = beamShape;',
    '  vBeamRange = beamRange;',
    /* metres of the scene for one unit along the axis of the beam, in the free lane of vBeamP */
    '  vBeamP.w = length(mat3(modelMatrix) * beamR2) / max(dot(beamR2, beamR2), 1e-20);',
    '}'].join('\n');
  /* THE COUNT along one view line. The shells a line crosses are the total variation of C(sigma) along the part of
     it inside the beam, C(sigma) = N smoothstep((1 - sigma) / (1 - inner)) the shells above sigma: going in from
     sigma_in down to the least sigma_m, then out to sigma_out (1 at a wall, less at an open end or at the eye).
     Only the outer shell is drawn, so the fragment where the line meets the wall says its half, and also the other
     half when the line leaves (or comes in) through an open end, where nothing is drawn: no edge where a wall gives
     way to an open end, and none at a silhouette, where the inside of the line shrinks to nothing. A material
     that drew one side of each shell (SB_SINGLE) counted the shells only on the way in. */
  var FRAG_HEAD = 'varying vec4 vBeamP;\nvarying vec4 vBeamO;\nvarying vec4 vBeamShape;\nvarying vec4 vBeamRange;\nvarying float vBeamF;\n' + [
    'float sbGauge(vec2 q) {',
    '  q = abs(q);',
    '  vec2 h = vBeamShape.xy; float r = vBeamShape.z;',
    '  float s0 = max(q.x / h.x, q.y / h.y);',
    '  vec2 ab = h - vec2(r);',
    '  if (r > 0.0 && q.x > s0 * ab.x && q.y > s0 * ab.y) {',
    '    float A = dot(ab, ab) - r * r, B = dot(q, ab), C = dot(q, q);',
    '    return C / max(B + sqrt(max(B * B - A * C, 0.0)), 1e-20);',
    '  }',
    '  return s0;',
    '}',
    'void sbClip(float f0, float f1, inout float lo, inout float hi) {',
    '  if (abs(f1) < 1e-20) { if (f0 > 0.0) { lo = 1.0; hi = 0.0; } return; }',
    '  float r = -f0 / f1;',
    '  if (f1 > 0.0) hi = min(hi, r); else lo = max(lo, r);',
    '}',
    'vec3 sbP; vec3 sbDir;',
    'float sbSig(float t) { vec3 p = sbP + t * sbDir; return p.z > 1e-9 * vBeamRange.z ? sbGauge(p.xy / p.z) : 1e9; }',
    'float sbC(float s) { float t = clamp((1.0 - s) / max(1.0 - vBeamRange.x, 1e-3), 0.0, 1.0); return vBeamShape.w * t * t * (3.0 - 2.0 * t); }',
    /* THE END (2026-12-15): the light along the axis stays whole up to just before the end of the beam, its target
       or the end of its mesh (vBeamRange.w), then goes down to nothing exactly there, over a short tail: TAIL of the
       length, never less than TAIL_MIN nor more than TAIL_MAX metres of the scene (and never more than half the
       beam). A long beam no longer looks spent halfway, and nothing is drawn beyond the end */
    'float sbEnd() { return min(vBeamRange.z, vBeamRange.w); }',
    'float sbT0; float sbT1;',
    'void sbTail() {',
    '  float n = max(sbEnd() - vBeamRange.y, 1e-12), k = max(vBeamP.w, 1e-12);',
    '  sbT1 = sbEnd(); sbT0 = sbT1 - min(clamp(' + TAIL + ' * n, ' + TAIL_MIN + ' / k, ' + TAIL_MAX + ' / k), 0.5 * n);',
    '}',
    'float sbFade(float t) { return 1.0 - smoothstep(sbT0, sbT1, sbP.z + t * sbDir.z); }',
    'float sbFadeOn(float a, float b) { return 0.25 * (sbFade(a + 0.125 * (b - a)) + sbFade(a + 0.375 * (b - a)) + sbFade(a + 0.625 * (b - a)) + sbFade(a + 0.875 * (b - a))); }',
    /* where sigma crosses 1 between a (outside) and b (inside) */
    'float sbEdge(float a, float b) {',
    '  for (int i = 0; i < 14; i++) { float m = 0.5 * (a + b); if (sbSig(m) >= 1.0) a = m; else b = m; }',
    '  return 0.5 * (a + b);',
    '}',
    'float sbCount() {',
    '  sbP = vBeamP.xyz;',
    '  sbDir = vBeamO.w > 0.5 ? sbP - vBeamO.xyz : vBeamO.xyz;',
    '  sbTail();',
    '  vec3 P = sbP, D = sbDir;',
    '  float lo = -1e9, hi = 1e9;',
    '  if (vBeamO.w > 0.5) lo = -0.9999;',
    '  float hx = vBeamShape.x * 1.002, hy = vBeamShape.y * 1.002;',
    '  sbClip(vBeamRange.y - P.z, -D.z, lo, hi);',
    '  sbClip(P.z - sbEnd(), D.z, lo, hi);',
    '  sbClip(P.x - hx * P.z, D.x - hx * D.z, lo, hi);',
    '  sbClip(-P.x - hx * P.z, -D.x - hx * D.z, lo, hi);',
    '  sbClip(P.y - hy * P.z, D.y - hy * D.z, lo, hi);',
    '  sbClip(-P.y - hy * P.z, -D.y - hy * D.z, lo, hi);',
    '  if (!(hi > lo)) return 0.0;',
    '  float a = lo, b = hi;',
    '  float c = b - 0.6180339887 * (b - a), d = a + 0.6180339887 * (b - a);',
    '  float fc = sbSig(c), fd = sbSig(d);',
    '  for (int i = 0; i < 22; i++) {',
    '    if (fc < fd) { b = d; d = c; fd = fc; c = b - 0.6180339887 * (b - a); fc = sbSig(c); }',
    '    else { a = c; c = d; fc = fd; d = a + 0.6180339887 * (b - a); fd = sbSig(d); }',
    '  }',
    '  float tm = fc < fd ? c : d, sm = min(fc, fd);',
    '  if (sm >= 1.0) return 0.0;',
    '  float sLo = sbSig(lo), sHi = sbSig(hi);',
    '  bool capIn = sLo < 1.0, capOut = sHi < 1.0;',
    '  float tIn = capIn ? lo : sbEdge(lo, tm), tOut = capOut ? hi : sbEdge(hi, tm);',
    '  float hIn = max(sbC(sm) - sbC(capIn ? sLo : 1.0), 0.0), hOut = max(sbC(sm) - sbC(capOut ? sHi : 1.0), 0.0);',
    '  hIn *= sbFadeOn(tIn, tm); hOut *= sbFadeOn(tm, tOut);',
    '  bool entry = abs(tIn) <= abs(tOut);',
    '#ifdef SB_SINGLE',
    '  return entry ? hIn : (capIn ? hIn : 0.0);',
    '#else',
    '  return entry ? hIn + (capOut ? hOut : 0.0) : hOut + (capIn ? hIn : 0.0);',
    '#endif',
    '}'].join('\n') + '\n';
  var FRAG_BODY = [
    '{',
    '  float sbN = sbCount();',
    '  float sbA0 = clamp(diffuseColor.a, 0.0, 0.999);',
    '  float sbA = (1.0 - pow(1.0 - sbA0, sbN)) * vBeamF;',
    /* interleaved gradient noise: about half a level of the output, against the bands of 8 bits */
    '  float sbD = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5;',
    '  float sbL = max(max(gl_FragColor.r, gl_FragColor.g), max(gl_FragColor.b, 0.5));',
    '  gl_FragColor.a = sbA > 0.0 ? clamp(sbA + sbD / (255.0 * sbL), 0.0, 1.0) : 0.0;',
    '}'].join('\n');

  function compileHook(prev, single) {
    var hook = function (shader, renderer) {
      if (typeof prev === 'function') prev.call(this, shader, renderer);
      if (shader.vertexShader.indexOf('vBeamP') >= 0) return;
      shader.vertexShader = VERT_HEAD + shader.vertexShader.replace('#include <project_vertex>',
        VERT_PRE + '\n#include <project_vertex>\n' + VERT_BODY);
      shader.fragmentShader = (single ? '#define SB_SINGLE\n' : '') + FRAG_HEAD +
        shader.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>\n' + FRAG_BODY);
    };
    hook.soft = true;
    return hook;
  }
  /* both sides of the outer shell are drawn: the line may meet it only on its way out */
  function patchMaterial(m) {
    if (m.onBeforeCompile && m.onBeforeCompile.soft) return;
    var prevKey = m.customProgramCacheKey, single = m.side !== 2;
    m.onBeforeCompile = compileHook(m.onBeforeCompile, single);
    m.customProgramCacheKey = function () {
      return (typeof prevKey === 'function' ? prevKey.call(this) : '') + '|soft-beam-6' + (single ? 's' : 'd');
    };
    m.side = 2;
    m.needsUpdate = true;
  }

  /* write the frame of beam b into the attributes, for its vertices */
  function writeFrame(geo, b, A, Mi) {
    var at = geo.attributes, verts = b.all;
    for (var k = 0; k < verts.length; k++) {
      var v = verts[k];
      at.beamA.setXYZ(v, A[0], A[1], A[2]);
      at.beamR0.setXYZ(v, Mi[0], Mi[1], Mi[2]);
      at.beamR1.setXYZ(v, Mi[3], Mi[4], Mi[5]);
      at.beamR2.setXYZ(v, Mi[6], Mi[7], Mi[8]);
    }
    at.beamA.needsUpdate = at.beamR0.needsUpdate = at.beamR1.needsUpdate = at.beamR2.needsUpdate = true;
    b.cA = A; b.cMi = Mi;
  }

  /* the cone of beam b in the attributes of its vertices: frame, circle, inflation, range along the axis */
  function putCone(geo, b, A, c) {
    var sh = geo.attributes.beamShape, rg = geo.attributes.beamRange, bc = geo.attributes.beamCone;
    for (var k = 0; k < b.all.length; k++) {
      var v = b.all[k];
      sh.setXYZW(v, c.R, c.R, c.R, b.N);
      rg.setXYZW(v, b.inner, c.blo, c.bhi, c.bhi);
      bc.setXY(v, c.inf, 0);
    }
    sh.needsUpdate = rg.needsUpdate = bc.needsUpdate = true;
    writeFrame(geo, b, A, c.Mi);
    b.blo = c.blo; b.bhi = c.bhi; b.endW = undefined;   /* a target is aimed again on the new axis (THE TARGET) */
  }

  function prepare(geo, info, THREE_BA) {
    var n = geo.attributes.position.count;
    function attr(k) { return new THREE_BA(new Float32Array(n * k), k); }
    ['beamR0', 'beamR1', 'beamR2'].forEach(function (nm) { geo.setAttribute(nm, attr(3)); });
    /* beamA: the apex, and in w how much of the beam is lit (the fade of its switch, block 15 SWITCH) */
    var ba = attr(4);
    for (var w = 3; w < ba.array.length; w += 4) ba.array[w] = 1;
    geo.setAttribute('beamA', ba);
    geo.setAttribute('beamShape', attr(4));
    geo.setAttribute('beamRange', attr(4));
    geo.setAttribute('beamCone', attr(2));   /* x: the radius the outer vertices are moved to (0: as in the file) */
    var owner = new Int32Array(n).fill(-1), keep = [], idx = info.idx, P = info.P;
    info.beams.forEach(function (b, bi) {
      var inOuter = {};
      b.outer.verts.forEach(function (v) { inOuter[v] = 1; });
      b.all = [];
      b.comps.forEach(function (c) { c.verts.forEach(function (v) { owner[v] = bi; b.all.push(v); }); });
      b.tris = [];
      for (var t = 0; t < idx.length; t += 3) {
        var tri = [idx[t], idx[t + 1], idx[t + 2]], hit = false, other = false;
        for (var j = 0; j < 3; j++) {
          if (info.isApex[tri[j]]) continue;
          if (inOuter[tri[j]]) hit = true; else other = true;
        }
        if (hit && !other) { b.tris.push(tri[0], tri[1], tri[2]); keep.push(tri[0], tri[1], tri[2]); }
      }
      /* the apex vertices of this beam's outer triangles carry its frame; one apex vertex in two beams cannot */
      for (var u = 0; u < b.tris.length; u++) {
        var v = b.tris[u];
        if (!info.isApex[v]) continue;
        if (owner[v] >= 0 && owner[v] !== bi) throw new Error('apex shared by two beams');
        if (owner[v] !== bi) { owner[v] = bi; b.all.push(v); }
      }
      var sh = geo.attributes.beamShape, rg = geo.attributes.beamRange;
      b.all.forEach(function (v) {
        sh.setXYZW(v, b.hx, b.hy, b.r, b.N);
        rg.setXYZW(v, b.inner, b.blo, b.bhi, b.bhi);
      });
      writeFrame(geo, b, b.A, b.Mi);
      /* for a refit under morph targets: the outer vertices with their coordinates in the frame of the file */
      b.fit = b.outer.verts.map(function (v) { return { v: v, phi: mv3(b.Mi, sub(P[v], b.A)) }; });
      var S = [0, 0, 0, 0, 0, 0, 0, 0, 0];
      b.fit.forEach(function (f) { for (var i = 0; i < 3; i++) for (var j = 0; j < 3; j++) S[i * 3 + j] += f.phi[i] * f.phi[j]; });
      b.G = inv3(S);
      b.apexV = -1;
      for (var w = 0; w < b.tris.length; w++) if (info.isApex[b.tris[w]]) { b.apexV = b.tris[w]; break; }
      /* the cone of revolution (A CONE OF REVOLUTION above): the file's frame and outline are kept for the refits */
      b.fan = info.fan; b.isApexV = info.isApex;
      b.fileShape = [+b.hx.toPrecision(4), +b.hy.toPrecision(4), +b.r.toPrecision(4)];
      if (OLD_CONE) {
        var c = coneOf(b, b.A, { C: b.sec.C, E1: b.sec.E1, E2: b.sec.E2, hx: b.hx, hy: b.hy, r: b.r }, function (q) { return P[q]; });
        if (c) { b.cone = c; putCone(geo, b, b.A, c); }
      }
    });
    geo.setIndex(keep);
    /* the cone reaches out of the shells of the file (at most INF / R, about 1.8 for a square): culled with room */
    if (info.beams.some(function (b) { return b.cone; }) && geo.computeBoundingSphere) {
      geo.computeBoundingSphere();
      if (geo.boundingSphere) geo.boundingSphere.radius *= 2;
    }
    return keep.length / 3;
  }

  /* the frame again under the morph targets of the mesh: apex (its vertex, or the planes of the outer shell) and the
     affine map, by least squares, from the coordinates of the file to the outer vertices as they are drawn now */
  function refit(mesh) {
    var geo = mesh.geometry, st = STATE.get(geo), infl = mesh.morphTargetInfluences;
    if (!st || !infl || !st.morph) return;
    var same = st.last && st.last.length === infl.length;
    for (var i = 0; same && i < infl.length; i++) if (st.last[i] !== infl[i]) same = false;
    if (same) return;
    st.last = Array.prototype.slice.call(infl);
    var base = geo.attributes.position, mt = geo.morphAttributes.position, rel = geo.morphTargetsRelative;
    function at(v) {
      var p = [base.getX(v), base.getY(v), base.getZ(v)], s = 0;
      for (var k = 0; k < mt.length; k++) {
        var w = infl[k] || 0;
        if (!w) continue;
        if (rel) { p[0] += w * mt[k].getX(v); p[1] += w * mt[k].getY(v); p[2] += w * mt[k].getZ(v); }
        else { s += w; p[0] += w * (mt[k].getX(v) - base.getX(v)); p[1] += w * (mt[k].getY(v) - base.getY(v)); p[2] += w * (mt[k].getZ(v) - base.getZ(v)); }
      }
      return p;
    }
    st.info.beams.forEach(function (b) {
      if (!b.G) return;
      var A;
      if (b.apexV >= 0) A = at(b.apexV);
      else {
        var Pm = {}, tris = b.tris;
        for (var t = 0; t < tris.length; t++) if (!Pm[tris[t]]) Pm[tris[t]] = at(tris[t]);
        var pp = planesPoint(Pm, tris);
        if (!pp) return;
        A = pp.A;
      }
      var Y = [0, 0, 0, 0, 0, 0, 0, 0, 0];
      b.fit.forEach(function (f) {
        var d = sub(at(f.v), A);
        for (var r = 0; r < 3; r++) for (var c = 0; c < 3; c++) Y[r * 3 + c] += d[r] * f.phi[c];
      });
      var F = [0, 0, 0, 0, 0, 0, 0, 0, 0];
      for (var r = 0; r < 3; r++) for (var c = 0; c < 3; c++) {
        var s = 0;
        for (var k = 0; k < 3; k++) s += Y[r * 3 + k] * b.G[k * 3 + c];
        F[r * 3 + c] = s;
      }
      if (b.cone) {
        var col = function (c) { return [F[c], F[3 + c], F[6 + c]]; };
        var c2 = coneOf(b, A, { C: col(2), E1: col(0), E2: col(1), hx: b.hx, hy: b.hy, r: b.r }, at);
        if (c2) { b.cone = c2; putCone(geo, b, A, c2); return; }
      }
      var Mi = inv3(F);
      if (Mi) writeFrame(geo, b, A, Mi);
    });
  }

  /* influences of the morph targets of mesh o at a few times of the clips of the scene */
  function trackPoses(sc, o) {
    var clips = [], out = [];
    function add(list) { if (list) Array.prototype.forEach.call(list, function (c) { if (c && c.tracks && clips.indexOf(c) < 0) clips.push(c); }); }
    add(sc.animations);
    if (sc.animationsByName && sc.animationsByName.forEach) sc.animationsByName.forEach(function (c) { add([c]); });
    if (sc._model) add(sc._model.animations);
    var nt = o.morphTargetInfluences.length;
    clips.forEach(function (c) {
      c.tracks.forEach(function (tr) {
        if (tr.name !== o.name + '.morphTargetInfluences' && tr.name !== o.uuid + '.morphTargetInfluences') return;
        var n = tr.times.length;
        [0.5, 0.25, 0.75, 0.1, 0.9, 0.4, 0.6, 0.05, 0.95].forEach(function (f) {
          var k = Math.min(n - 1, Math.round(f * (n - 1)));
          out.push(Array.prototype.slice.call(tr.values, k * nt, k * nt + nt));
        });
      });
    });
    return out;
  }

  /* THE TARGET of a beam (contract for the scenes, 2026-12-14): a beam mesh, or the node above it, that carries the
     extra beam_target (a custom property of the object in Blender, exported with the extras) names a node whose
     origin is where the beam ends: before each render the light is made to go down to nothing exactly there, along
     the axis of the beam, in every pose, and nothing is drawn beyond it. The mesh must reach at least as far as the
     target ever goes (the end is never past the end of the mesh). Without it the beam ends at the end of its mesh. */
  var idle = window.requestIdleCallback ? function (f) { return window.requestIdleCallback(f, { timeout: 300 }); } :
    function (f) { return window.setTimeout(function () { f({ timeRemaining: function () { return 8; } }); }, 16); };
  function targetName(o) {
    for (var x = o, k = 0; x && k < 2; x = x.parent, k++) if (x.userData && typeof x.userData.beam_target === 'string' && x.userData.beam_target) return x.userData.beam_target;
    return null;
  }
  function aim(a) {
    var o = a.o, e = a.node.matrixWorld.elements, geo = o.geometry, rg = geo.attributes.beamRange;
    if (!rg) return;
    var v = a.v || (a.v = o.position.clone());
    v.set(e[12], e[13], e[14]);
    o.worldToLocal(v);
    a.st.info.beams.forEach(function (b) {
      var A = b.cA || b.A, Mi = b.cMi || b.Mi;
      var z = Mi[6] * (v.x - A[0]) + Mi[7] * (v.y - A[1]) + Mi[8] * (v.z - A[2]);
      var end = Math.min(Math.max(z, b.blo), b.bhi);
      if (b.endW !== undefined && Math.abs(end - b.endW) <= 1e-6 * Math.abs(b.bhi)) return;
      b.endW = end;
      for (var k = 0; k < b.all.length; k++) rg.setW(b.all[k], end);
      rg.needsUpdate = true;
    });
  }

  /* REVOLVE (2026-12-15, D, after the coordinator's criteria: one maximum on the axis, monotone across and along,
     a soft disc seen head on, nothing past the target). A single beam is drawn by one open cone of revolution, a
     child of its mesh (the shells of the file are kept but not drawn): apex on the apex of the beam, axis its axis,
     radius at the end the widest half-width of its section there (a camera field of 43 x 29 degrees becomes a cone of
     half the long side), length to its target or to the end of its mesh. The light is that of a soft volume: along
     each line of sight the fragment integrates a density (1 - (rho / r)^2) / r, times an axial weight that goes from
     1 at the start to 0.8 and then down to nothing exactly at the end over the last 22 %; alpha = A0 (1 - e^-I) /
     (1 - e^-1), so the line through the axis seen from the side has A0 times the weight, the edge goes to zero
     smoothly ((1 - x^2)^1.5), and the line along the axis, head on, is the brightest. Both faces are drawn, without
     depth writes; one fragment per line reports the whole line (where it comes in through the wall, else where it
     goes out). Frame, target and switch are re-read before each frame. ?cone=on to see it. */
  var CONE_SEG = 48, CONE_RINGS = 24, CONE_TAIL = 0.78;
  var CONE_VERT_HEAD = 'varying vec3 vSbU;\nvarying vec4 vSbE;\n';
  var CONE_VERT_BODY = [
    'vSbU = position;',
    '{',
    '  mat4 sbI = inverse(modelViewMatrix);',
    '  if (isPerspectiveMatrix(projectionMatrix)) vSbE = vec4((sbI * vec4(0.0, 0.0, 0.0, 1.0)).xyz, 1.0);',
    '  else vSbE = vec4((sbI * vec4(0.0, 0.0, -1.0, 0.0)).xyz, 0.0);',
    '}'].join('\n');
  var CONE_FRAG_HEAD = 'uniform vec4 sbP;\nuniform vec4 sbQ;\nvarying vec3 vSbU;\nvarying vec4 vSbE;\n' + [
    'float sbW(float z) {',
    '  if (z <= sbP.z) return 0.0;',
    '  float a = smoothstep(sbP.z, sbP.z + 0.1 * (1.0 - sbP.z), z);',
    '  float l = mix(1.0, 0.8, clamp((z - sbP.z) / max(sbP.w - sbP.z, 1e-3), 0.0, 1.0));',
    '  return a * l * (1.0 - smoothstep(sbP.w, 1.0, z));',
    '}',
    'float sbCone() {',
    /* the line is written from this fragment (s = 0) with a unit direction: from the far eye the terms of the
       quadratic are a thousand times the cone and in single precision a short line near the rim was lost */
    '  vec3 Dr = vSbE.w > 0.5 ? vSbU - vSbE.xyz : vSbE.xyz;',
    '  float sd = max(length(Dr), 1e-20);',
    '  vec3 D = Dr / sd, O = vSbU;',
    '  float lo = vSbE.w > 0.5 ? -sd : -1e9, hi = 1e9;',
    '  if (abs(D.z) < 1e-9) { if (O.z < 0.0 || O.z > 1.0) return 0.0; }',
    '  else { float s0 = -O.z / D.z, s1 = (1.0 - O.z) / D.z; lo = max(lo, min(s0, s1)); hi = min(hi, max(s0, s1)); }',
    '  float a = D.x * D.x + D.y * D.y - D.z * D.z, b = 2.0 * (O.x * D.x + O.y * D.y - O.z * D.z), c = O.x * O.x + O.y * O.y - O.z * O.z;',
    '  float dd = dot(D, D);',
    '  if (abs(a) < 1e-6 * dd) {',
    '    if (abs(b) < 1e-9 * dd) return 0.0;',
    '    float r = -c / b;',
    '    if (b > 0.0) hi = min(hi, r); else if (r > lo) { lo = r; }',
    '  } else {',
    '    float q = b * b - 4.0 * a * c;',
    '    if (q <= 0.0) return 0.0;',
    '    q = sqrt(q);',
    /* the two roots without cancellation: t / a and c / t */
    '    float t = -0.5 * (b + (b >= 0.0 ? q : -q)), r1 = t / a, r2 = abs(t) > 0.0 ? c / t : r1;',
    '    float m1 = min(r1, r2), m2 = max(r1, r2);',
    '    if (a > 0.0) { if (m1 > lo) lo = m1; hi = min(hi, m2); }',
    '    else if (lo < m1) hi = min(hi, m1);',
    '    else if (m2 > lo) lo = m2;',
    '  }',
    '  if (!(hi > lo)) return 0.0;',
    /* the mesh is closed (wall and a lid on the open end) and every face looks inwards, so a line has exactly one
       front facing fragment, where it leaves, with the eye outside or inside: that one reports the line. Read from the
       wall the rasterizer drew, never from the analytic cone, which near the rim disagreed with the facets and left a
       crescent that no fragment reported */
    '  if (!gl_FrontFacing) return 0.0;',
    '  float jit = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));',
    '  float ds = (hi - lo) / 24.0, I = 0.0;',
    '  for (int i = 0; i < 24; i++) {',
    '    vec3 p = O + (lo + (float(i) + jit) * ds) * D;',
    '    float z = max(p.z, 1e-4), k = 1.0 - dot(p.xy, p.xy) / (z * z);',
    '    if (k > 0.0) I += k * sbW(p.z) / z;',
    '  }',
    '  I *= length(vec3(D.xy * sbP.x, D.z * sbP.y)) * ds / max(sbP.x, 1e-12) * 0.75;',
    '  return clamp(sbQ.x * sbQ.y * (1.0 - exp(-I)) / (1.0 - exp(-1.0)), 0.0, 1.0);',
    '}'].join('\n') + '\n';
  /* the light of a beam is its emissive colour alone: the shading of the wall (front or back, the side of the light)
     would give the halves of a cone two tones and a rim where the line is reported by the other wall. A value that is
     not a number (a line along the wall) is dropped, never drawn black */
  var CONE_FRAG_BODY = '{ float sbA = sbCone(); if (!(sbA > 0.0)) discard; gl_FragColor = vec4(totalEmissiveRadiance, min(sbA, 1.0)); }';
  function revolveMake(o, b) {
    var pos = o.geometry.attributes.position;
    if (!pos) return null;
    /* the plain BufferAttribute: the class of a quantized position (Int16BufferAttribute...) would cast the floats */
    var BA = pos.constructor;
    while (Object.getPrototypeOf(BA) && Object.getPrototypeOf(BA).prototype && Object.getPrototypeOf(BA).prototype.isBufferAttribute) BA = Object.getPrototypeOf(BA);
    var G = new o.geometry.constructor(), n = (CONE_SEG + 1) * (CONE_RINGS + 1) + 1;
    var P = new Float32Array(n * 3), N = new Float32Array(n * 3), idx = [];
    for (var j = 0; j <= CONE_RINGS; j++) {
      var z = j / CONE_RINGS;
      for (var i = 0; i <= CONE_SEG; i++) {
        var ph = 2 * Math.PI * i / CONE_SEG, k = 3 * (j * (CONE_SEG + 1) + i);
        P[k] = Math.cos(ph) * z; P[k + 1] = Math.sin(ph) * z; P[k + 2] = z;
        N[k] = Math.cos(ph) * Math.SQRT1_2; N[k + 1] = Math.sin(ph) * Math.SQRT1_2; N[k + 2] = -Math.SQRT1_2;
        if (j < CONE_RINGS && i < CONE_SEG) {
          var a0 = j * (CONE_SEG + 1) + i, a1 = a0 + 1, b0 = a0 + CONE_SEG + 1, b1 = b0 + 1;
          idx.push(a0, b0, a1, a1, b0, b1);
        }
      }
    }
    /* the lid: a fan on the last ring around a centre vertex, wound like the wall (facing inwards) */
    var ctr = n - 1, top = CONE_RINGS * (CONE_SEG + 1);
    P[3 * ctr + 2] = 1; N[3 * ctr + 2] = -1;
    for (var f = 0; f < CONE_SEG; f++) idx.push(ctr, top + f + 1, top + f);
    G.setAttribute('position', new BA(P, 3));
    G.setAttribute('normal', new BA(N, 3));
    G.setIndex(idx);
    G.computeBoundingSphere && G.computeBoundingSphere();
    var src = o.material, m = src.clone();
    m.onBeforeCompile = function (shader) {
      shader.uniforms.sbP = m.userData.sbP;
      shader.uniforms.sbQ = m.userData.sbQ;
      shader.vertexShader = CONE_VERT_HEAD + shader.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n' + CONE_VERT_BODY);
      var hook = shader.fragmentShader.indexOf('#include <opaque_fragment>') >= 0 ? '#include <opaque_fragment>' : '#include <output_fragment>';
      shader.fragmentShader = CONE_FRAG_HEAD + shader.fragmentShader.replace(hook, hook + '\n' + CONE_FRAG_BODY);
    };
    m.customProgramCacheKey = function () { return 'sb-cone-1'; };
    m.userData = { sbP: { value: null }, sbQ: { value: null } };
    /* the light is all in the alpha written by the shader: nothing of the file's alpha may discard a fragment first */
    m.opacity = 1; m.alphaTest = 0; m.alphaHash = false; m.alphaMap = null; m.alphaToCoverage = false;
    if ('transmission' in m) m.transmission = 0;
    /* one pass: a transparent double sided material is otherwise drawn twice, back faces then front faces, and in each
       pass gl_FrontFacing reads true, so both walls of a line reported it */
    m.transparent = true; m.depthWrite = false; m.side = 2; m.forceSinglePass = true; m.needsUpdate = true;
    var c = new o.constructor(G, m);
    c.name = o.name + '_revolved';
    c.matrixAutoUpdate = false;
    c.renderOrder = o.renderOrder;
    c.castShadow = false; c.receiveShadow = false;
    o.add(c);
    o.geometry.setDrawRange(0, 0);
    var op = Math.max(0, Math.min(1, src.opacity || 0));
    var rc = { o: o, b: b, c: c, m: m, A0: Math.min(0.95, 1 - Math.pow(1 - op, 2 * Math.max(1, b.N || 1))), key: '' };
    revolveUpdate(rc);
    return rc;
  }
  /* the cone is laid out in the world (a parent scaled unevenly would make its circle an ellipse), then brought into
     the frame of its mesh */
  function revolveUpdate(rc) {
    var b = rc.b, o = rc.o, A = b.cA || b.A, Mi = b.cMi || b.Mi;
    if (!A || !Mi) return;
    var M = inv3(Mi);
    if (!M) return;
    var e = o.matrixWorld.elements;
    function dir(v) { return [e[0] * v[0] + e[4] * v[1] + e[8] * v[2], e[1] * v[0] + e[5] * v[1] + e[9] * v[2], e[2] * v[0] + e[6] * v[1] + e[10] * v[2]]; }
    var det = e[0] * (e[5] * e[10] - e[6] * e[9]) - e[4] * (e[1] * e[10] - e[2] * e[9]) + e[8] * (e[1] * e[6] - e[2] * e[5]);
    if (!(Math.abs(det) > 1e-18)) return;   /* switched off by a scale of zero: the cone goes with it */
    var Aw = dir(A); Aw[0] += e[12]; Aw[1] += e[13]; Aw[2] += e[14];
    var Cw = dir([M[2], M[5], M[8]]), E1 = dir([M[0], M[3], M[6]]), E2 = dir([M[1], M[4], M[7]]);
    var u = norm(Cw), h = Math.sqrt(dot(Cw, Cw));
    if (!(h > 0)) return;
    var p1 = sub(E1, [u[0] * dot(E1, u), u[1] * dot(E1, u), u[2] * dot(E1, u)]);
    var p2 = sub(E2, [u[0] * dot(E2, u), u[1] * dot(E2, u), u[2] * dot(E2, u)]);
    var rb = Math.max(b.hx * Math.sqrt(dot(p1, p1)), b.hy * Math.sqrt(dot(p2, p2)));
    var end = b.endW !== undefined ? b.endW : b.bhi;
    if (!(end > 0) || !(rb > 0)) return;
    var L = end * h, R = rb * end;
    var e1 = norm(cross(u, Math.abs(u[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0])), e2 = cross(u, e1);
    var M4 = rc.c.matrix.constructor, W = rc.W || (rc.W = new M4()), I = rc.I || (rc.I = new M4());
    W.set(e1[0] * R, e2[0] * R, u[0] * L, Aw[0],
          e1[1] * R, e2[1] * R, u[1] * L, Aw[1],
          e1[2] * R, e2[2] * R, u[2] * L, Aw[2],
          0, 0, 0, 1);
    I.copy(o.matrixWorld).invert();
    rc.c.matrix.multiplyMatrices(I, W);
    rc.c.matrixWorld.copy(W);
    var ba = o.geometry.attributes.beamA, on = ba && ba.itemSize === 4 ? ba.array[3] : 1;
    var t0 = Math.max(0, Math.min(0.9, (b.blo || 0) / end));
    var U = rc.m.userData;
    U.sbP.value = { x: R, y: L, z: t0, w: Math.max(t0 + 0.05, CONE_TAIL) };
    U.sbQ.value = { x: rc.A0, y: on, z: 1, w: 0 };
  }

  Array.prototype.forEach.call(document.querySelectorAll('model-viewer'), function (viewer) {
    var hooked = null, morphing = [], aimed = [], lit = [], coned = [], runs = 0;
    /* THE SWITCH of a beam (2026-12-15): a clip turns a beam on and off with a scale of zero, a step between two
       frames. Its light comes up over SWITCH s after it is switched on and goes down over the SWITCH s before it is
       switched off, read from the clip at its time now: the same at any speed, paused or dragged, with no tail. */
    function switches(o, clip) {
      var out = [];
      if (!clip || !clip.tracks) return out;
      for (var a = o; a && a.parent; a = a.parent) {
        for (var t = 0; t < clip.tracks.length; t++) {
          var tr = clip.tracks[t];
          if (tr.name !== a.name + '.scale') continue;
          var v = tr.values, tm = tr.times, disc = tr.getInterpolation && tr.getInterpolation() === 2300, own = [];
          for (var k = 1; k < tm.length; k++) {
            var z0 = Math.abs(v[3 * k - 3] * v[3 * k - 2] * v[3 * k - 1]) < 1e-12, z1 = Math.abs(v[3 * k] * v[3 * k + 1] * v[3 * k + 2]) < 1e-12;
            if (z0 === z1) continue;
            if (z0) own.push([disc ? tm[k] : tm[k - 1], 1]);   /* on from here */
            else own.push([tm[k], -1]);                          /* off from here */
          }
          /* off and on again within a few frames (a beam put in another place while hidden) is no switch: the
             light stays */
          for (var q = 0; q < own.length; q++) {
            if (own[q][1] < 0 && q + 1 < own.length && own[q + 1][1] > 0 && own[q + 1][0] - own[q][0] < 0.1) { q++; continue; }
            out.push(own[q]);
          }
        }
      }
      return out;
    }
    function clipNamed(name) {
      var sc = sceneOf(viewer);
      if (!sc) return null;
      if (sc.animationsByName && sc.animationsByName.get) { var c = sc.animationsByName.get(name); if (c) return c; }
      var list = sc.animations || [];
      for (var i = 0; i < list.length; i++) if (list[i].name === name) return list[i];
      return list.length === 1 ? list[0] : null;
    }
    function light() {
      var name = viewer.animationName || '', t = +viewer.currentTime || 0, clip = null;
      for (var i = 0; i < lit.length; i++) {
        var L = lit[i], sw = L.by[name];
        if (!sw) { if (clip === null) clip = clipNamed(name) || false; sw = L.by[name] = switches(L.o, clip || null); }
        var f = 1;
        for (var k = 0; k < sw.length; k++) {
          var d = sw[k][1] > 0 ? t - sw[k][0] : sw[k][0] - t;
          if (d >= 0 && d < SWITCH) { var u = d / SWITCH; f *= u * u * (3 - 2 * u); }
        }
        f = Math.round(f * 1000) / 1000;
        if (f === L.v) continue;
        L.v = f;
        var ba = L.o.geometry && L.o.geometry.attributes.beamA;
        if (!ba || ba.itemSize !== 4) continue;
        for (var w = 3; w < ba.array.length; w += 4) ba.array[w] = f;
        ba.needsUpdate = true;
      }
    }
    var report = viewer.__softBeams = { meshes: [], skipped: [] };
    /* for the measures: each beam with its switches in the clip shown and the light it has now */
    report.lit = function () { return lit.map(function (L) { return { name: L.o.name, v: L.v, switches: L.by[viewer.animationName || ''] || null }; }); };
    function arm() {
      var sc = sceneOf(viewer);
      if (!sc || typeof sc.traverse !== 'function') return;
      var t0 = window.performance.now();
      var users = new Map(), geoUsers = new Map(), cands = [];
      sc.traverse(function (o) {
        if (!o.isMesh || !o.geometry) return;
        var ms = Array.isArray(o.material) ? o.material : [o.material];
        ms.forEach(function (m) { if (m) { if (!users.has(m)) users.set(m, []); users.get(m).push(o); } });
        if (!geoUsers.has(o.geometry)) geoUsers.set(o.geometry, []);
        geoUsers.get(o.geometry).push(o);
        var m = o.material;
        if (Array.isArray(m) || !m || !m.transparent || !(m.opacity <= MAX_ALPHA) || o.isSkinnedMesh || o.isInstancedMesh) return;
        /* only what is named as a beam is read (2026-12-14): every part a version hides at alpha 0 was read too,
           15 s at load on the cutting guide */
        if (!BEAM_NAME.test(m.name || '')) return;
        if (STATE.get(o.geometry) === false) return;
        cands.push(o);
      });
      /* the beams are read in the idle time after the first frame, a few at a time (8 ms at most each): the
         page is drawn first; block 16 waits for them (soft-beams-ready) */
      var me = ++runs, busy = 0;
      report.done = false;
      function one(o) {
        var geo = o.geometry;
        var st = STATE.get(geo);
        if (!st) {
          var info = null, why = '', pos = geo.attributes.position;
          if (pos && !pos.isInterleavedBufferAttribute) {
            /* a beam moved by morph targets is read where it is open: as drawn now, as in the file, or at a few
               times of its track (the file may hold it flat, edge-on) */
            var poses = [null];
            if (o.morphTargetInfluences && o.morphTargetInfluences.length) poses = [Array.prototype.slice.call(o.morphTargetInfluences), null].concat(trackPoses(sc, o));
            for (var pi = 0; pi < poses.length && !info; pi++) {
              try { info = analyse(geo, poses[pi]); } catch (e) { why = String(e && e.message); }
            }
          }
          if (!info) { STATE.set(geo, false); report.skipped.push(o.name + ' (' + (why || analyse.why) + ')'); return; }
          var kept;
          try { kept = prepare(geo, info, pos.constructor); } catch (e) {
            ['beamA', 'beamR0', 'beamR1', 'beamR2', 'beamShape', 'beamRange', 'beamCone'].forEach(function (nm) { geo.deleteAttribute(nm); });
            STATE.set(geo, false); report.skipped.push(o.name + ' (' + e.message + ')'); return;
          }
          st = { info: info, morph: !!(geo.morphAttributes.position && geo.morphAttributes.position.length),
            shared: geoUsers.get(geo).length > 1 };
          STATE.set(geo, st);
          report.meshes.push({ name: o.name, material: o.material.name, fan: info.fan, triangles: kept,
            beams: info.beams.map(function (b) { return { N: b.N, inner: +b.inner.toFixed(3), hx: +b.hx.toPrecision(4), hy: +b.hy.toPrecision(4), r: +b.r.toPrecision(4), spread: +b.spread.toFixed(3), kind: b.kind, outline: +(+b.outline).toFixed(4), tilt: b.tilt, cone: !!b.cone, fan: !!b.fan, file: b.fileShape }; }),
            morph: st.morph, shared: st.shared });
        }
        /* a material is patched only if every mesh that draws with it is a beam */
        var m = o.material, all = users.get(m) || [];
        var ok = all.every(function (x) { return !!STATE.get(x.geometry); });
        if (ok) patchMaterial(m);
        if (st.morph && !st.shared && morphing.indexOf(o) < 0) morphing.push(o);
        /* a single beam (not a bundle of rays in one mesh) becomes a cone of revolution (REVOLVE) */
        if (CONE && !st.shared && st.info.beams.length === 1 && !coned.some(function (x) { return x.o === o; })) {
          var rc = revolveMake(o, st.info.beams[0]);
          if (rc) { coned.push(rc); report.meshes.forEach(function (r) { if (r.name === o.name) r.revolved = true; }); }
        }
        if (!st.shared && !lit.some(function (x) { return x.o === o; })) lit.push({ o: o, by: {}, v: 1 });
        var tn = targetName(o);
        if (tn) {
          var node = sc.getObjectByName(tn) || sc.getObjectByName(String(tn).replace(/\s/g, '_').replace(/[\[\].:\/]/g, ''));
          if (!node) report.skipped.push(o.name + ' (beam_target ' + tn + ' not found)');
          else if (st.shared) report.skipped.push(o.name + ' (beam_target on a shared geometry)');
          else if (!aimed.some(function (x) { return x.o === o; })) { aimed.push({ o: o, node: node, st: st }); report.meshes.forEach(function (r) { if (r.name === o.name) r.target = tn; }); }
        }
      }
      function slice(dl) {
        if (me !== runs) return;
        var s0 = window.performance.now();
        while (cands.length) {
          try { one(cands.shift()); } catch (e) { /* a mesh that cannot be read stays as it is */ }
          if (window.performance.now() - s0 > 8 || (dl && dl.timeRemaining() < 1)) break;
        }
        busy += window.performance.now() - s0;
        if (cands.length) { idle(slice); return; }
        report.ms = Math.round(busy);
        report.wall = Math.round(window.performance.now() - t0);
        report.done = true;
        viewer.dispatchEvent(new CustomEvent('soft-beams-ready'));
      }
      idle(slice);
      if (hooked === sc) return;
      hooked = sc;
      var before = sc.onBeforeRender;
      sc.onBeforeRender = function () {
        if (typeof before === 'function') before.apply(this, arguments);
        for (var i = 0; i < morphing.length; i++) {
          var o = morphing[i];
          if (!o.parent || !o.visible) continue;
          try { refit(o); } catch (e) { /* a mesh gone with its model */ }
        }
        for (var j = 0; j < aimed.length; j++) {
          if (!aimed[j].o.parent || !aimed[j].o.visible) continue;
          try { aim(aimed[j]); } catch (e) { /* idem */ }
        }
        if (lit.length) { try { light(); } catch (e) { /* idem */ } }
        for (var q = 0; q < coned.length; q++) {
          if (!coned[q].o.parent) continue;
          try { revolveUpdate(coned[q]); } catch (e) { /* idem */ }
        }
      };
    }
    viewer.addEventListener('load', function () { morphing = []; aimed = []; lit = []; coned = []; window.requestAnimationFrame(arm); });
    if (viewer.loaded) arm();
  });
})();

/* ---- 16. WARM UP (2026-12-14, Federico: «selezionare una animazione o un'altra l'animazione va a scatti ... tutto
   perfetto e super fluido»). three.js compiles the shader of a material the first time something drawn with it is
   in front of the camera, and a scene keeps much of itself out of sight until a clip or a try brings it in (block
   12 leaves out what is at zero scale or clear): on the artifact the tracking beam came in at 0.8 of the clip with a
   freeze of 683 ms, a plane of the try with one of 50 ms. Every freeze over 33 ms came with new programs in
   renderer.info. So once the model has been drawn, its environment is there and blocks 12 and 15 have set up the
   scene, every material is compiled, once for each kind of mesh that draws with it (plain, skinned, instanced, with
   morph targets, with vertex colours: each is another program), in the light, the tone mapping and the environment of
   this scene; where a glass is in the scene, also as the transmission pass draws the opaque ones (into a target:
   no tone mapping), and the depth material of the contact shadow for a skinned or morphed mesh. Without a long task:
   a few meshes at a time in the idle time of the page (6 ms at most each), the driver compiling in its own threads
   (KHR_parallel_shader_compile); when a program is ready, its uniforms are read, as a first draw would, also in idle
   time. Nothing is drawn or changed. ?warm=off in the address leaves it out (before and after). */
(function () {
  'use strict';
  if (/[?&]warm=off\b/.test(window.location.search)) return;
  var BUDGET = 6;
  function sym(el, name) {
    for (var o = el; o; o = Object.getPrototypeOf(o)) {
      var s = Object.getOwnPropertySymbols(o);
      for (var i = 0; i < s.length; i++) if (s[i].description === name) return el[s[i]];
    }
    return null;
  }
  var idle = window.requestIdleCallback ? function (f) { return window.requestIdleCallback(f, { timeout: 500 }); } :
    function (f) { return window.setTimeout(function () { var t0 = performance.now(); f({ timeRemaining: function () { return Math.max(0, BUDGET - (performance.now() - t0)); }, didTimeout: false }); }, 30); };
  /* what makes another program of the same material */
  function kind(o) {
    var g = o.geometry, a = (g && g.attributes) || {}, ma = (g && g.morphAttributes) || {};
    return (o.isSkinnedMesh ? 's' : '') + (o.isInstancedMesh ? 'i' + (o.instanceColor ? 'c' : '') : '') +
      (o.isPoints ? 'p' : '') + (o.isLine ? 'l' : '') + (o.isLineSegments ? 'g' : '') +
      (ma.position ? 'm' + ma.position.length : '') + (ma.normal ? 'n' : '') + (ma.color ? 'k' : '') +
      (a.color ? 'C' + a.color.itemSize : '') + (a.tangent ? 'T' : '') + (a.uv1 ? 'U' : '') + (a.uv2 ? 'V' : '');
  }
  function mats(o) { return Array.isArray(o.material) ? o.material : [o.material]; }
  Array.prototype.forEach.call(document.querySelectorAll('model-viewer'), function (viewer) {
    var run = 0;
    function start() {
      var me = ++run, tries = 0;
      function go() {
        if (me !== run) return;
        var sc = sym(viewer, 'scene'), rr = sym(viewer, 'renderer'), gl = rr && rr.threeRenderer;
        if (!sc || !gl || typeof sc.traverse !== 'function' || typeof gl.compileAsync !== 'function' || !gl.properties) return;
        var cam = sc.camera || (typeof sc.getCamera === 'function' ? sc.getCamera() : null);
        /* the environment is part of a program, and so are the beams of block 15: wait for them (10 s at most) */
        var beams = viewer.__softBeams;
        if (!cam || ((!sc.environment || (beams && beams.done === false)) && tries++ < 50)) { window.setTimeout(go, 200); return; }
        var t0 = performance.now(), byMat = new Map(), reps = [], shadowReps = [], shadowKinds = {}, glass = false;
        sc.traverse(function (o) {
          if (!o.material || !(o.isMesh || o.isLine || o.isPoints)) return;
          var k = kind(o), fresh = false;
          mats(o).forEach(function (m) {
            if (!m) return;
            if (m.transmission > 0) glass = true;
            var seen = byMat.get(m);
            if (!seen) { seen = {}; byMat.set(m, seen); }
            if (!seen[k]) { seen[k] = 1; fresh = true; }
          });
          if (fresh) reps.push(o);
          /* the contact shadow draws every mesh with one depth material: its programs differ by skin and morphs */
          var sk = (o.isSkinnedMesh ? 's' : '') + (o.isInstancedMesh ? 'i' : '') +
            (o.geometry && o.geometry.morphAttributes && o.geometry.morphAttributes.position ? 'm' + o.geometry.morphAttributes.position.length : '');
          if (o.isMesh && sk && !shadowKinds[sk]) { shadowKinds[sk] = 1; shadowReps.push(o); }
        });
        var shadow = sc.shadow, depth = shadow && (shadow.depthMaterial || shadow.material);
        var rtSrc = shadow && shadow.renderTarget && typeof shadow.renderTarget.clone === 'function' ? shadow.renderTarget : null;
        /* the jobs: [mesh, material to draw it with or null, into a target] */
        var jobs = [], glowKinds = {};
        reps.forEach(function (o) {
          jobs.push([o, null, false]);
          /* the glow of a selection (block 9): one program for each kind of mesh, face shading and side */
          var g = typeof viewer.__glowOf === 'function' && !o.userData.noHit ? viewer.__glowOf(o) : null;
          var gk = g ? kind(o) + (g.flatShading ? 'f' : '') + g.side + (g.constructor && g.constructor.name) : null;
          if (g && !glowKinds[gk]) { glowKinds[gk] = 1; jobs.push([o, g, false]); byMat.set(g, {}); }
          if (glass && rtSrc && mats(o).some(function (m) { return m && !m.transparent && !(m.transmission > 0); })) jobs.push([o, null, true]);
        });
        if (depth && depth.isMaterial) shadowReps.forEach(function (o) { jobs.push([o, depth, !!rtSrc]); });
        var rt = null, issued = 0, longest = 0;
        function compileOne(j) {
          var o = j[0], kids = o.children, keep = null, vis = o.visible, m0 = o.material, tm = gl.toneMapping, prev = gl.getRenderTarget();
          if (kids && kids.length) { keep = kids; o.children = []; }
          o.visible = true;
          if (j[1]) o.material = j[1];
          if (sc.toneMapping !== undefined) gl.toneMapping = sc.toneMapping;
          try {
            if (j[2]) {
              if (!rt) { rt = rtSrc.clone(); if (rt.setSize) rt.setSize(1, 1); }
              gl.setRenderTarget(rt);
            }
            gl.compile(o, cam, sc);
          } catch (e) { /* a mesh that cannot be compiled is left to its render */ } finally {
            if (j[2]) gl.setRenderTarget(prev);
            gl.toneMapping = tm;
            o.material = m0;
            if (keep) o.children = keep;
            o.visible = vis;
          }
        }
        function slice(dl) {
          if (me !== run) return;
          var s0 = performance.now();
          while (jobs.length) {
            var a = performance.now();
            compileOne(jobs.shift());
            issued++;
            longest = Math.max(longest, performance.now() - a);
            if (performance.now() - s0 > BUDGET * 0.5 || dl.timeRemaining() < 2) break;
          }
          if (jobs.length) { idle(slice); return; }
          if (rt) { rt.dispose(); rt = null; }
          viewer.__warm = { materials: byMat.size, jobs: issued, glass: glass, shadow: shadowReps.length, ms: Math.round(performance.now() - t0), longest: Math.round(longest * 10) / 10 };
          ready();
        }
        /* a program that is compiled is read once, as its first draw would read it */
        function ready() {
          var progs = [];
          byMat.forEach(function (_, m) {
            var p = gl.properties.get(m), ps = p && p.programs;
            if (ps && typeof ps.forEach === 'function') ps.forEach(function (pr) { if (progs.indexOf(pr) < 0) progs.push(pr); });
          });
          if (depth) {
            var pd = gl.properties.get(depth);
            if (pd && pd.programs) pd.programs.forEach(function (pr) { if (progs.indexOf(pr) < 0) progs.push(pr); });
          }
          var polls = 0;
          function touch(dl) {
            if (me !== run) return;
            var left = [], s0 = performance.now(), done = 0;
            for (var i = 0; i < progs.length; i++) {
              var pr = progs[i];
              if (!pr || typeof pr.isReady !== 'function' || typeof pr.getUniforms !== 'function') continue;
              if (done && (performance.now() - s0 > BUDGET * 0.5 || dl.timeRemaining() < 1)) { left.push(pr); continue; }
              if (!pr.isReady()) { left.push(pr); continue; }
              done++;
              try { pr.getUniforms(); if (pr.getAttributes) pr.getAttributes(); } catch (e) { /* idem */ }
            }
            progs = left;
            if (progs.length && polls++ < 300) window.setTimeout(function () { idle(touch); }, 50);
            else if (viewer.__warm) { viewer.__warm.ready = Math.round(performance.now() - t0); viewer.__warm.programs = gl.info.programs ? gl.info.programs.length : -1; }
          }
          idle(touch);
        }
        idle(slice);
      }
      /* after the first frame of the model and after blocks 12 and 15 (one frame after the load) */
      window.requestAnimationFrame(function () { window.requestAnimationFrame(function () { window.requestAnimationFrame(go); }); });
    }
    viewer.addEventListener('load', start);
    if (viewer.loaded) start();
  });
})();

/* ---- 17. CHANGE OF CLIP (2026-12-14, Federico: «cambi animazioni ovunque nelle scene fluidissimi»). When the clip
   of a model changes (the clip of the page, a try, a pose, back again), model-viewer puts every node at once in the
   pose of the new clip, and a try or the clip itself may put the model at another time in one frame (a choice of a
   try, play from the end of the clip back to its start): a jump of centimetres. Here, from the frame in which
   viewer.animationName changes, or in which a node that stood still moves more than JUMP in one frame without a
   direct command, every node of the scene is drawn from the pose last shown to the pose of now over FADE ms
   (smoothstep: no step at either end), position and scale linearly, rotation by slerp, morph targets linearly;
   a node that comes into sight (from a scale of zero) is not faded: it is a switch, not a move. Positions are
   read in the frame of the model's root, so a move of the camera target is no jump, nor is a label turned to the
   camera; entering a try or leaving it counts as a change of clip. The fade is laid last, on the pose as every
   other block would draw it. The pose of the clip is never
   changed: it is put back after each render, so the clip, the tries and every other block read the true pose. A
   direct command (the cursor of the clip, a step, a wheel, a field of a try) is drawn at once: no inertia; a
   motion that goes on (a clip that plays, model-viewer's own crossfade) is not a jump. Off with
   prefers-reduced-motion. */
(function () {
  'use strict';
  var FADE = 250, JUMP = 0.008;   /* ms; m: a node that moves more than this in one frame from rest has jumped */
  /* a direct command (the cursor of the clip, a step, a wheel, a field of a try) moves the model at once */
  var directUntil = 0, DIRECT = 'input[type=range], .clip-range, .try-step, .try-wheel, .try-syringe, .try-row, .try-stick, .try input, .try-controls input';
  function direct() { return now() < directUntil; }
  ['pointerdown', 'pointermove', 'keydown', 'wheel', 'input', 'stick'].forEach(function (ev) {
    document.addEventListener(ev, function (e) {
      if (ev === 'pointermove' && !e.buttons) return;
      var t = e.target;
      if (t && t.closest && t.closest(DIRECT)) directUntil = now() + 400;
    }, { capture: true, passive: true });
  });
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (/[?&]clipfade=off\b/.test(window.location.search)) return;   /* for the measures: the jumps as they were */
  function sceneOf(viewer) {
    for (var o = viewer; o; o = Object.getPrototypeOf(o)) {
      var s = Object.getOwnPropertySymbols(o);
      for (var i = 0; i < s.length; i++) if (s[i].description === 'scene') return viewer[s[i]];
    }
    return null;
  }
  function now() { return window.performance.now(); }
  Array.prototype.forEach.call(document.querySelectorAll('model-viewer'), function (viewer) {
    var sc = null, items = [], hooked = null, lastName = null, t0 = -1, blended = false, blendStamp = null, want = false, lastT = 0, asking = false, lastStamp = null;
    var dur = FADE, nextDur = 0;   /* the length of the fade that runs; of the next one, when the page asked for it */
    var via = null, nextVia = null, tau = 0.5;   /* the pose between of the fade that runs, of the next one; when it is passed */
    /* a page asks for a fade itself, before it changes the pose at a step of a choice (a hole, a direction): the
       next frame goes from the pose shown to the new one over FADE, even when the step was a direct command */
    /* __fadePose(ms) (2026-12-15, the gestures: a passage between poses as an animator would draw it): the next fade, the
       one this call starts or the one the next change of animationName starts, lasts ms (100 to 3000) instead of FADE,
       with the same smoothstep (no speed at either end) and slerp; without ms nothing changes for the other pages.
       __fadePose(ms, {via: 'Pose none'}) (2026-12-16, the gestures: «passaggi senza sosta»): ONE passage to the new pose
       through the still pose of another clip, without the stop in the middle that two fades made. Every node runs a
       curve through the pose between (cubic in time on each half, C1 where they meet, still at both ends); the pose
       between is reached when the bones have run their path to it in proportion to the whole path, and each node goes
       on through it at the speed of the whole passage, or stops there if it turns back (no overshoot). A node, or a
       property, the clip between does not move is faded as before */
    viewer.__fadePose = function (ms, opt) {
      want = true;
      if (typeof ms === 'number' && isFinite(ms)) nextDur = Math.max(100, Math.min(3000, ms));
      nextVia = opt && typeof opt.via === 'string' ? opt.via : null;
      if (sc && typeof sc.queueRender === 'function') sc.queueRender();
    };
    /* data-try-moves (2026-12-15, the artifact): the page carries the model into and out of its try itself, so
       entering the try is not a change of mode to fade over */
    function modeName() { return viewer.animationName + (viewer.classList.contains('is-tried') && !viewer.hasAttribute('data-try-moves') ? '|try' : ''); }
    viewer.__fadePose.via = true;
    function shown(e) { return Math.min(e[0] * e[0] + e[1] * e[1] + e[2] * e[2], e[4] * e[4] + e[5] * e[5] + e[6] * e[6], e[8] * e[8] + e[9] * e[9] + e[10] * e[10]) > 1e-12; }
    function arm() {
      sc = sceneOf(viewer);
      if (!sc || typeof sc.traverse !== 'function') return;
      items = []; lastName = null; t0 = -1; blended = false;
      var clips = [], seen = new Map(), byName = new Map(), byId = new Map();
      /* the nodes by name once (getObjectByName walks the whole scene for each track) */
      sc.traverse(function (o) { if (o.name && !byName.has(o.name)) byName.set(o.name, o); byId.set(o.uuid, o); });
      function add(list) { if (list) Array.prototype.forEach.call(list, function (c) { if (c && c.tracks && clips.indexOf(c) < 0) clips.push(c); }); }
      add(sc.animations);
      if (sc.animationsByName && sc.animationsByName.forEach) sc.animationsByName.forEach(function (c) { add([c]); });
      allClips = clips; nodeOf = function (n) { return byName.get(n) || byId.get(n); };
      clips.forEach(function (c) {
        c.tracks.forEach(function (tr) {
          var i = tr.name.lastIndexOf('.');
          if (i < 1) return;
          var nn = tr.name.slice(0, i), pr = tr.name.slice(i + 1).replace(/\[.*$/, '');
          var o = byName.get(nn) || byId.get(nn);
          if (!o) return;
          var it = seen.get(o);
          if (!it) { it = { o: o, p: 0, q: 0, s: 0, m: 0 }; seen.set(o, it); items.push(it); }
          if (pr === 'position') it.p = 1;
          else if (pr === 'quaternion') it.q = 1;
          else if (pr === 'scale') it.s = 1;
          else if (pr === 'morphTargetInfluences' && o.morphTargetInfluences && o.morphTargetInfluences.length) it.m = 1;
        });
      });
      /* and every other node: a try may move one itself (the arm of the bench at a chosen angle) */
      sc.traverse(function (o) {
        if (o === sc || o === sc.target || seen.has(o) || o.isCamera || o.isLight || !o.parent) return;
        var it = { o: o, p: 1, q: 1, s: 1, m: 0 };
        seen.set(o, it); items.push(it);
      });
      items.forEach(function (it) {
        var o = it.o;
        /* a label turned to the camera (bb--, the block that faces it) is turned at its draw: its rotation is not
           faded, and what hangs under it moves with the camera, which is no jump */
        for (var a = o; a && a !== sc; a = a.parent) {
          if (a.name && a.name.indexOf('bb--') === 0) { if (a === o) it.q = 0; else it.cam = true; break; }
        }
        /* shown: the pose last drawn; from: the pose a fade starts at; real: the pose of the clip during a render */
        if (it.p) { it.Ps = o.position.clone(); it.Pf = o.position.clone(); it.Pr = o.position.clone(); }
        if (it.q) { it.Qs = o.quaternion.clone(); it.Qf = o.quaternion.clone(); it.Qr = o.quaternion.clone(); }
        if (it.s) { it.Ss = o.scale.clone(); it.Sf = o.scale.clone(); it.Sr = o.scale.clone(); }
        if (it.m) { var n = o.morphTargetInfluences.length; it.Ms = new Float32Array(n); it.Mf = new Float32Array(n); it.Mr = new Float32Array(n); }
        it.has = false; it.W = new Float64Array(3); it.vis = false; it.visF = false; it.mv = 1; it.bl = false;
      });
      /* the pose on screen now is the first one shown: the matrices are those of the last draw, and the model
         stands still (it is read in idle time). Without it the first change after the load was not faded */
      var R0 = (sc.target || sc).matrixWorld.elements;
      items.forEach(function (it) {
        var o = it.o, e = o.matrixWorld.elements;
        it.W[0] = e[12] - R0[12]; it.W[1] = e[13] - R0[13]; it.W[2] = e[14] - R0[14];
        it.vis = it.pv = shown(e); it.mv = 0; it.has = true;
        if (it.p) it.Ps.copy(o.position);
        if (it.q) it.Qs.copy(o.quaternion);
        if (it.s) it.Ss.copy(o.scale);
        if (it.m) it.Ms.set(o.morphTargetInfluences);
      });
      lastName = modeName(); lastT = now();
      if (hooked === sc) return;
      hooked = sc;
      var after = sc.onAfterRender;
      install();
      sc.onAfterRender = function () {
        if (typeof after === 'function') after.apply(this, arguments);
        try { post(); } catch (e) { /* idem */ }
      };
    }
    /* after every other hook: a try writes its nodes from the pose of the clip (block 11, the scripts of the
       pages), so the fade is laid on the pose as it would be drawn, and what it puts back is that pose. A hook set
       later (a page arms after this block) is wrapped again at the next render; the wrapper left inside passes on */
    var mine = null, allClips = [], nodeOf = null;
    /* ---- the pose between (voce 4) */
    function clipNamed(n) {
      if (sc.animationsByName && sc.animationsByName.get) { var c = sc.animationsByName.get(n); if (c) return c; }
      for (var i = 0; i < allClips.length; i++) if (allClips[i].name === n) return allClips[i];
      return null;
    }
    /* the still pose of a clip at its first frame, on each item it moves: it.Vp, it.Vq, it.Vm (null where it does not) */
    function readVia(name) {
      var c = clipNamed(name), byO = new Map();
      if (!c || !nodeOf) return false;
      items.forEach(function (it) { it.Vp = it.Vq = it.Vm = null; byO.set(it.o, it); });
      var n = 0;
      c.tracks.forEach(function (tr) {
        var i = tr.name.lastIndexOf('.');
        if (i < 1) return;
        var o = nodeOf(tr.name.slice(0, i)), pr = tr.name.slice(i + 1).replace(/\[.*$/, ''), it = o && byO.get(o);
        if (!it || !tr.values || !tr.times || !tr.times.length) return;
        var k = tr.values.length / tr.times.length, v = Array.prototype.slice.call(tr.values, 0, k);
        if (pr === 'position' && it.p && k === 3) { it.Vp = it.o.position.clone().fromArray(v); n++; }
        else if (pr === 'quaternion' && it.q && k === 4) { it.Vq = it.o.quaternion.clone().fromArray(v).normalize(); n++; }
        else if (pr === 'morphTargetInfluences' && it.m && k === it.Mf.length) { it.Vm = new Float32Array(v); n++; }
      });
      return n > 0;
    }
    /* log and exp of a unit quaternion, as a rotation vector */
    function qlog(q, out) {
      var x = q.x, y = q.y, z = q.z, w = q.w;
      if (w < 0) { x = -x; y = -y; z = -z; w = -w; }
      var sn = Math.sqrt(x * x + y * y + z * z), a = 2 * Math.atan2(sn, w), f = sn > 1e-9 ? a / sn : 2;
      out[0] = x * f; out[1] = y * f; out[2] = z * f;
    }
    function qexp(v, q) {
      var a = Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]), f = a > 1e-9 ? Math.sin(a / 2) / a : 0.5;
      q.set(v[0] * f, v[1] * f, v[2] * f, Math.cos(a / 2));
    }
    /* the speed at the pose between, per unit of the passage: 1.5 the mean slope (the speed a smoothstep has in its
       middle), at most 3 times the steeper half. A component that turns back at the pose between does not stop there:
       it turns a little past it (the hand opens a little more, rises a little higher), so the hand never halts
       in the middle of a passage */
    function midSlope(a, m, b, t) {
      var d1 = (m - a) / t, d2 = (b - m) / (1 - t), v = 1.5 * (b - a), c = 3 * Math.max(Math.abs(d1), Math.abs(d2));
      return Math.max(-c, Math.min(c, v));
    }
    /* the value at u (0..1) on the two Hermite halves a -> m -> b, still at both ends, slope v at m */
    function curve(a, m, b, v, u, t) {
      var s, h, s2, s3;
      if (u < t) {
        s = u / t; h = t; s2 = s * s; s3 = s2 * s;
        return a * (2 * s3 - 3 * s2 + 1) + m * (3 * s2 - 2 * s3) + h * v * (s3 - s2);
      }
      s = (u - t) / (1 - t); h = 1 - t; s2 = s * s; s3 = s2 * s;
      return m * (2 * s3 - 3 * s2 + 1) + h * v * (s3 - 2 * s2 + s) + b * (3 * s2 - 2 * s3);
    }
    /* the pose of a node at u along the passage (only what the clip between moves) */
    function viaPose(it, u) {
      var o = it.o, k;
      if (it.p && it.Vp) o.position.set(curve(it.Pf.x, it.Vp.x, it.Pr.x, it.Sp[0], u, tau), curve(it.Pf.y, it.Vp.y, it.Pr.y, it.Sp[1], u, tau),
        curve(it.Pf.z, it.Vp.z, it.Pr.z, it.Sp[2], u, tau));
      if (it.q && it.Vq) {
        tA[0] = curve(it.La[0], 0, it.Lb[0], it.Sq[0], u, tau); tA[1] = curve(it.La[1], 0, it.Lb[1], it.Sq[1], u, tau);
        tA[2] = curve(it.La[2], 0, it.Lb[2], it.Sq[2], u, tau);
        qexp(tA, o.quaternion);
        o.quaternion.premultiply(it.Vq);
      }
      if (it.m && it.Vm) { var inf = o.morphTargetInfluences; for (k = 0; k < inf.length; k++) inf[k] = curve(it.Mf[k], it.Vm[k], it.Mr[k], it.Sm[k], u, tau); }
    }
    /* the time of the passage runs along the path of the bones, not along u: the path walked so far follows the
       smoothstep of the time, so the hand moves fastest in the middle of the passage, wherever the pose between is */
    var PU = null, PL = null;
    function uAt(w) {
      if (!PU) return w;
      var L = w * PL[PL.length - 1], i = 1;
      while (i < PL.length - 1 && PL[i] < L) i++;
      var d = PL[i] - PL[i - 1];
      return PU[i - 1] + (d > 1e-12 ? (L - PL[i - 1]) / d : 0) * (PU[i] - PU[i - 1]);
    }
    /* at the start of a passage: tau from the path of the bones (or of every node, in a model without bones), in the
       frame of the root, and the slopes at the pose between */
    var tA = [0, 0, 0];
    function startVia() {
      var bones = items.filter(function (it) { return it.o.isBone; }), set = bones.length ? bones : items;
      var root = sc.target || sc, Wa = [], Wm = [], Wb = [], i;
      function grab(into) {
        root.updateMatrixWorld(true);
        var R = root.matrixWorld.elements;
        for (i = 0; i < set.length; i++) { var e = set[i].o.matrixWorld.elements; into.push(e[12] - R[12], e[13] - R[13], e[14] - R[14]); }
      }
      function put(which) {
        items.forEach(function (it) {
          var o = it.o;
          if (which === 'b') { if (it.p) o.position.copy(it.Pr); if (it.q) o.quaternion.copy(it.Qr); if (it.m) o.morphTargetInfluences.set ? o.morphTargetInfluences.set(it.Mr) : null; return; }
          if (!it.visF) return;
          if (it.p) o.position.copy(which === 'a' ? it.Pf : it.Vp || it.Pf.clone().lerp(it.Pr, 0.5));
          if (it.q) o.quaternion.copy(which === 'a' ? it.Qf : it.Vq || it.Qf.clone().slerp(it.Qr, 0.5));
        });
      }
      items.forEach(function (it) {
        if (it.p) it.Pr.copy(it.o.position);
        if (it.q) it.Qr.copy(it.o.quaternion);
        if (it.m) it.Mr.set(it.o.morphTargetInfluences);
      });
      put('a'); grab(Wa); put('m'); grab(Wm); put('b'); grab(Wb);
      var l1 = 0, l2 = 0;
      for (i = 0; i < Wa.length; i += 3) {
        l1 += Math.hypot(Wm[i] - Wa[i], Wm[i + 1] - Wa[i + 1], Wm[i + 2] - Wa[i + 2]);
        l2 += Math.hypot(Wb[i] - Wm[i], Wb[i + 1] - Wm[i + 1], Wb[i + 2] - Wm[i + 2]);
      }
      tau = l1 + l2 > 1e-9 ? Math.max(0.15, Math.min(0.85, l1 / (l1 + l2))) : 0.5;
      items.forEach(function (it) {
        var k;
        if (it.Vp) {
          it.Sp = [midSlope(it.Pf.x, it.Vp.x, it.Pr.x, tau), midSlope(it.Pf.y, it.Vp.y, it.Pr.y, tau), midSlope(it.Pf.z, it.Vp.z, it.Pr.z, tau)];
        }
        if (it.Vq) {
          /* A and B as rotation vectors seen from M */
          var mi = it.Vq.clone().invert();
          it.La = [0, 0, 0]; it.Lb = [0, 0, 0];
          qlog(mi.clone().multiply(it.Qf), it.La); qlog(mi.clone().multiply(it.Qr), it.Lb);
          it.Sq = [midSlope(it.La[0], 0, it.Lb[0], tau), midSlope(it.La[1], 0, it.Lb[1], tau), midSlope(it.La[2], 0, it.Lb[2], tau)];
        }
        if (it.Vm) {
          it.Sm = new Float32Array(it.Vm.length);
          for (k = 0; k < it.Vm.length; k++) it.Sm[k] = midSlope(it.Mf[k], it.Vm[k], it.o.morphTargetInfluences[k], tau);
        }
      });
      /* the path of the bones along u, in 32 steps */
      var N = 32, prev = [], cur, viaItems = items.filter(function (it) { return it.visF && (it.Vp || it.Vq); });
      viaItems.forEach(function (it) { viaPose(it, 0); });
      grab(prev);
      PU = [0]; PL = [0];
      for (var n = 1; n <= N; n++) {
        var uu = n / N;
        viaItems.forEach(function (it) { viaPose(it, uu); });
        cur = []; grab(cur);
        var dl = 0;
        for (i = 0; i < cur.length; i += 3) dl += Math.hypot(cur[i] - prev[i], cur[i + 1] - prev[i + 1], cur[i + 2] - prev[i + 2]);
        PU.push(uu); PL.push(PL[n - 1] + dl);
        prev = cur;
      }
      if (!(PL[N] > 1e-9)) PU = null;
      put('b');
      root.updateMatrixWorld(true);
    }
    function install() {
      var before = sc.onBeforeRender;
      var w = function () {
        if (typeof before === 'function') before.apply(this, arguments);
        if (sc.onBeforeRender === w) { try { pre(); } catch (e) { /* a node gone with its model */ } }
      };
      sc.onBeforeRender = mine = w;
    }
    function zero(v) { return Math.abs(v.x) < 1e-6 || Math.abs(v.y) < 1e-6 || Math.abs(v.z) < 1e-6; }
    function pre() {
      var stamp = document.timeline && document.timeline.currentTime !== null ? document.timeline.currentTime : now();
      if (blended) {
        if (stamp === blendStamp) return;       /* a second render of the same frame (the contact shadow) */
        post();                                 /* the pose of the clip back, if no onAfterRender did it */
      }
      /* a second render of the same frame (the shadow, then the view): it is drawn with the fade of the first, but
         nothing has moved since, so the pose is neither read nor compared again */
      var again = stamp === lastStamp;
      lastStamp = stamp;
      /* the clip and whether a try holds the model (the class a try puts on the element): entering a try or leaving
         it is a change of clip even when a step of the try made it */
      var name = modeName(), ready = items.length && items[0].has;
      /* no draw for a while: the model stood still, whatever it did in its last frames */
      var stale = now() - lastT > 250;
      if (!again) lastT = now();
      var jump = 0, who = null, i, it, o, k, e;
      /* positions in the frame of the model's root: a move of the camera target moves the whole model, not its pose */
      var R = (sc.target || sc).matrixWorld.elements;
      /* a fade whose time is over, even if no frame was drawn since (the element draws only on a change) */
      if (t0 >= 0 && now() - t0 >= dur) t0 = -1;
      var dir = direct(), playing = !!(viewer.__clip && viewer.__clip.playing && viewer.__clip.playing()) || viewer.paused === false;
      /* the true pose, as the clip and the tries put it before any fade: a node that jumps more than JUMP in one
         frame with no direct command, also while a fade runs (the fade then starts again from the pose shown) */
      for (i = 0; i < items.length && !again; i++) {
        it = items[i]; e = it.o.matrixWorld.elements;
        var tx = e[12] - R[12], ty = e[13] - R[13], tz = e[14] - R[14], vis = shown(e);
        var dx = tx - it.W[0], dy = ty - it.W[1], dz = tz - it.W[2], d2 = dx * dx + dy * dy + dz * dz;
        /* a node that moves on its own is not a jump while a clip plays (a dropped frame is a longer step); once it
           stops, a step many times its last one is (the clip put back at another time) */
        if (ready && !dir && !it.cam && it.vis && vis && it.o.visible && d2 > jump &&
            !(!stale && it.mv > 1e-5 && (playing || d2 < 16 * it.mv * it.mv))) { jump = d2; who = it.o.name; }
        it.mv = it.has && it.vis && vis ? Math.abs(dx) + Math.abs(dy) + Math.abs(dz) : 1;
        it.W[0] = tx; it.W[1] = ty; it.W[2] = tz; it.pv = it.vis; it.vis = vis;
      }
      jump = Math.sqrt(jump);
      var asked = want && !again;
      if (!again) want = false;
      if (ready && !again && (asked || (lastName !== null && name !== lastName) || jump > JUMP)) {
        items.forEach(function (it) {
          if (it.p) it.Pf.copy(it.Ps);
          if (it.q) it.Qf.copy(it.Qs);
          if (it.s) it.Sf.copy(it.Ss);
          if (it.m) it.Mf.set(it.Ms);
          it.visF = it.pv;                     /* shown in the last frame: what comes into sight is not faded */
        });
        t0 = now();
        dur = nextDur || FADE;
        nextDur = 0;
        via = asked && nextVia ? nextVia : null;
        nextVia = null;
        PU = null;
        if (via && !readVia(via)) via = null;
        if (via) { try { startVia(); } catch (e) { via = null; } }
        viewer.__clipFade = (viewer.__clipFade || 0) + 1;    /* for the measures: how many fades, and what made the last */
        viewer.__clipFadeBy = asked ? 'page' : jump > JUMP ? who : 'clip';
      }
      lastName = name;
      var w = 1, u = 1;
      if (t0 >= 0) {
        var e = (now() - t0) / dur;
        if (e >= 1) { t0 = -1; via = null; }
        else { w = e * e * (3 - 2 * e); u = via ? uAt(w) : e; }
      }
      if (w < 1) {
        for (i = 0; i < items.length; i++) {
          it = items[i]; o = it.o;
          if (!it.visF) continue;               /* it comes into sight: it is where the clip puts it */
          it.bl = true;
          if (it.p) { it.Pr.copy(o.position); if (!(via && it.Vp)) o.position.lerpVectors(it.Pf, it.Pr, w); }
          if (it.q) { it.Qr.copy(o.quaternion); if (!(via && it.Vq)) o.quaternion.copy(it.Qf).slerp(it.Qr, w); }
          if (it.s) { it.Sr.copy(o.scale); if (!zero(it.Sf) && !zero(it.Sr)) o.scale.lerpVectors(it.Sf, it.Sr, w); }
          if (it.m) {
            var inf = o.morphTargetInfluences;
            for (k = 0; k < inf.length; k++) { it.Mr[k] = inf[k]; if (!(via && it.Vm)) inf[k] = it.Mf[k] + (inf[k] - it.Mf[k]) * w; }
          }
          if (via) viaPose(it, u);
        }
        sc.updateMatrixWorld(true);
        blended = true;
        blendStamp = stamp;
      }
      /* the pose shown in this frame: where a fade starts from */
      for (i = 0; i < items.length && !again; i++) {
        it = items[i]; o = it.o;
        if (it.p) it.Ps.copy(o.position);
        if (it.q) it.Qs.copy(o.quaternion);
        if (it.s) it.Ss.copy(o.scale);
        if (it.m) it.Ms.set(o.morphTargetInfluences);
        it.has = true;
      }
    }
    /* the pose of the clip back, once the frame is drawn */
    function post() {
      if (sc && sc.onBeforeRender !== mine) install();
      if (!blended) return;
      blended = false;
      for (var i = 0; i < items.length; i++) {
        var it = items[i], o = it.o;
        if (!it.bl) continue;                   /* only what this frame laid the fade on */
        it.bl = false;
        if (it.p) o.position.copy(it.Pr);
        if (it.q) o.quaternion.copy(it.Qr);
        if (it.s) o.scale.copy(it.Sr);
        if (it.m) { var inf = o.morphTargetInfluences; for (var k = 0; k < inf.length; k++) inf[k] = it.Mr[k]; }
      }
      sc.updateMatrixWorld(true);
      /* the element draws only when something changed: the next frame of the fade is asked for, from outside the
         draw (a request made inside it is cleared when the draw ends, and the fade stood still at its first frame) */
      if (t0 >= 0 && !asking) {
        asking = true;
        window.requestAnimationFrame(function () { asking = false; if (sc && typeof sc.queueRender === 'function') sc.queueRender(); });
      }
    }
    /* read in the idle time after the first frame: nothing is faded before anything has been shown */
    function later() {
      if (window.requestIdleCallback) window.requestIdleCallback(arm, { timeout: 1000 });
      else window.setTimeout(arm, 200);
    }
    viewer.addEventListener('load', function () { window.requestAnimationFrame(later); });
    if (viewer.loaded) later();
  });
})();

/* ---- 18. LOADING: the ring of every viewer, in /assets/js/model-load.js since 2026-12-16 (shared with projects.html,
   which does not load this file); added here once, so the work pages need no tag of their own. */
(function () {
  if (window.__mvLoadRing || document.querySelector('script[src*="/assets/js/model-load.js"]')) return;
  var s = document.createElement('script');
  s.src = '/assets/js/model-load.js';
  (document.head || document.documentElement).appendChild(s);
})();

/* ---- 19. PINS ONLY AT REST (Federico, 2026-12-15). The numbered pins are set on the model in its rest pose, so they
   are drawn only while the model stands in that pose. Out of it the viewer and its window carry .is-moved and the
   pins are not drawn: while the main clip (data-clip) stands anywhere but its end, played or paused, while the page
   says a try or a pose holds the model away (its .is-apart or .is-tried), and while any field of a try (.try .try-v)
   is away from its data-home.
   The pages keep their own .is-apart and .is-tried as they were; this one is checked here, on every command and
   five times a second, whoever moved the model, so a pin is never left floating where its part stood.
   The Reset of a try follows the same test: at rest it stays where it is, same size, dimmed and not clickable
   (disabled), never hidden, so the column keeps its height; away from rest it is on. */
(function () {
  'use strict';
  var EPS = 2e-3;
  /* a Reset the page hides at rest is shown, dimmed (2026-12-15: every column has room for it, page_qc measures the
     worst case) */
  var SHOW_RESET = true;
  function resets(win) {
    return Array.prototype.filter.call(win.querySelectorAll('.mv-parts button'), function (b) {
      return b.textContent.trim() === 'Reset';
    });
  }
  function atRest(viewer, win) {
    var main = viewer.getAttribute('data-clip');
    /* another clip of the file on (a try clip, a pose) is the page's business: it keeps its .is-apart or .is-tried
       while that clip holds the model away from rest (a try clip at its home value can be the rest pose) */
    if (main && viewer.__clip && viewer.animationName === main) {
      var d = viewer.duration;
      if (viewer.getAttribute('data-rest') === 'start' ? !viewer.__clip.idle() || viewer.currentTime > EPS : d > 0 && viewer.currentTime < d - EPS) return false;
    }
    if (viewer.classList.contains('is-apart') || viewer.classList.contains('is-tried')) return false;
    var f = win.querySelectorAll('.try .try-v');
    for (var i = 0; i < f.length; i++) {
      var home = parseFloat(f[i].getAttribute('data-home')), v = parseFloat(f[i].value);
      if (isFinite(home) && isFinite(v) && Math.abs(v - home) > 1e-9) return false;
    }
    return true;
  }
  function watch(viewer) {
    var win = viewer.closest ? viewer.closest('.win') : null;
    if (!win || viewer.__pinRest) return;
    var was = null;
    function check() {
      if (!viewer.loaded) return;
      var rest = atRest(viewer, win);
      if (rest !== was) {
        was = rest;
        if (!rest && viewer.__hs) viewer.__hs.select(-1);
        viewer.classList.toggle('is-moved', !rest);
        win.classList.toggle('is-moved', !rest);
        if (rest) viewer.dispatchEvent(new CustomEvent('hs-refresh'));
      }
      /* Reset: dimmed at rest. A try that is on with the model back at its pose (a chip chosen, a stick let go)
         has its own class on the viewer, so it is not taken for rest here. */
      resets(win).forEach(function (b) {
        if (SHOW_RESET && b.hidden) b.hidden = false;
        if (b.disabled !== rest) b.disabled = rest;
      });
    }
    viewer.__pinRest = { check: check };
    /* a Reset that is on puts the model at rest: the page's own handler goes first (it lets its try go); if the main
       clip still stands away from its rest (paused halfway, or at its end with data-rest="start"), it is put back here,
       so a Reset that is on never does nothing */
    win.addEventListener('click', function (event) {
      var b = event.target && event.target.closest ? event.target.closest('.mv-parts button') : null;
      if (!b || b.textContent.trim() !== 'Reset') return;
      window.requestAnimationFrame(function () {
        var main = viewer.getAttribute('data-clip');
        if (main && viewer.__clip && viewer.animationName === main && !viewer.__clip.playing() && !atRest(viewer, win)) viewer.__clip.assemble();
        check();
      });
    });
    var later = function () { window.requestAnimationFrame(check); };
    ['input', 'change', 'click', 'pointerup', 'keyup', 'stick'].forEach(function (type) {
      win.addEventListener(type, later, true);
    });
    viewer.addEventListener('load', later);
    window.setInterval(function () { if (!document.hidden) check(); }, 200);
    later();
  }
  function start() { Array.prototype.forEach.call(document.querySelectorAll('model-viewer'), watch); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();

/* ---- 20. THE TARGETS OF A FINGER (2026-12-16, main: «bersagli da toccare sul telefono»). On a coarse pointer
   only (the desktop is untouched): slant.css gives each small target a transparent ::after around it, a toolbar
   button and a play 40 px, a pin 36, a small link 36; here each side of it is cut to half the gap to the next target,
   so where two targets are close the distance wins and neither area covers the other. The chips (32 px rows), the
   steps and the controls of a try count as neighbours with their own box. The pins move with the model: theirs are
   computed again at every change of the camera (a circle of at most 18 px, at most half the way to the next pin,
   and never into the area of a fixed target). */
(function () {
  'use strict';
  if (!window.matchMedia || !window.matchMedia('(pointer:coarse)').matches) return;
  var GROW = '.ct, .fig-play, .contacts a, .ghost, .orcid a, .tbar-logo-btn';
  var KEEP = '.mv-part, .surf button, .try-step, .try-wheel, .try-syringe, .try-stick, .clip-range, .try-v, .ptr';
  var PIN = '.hs-pin';
  function want(e) { return e.matches('.ct, .fig-play') ? 40 : 36; }
  function seen(e) {
    var r = e.getBoundingClientRect();
    if (!(r.width > 0 && r.height > 0) || e.closest('[hidden]')) return false;
    var c = window.getComputedStyle(e);
    return c.visibility !== 'hidden' && c.pointerEvents !== 'none' && !e.disabled;
  }
  function boxes(sel) {
    var x = window.scrollX, y = window.scrollY;
    return [].filter.call(document.querySelectorAll(sel), seen).map(function (e) {
      var r = e.getBoundingClientRect();
      return { e: e, l: r.left + x, t: r.top + y, r: r.right + x, b: r.bottom + y };
    });
  }
  var fixed = [];                       /* the areas of the fixed targets, as laid out last */
  function fit() {
    var grow = boxes(GROW), keep = boxes(KEEP), all = grow.concat(keep);
    grow.forEach(function (a) {
      var w = want(a.e), ex = Math.max(0, (w - (a.r - a.l)) / 2), ey = Math.max(0, (w - (a.b - a.t)) / 2);
      if (a.e.matches('.ct')) ex = Math.min(ex, 2);   /* in a row of buttons the width stays the row's pitch */
      a.s = { t: ey, r: ex, b: ey, l: ex };
    });
    keep.forEach(function (a) { a.s = { t: 0, r: 0, b: 0, l: 0 }; });
    grow.forEach(function (a) {
      all.forEach(function (o) {
        if (o === a || o.e.contains(a.e) || a.e.contains(o.e)) return;
        /* would the two areas meet? */
        if (a.l - a.s.l >= o.r + o.s.r || o.l - o.s.l >= a.r + a.s.r || a.t - a.s.t >= o.b + o.s.b || o.t - o.s.t >= a.b + a.s.b) return;
        var gx = Math.max(o.l - a.r, a.l - o.r), gy = Math.max(o.t - a.b, a.t - o.b);
        /* cut along the axis that parts them, at the half of the gap */
        if (gx >= gy) {
          var hx = Math.max(0, gx / 2);
          if (o.l >= a.r) a.s.r = Math.min(a.s.r, hx); else a.s.l = Math.min(a.s.l, hx);
        } else {
          var hy = Math.max(0, gy / 2);
          if (o.t >= a.b) a.s.b = Math.min(a.s.b, hy); else a.s.t = Math.min(a.s.t, hy);
        }
      });
    });
    grow.forEach(function (a) {
      var st = a.e.style;
      st.setProperty('--hit-t', a.s.t.toFixed(2) + 'px');
      st.setProperty('--hit-r', a.s.r.toFixed(2) + 'px');
      st.setProperty('--hit-b', a.s.b.toFixed(2) + 'px');
      st.setProperty('--hit-l', a.s.l.toFixed(2) + 'px');
    });
    fixed = all.map(function (a) { return { l: a.l - a.s.l, t: a.t - a.s.t, r: a.r + a.s.r, b: a.b + a.s.b }; });
    pins();
  }
  function pins() {
    var x = window.scrollX, y = window.scrollY;
    var ps = [].filter.call(document.querySelectorAll(PIN), seen).map(function (e) {
      var r = e.getBoundingClientRect();
      return { e: e, x: (r.left + r.right) / 2 + x, y: (r.top + r.bottom) / 2 + y, h: r.width / 2 };
    });
    ps.forEach(function (p) {
      var R = 18;
      ps.forEach(function (q) { if (q !== p) R = Math.min(R, Math.hypot(q.x - p.x, q.y - p.y) / 2); });
      fixed.forEach(function (f) {
        var dx = Math.max(f.l - p.x, 0, p.x - f.r), dy = Math.max(f.t - p.y, 0, p.y - f.b);
        R = Math.min(R, Math.hypot(dx, dy));
      });
      var g = Math.max(0, R - p.h).toFixed(2) + 'px', st = p.e.style;
      if (st.getPropertyValue('--hit-x') !== g) { st.setProperty('--hit-x', g); st.setProperty('--hit-y', g); }
    });
  }
  /* after the page has settled, not at every frame: a clip that plays changes the page all the time, and a finger
     needs the areas only once it is still (the pins are hidden while a clip plays) */
  var queued = 0, pinQueued = 0;
  function soon() { window.clearTimeout(queued); queued = window.setTimeout(fit, 120); }
  function pinsSoon() { if (!pinQueued) pinQueued = window.setTimeout(function () { pinQueued = 0; pins(); }, 100); }
  function start() {
    soon();
    window.addEventListener('resize', soon);
    window.addEventListener('load', soon);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(soon);
    if (window.ResizeObserver) {
      var ro = new ResizeObserver(soon);
      [].forEach.call(document.querySelectorAll('.win, .figs, .foot, .titlebar, .mv-parts'), function (e) { ro.observe(e); });
    }
    if (window.MutationObserver) {
      /* a chip shown or hidden, a try that adds its rows: the targets move */
      new MutationObserver(soon).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['hidden'] });
    }
    [].forEach.call(document.querySelectorAll('model-viewer'), function (v) {
      v.addEventListener('camera-change', pinsSoon);
      v.addEventListener('load', soon);
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();

/* ---- 21. ONE RESOLUTION, ALWAYS (2026-12-16, Federico: «quando regolo qualcosa con i regolatori è come se tremolasse
   tutto e ci sono dei glitch»). A renderer that lowers its resolution when its frames are late and raises it again when
   the model stops redraws the whole scene at another size at every touch of a regulator: the picture trembles. So the
   scale of model-viewer is held at 1 for good: the resolution, the framing and the shadow never change while something
   moves. Speed is to be found in what is drawn, never here. */
(function () {
  'use strict';
  if (!window.customElements || !window.customElements.whenDefined) return;
  window.customElements.whenDefined('model-viewer').then(function () {
    var V = window.customElements.get('model-viewer');
    try { if (V && 'minimumRenderScale' in V) V.minimumRenderScale = 1; } catch (e) {}
  });
})();
