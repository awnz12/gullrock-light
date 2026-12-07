/* ============================================================================
   GULLROCK LIGHT
   A tiny lighthouse mystery — a point-and-click adventure in one canvas.

   The lamp has gone out on a foggy night and a ship is coming in toward
   the rocks. Wren, the keeper's young helper, must find the brass key,
   fetch lamp oil from the shed, unlock the lamp room, and relight the
   great lamp before the ship reaches the shore.

   Play: click the glowing hotspots. Arrow keys / A, D walk between places.
   Fully offline, static files only. No libraries.
   ========================================================================== */
"use strict";

/* ------------------------------------------------------------------ */
/* Canvas setup                                                        */
/* ------------------------------------------------------------------ */

var canvas = document.getElementById("game");
var ctx = canvas.getContext("2d");

var W = 1280;
var H = 720;

canvas.width = W;
canvas.height = H;

/* ------------------------------------------------------------------ */
/* Small utilities                                                     */
/* ------------------------------------------------------------------ */

function clamp(v, lo, hi) {
  return v < lo ? lo : (v > hi ? hi : v);
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function rand(lo, hi) {
  return lo + Math.random() * (hi - lo);
}

/* A tiny deterministic pseudo-random helper so the painted scenery
   (stars, stones, planks) is stable from frame to frame. */
function hash01(n) {
  var s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

/* Rounded rectangle path. */
function rr(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/* Ellipse helper (older canvas shorthand, kept explicit for clarity). */
function ell(cx, cy, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.closePath();
}

/* Vertical linear gradient between two colours. */
function vgrad(x, y, h, c0, c1) {
  var g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, c0);
  g.addColorStop(1, c1);
  return g;
}

/* Soft radial glow centred on (cx, cy). */
function glow(cx, cy, r, colour, alpha) {
  var g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
  g.addColorStop(0, colour);
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = g;
  ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
  ctx.restore();
}

/* Dashed outline used for hotspot highlights and screenshot mode. */
function outlineRect(x, y, w, h, colour) {
  ctx.save();
  ctx.strokeStyle = colour;
  ctx.lineWidth = 2.5;
  ctx.setLineDash([8, 6]);
  ctx.strokeRect(x, y, w, h);
  ctx.restore();
}

function outlineCircle(cx, cy, r, colour) {
  ctx.save();
  ctx.strokeStyle = colour;
  ctx.lineWidth = 2.5;
  ctx.setLineDash([8, 6]);
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

/* Small floating label above a hotspot while it is hovered. */
function hotspotLabel(text, x, y) {
  ctx.save();
  ctx.font = "bold 17px Georgia, serif";
  var tw = ctx.measureText(text).width;
  var pad = 10;
  var bx = clamp(x - tw / 2 - pad, 8, W - tw - pad * 2 - 8);
  var by = clamp(y - 46, 8, H - 40);
  rr(bx, by, tw + pad * 2, 32, 16);
  ctx.fillStyle = "rgba(12, 30, 48, 0.88)";
  ctx.fill();
  ctx.strokeStyle = "rgba(242, 181, 68, 0.8)";
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = "#ffe9b0";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, bx + tw / 2 + pad, by + 17);
  ctx.restore();
}

/* ------------------------------------------------------------------ */
/* Game state                                                          */
/* ------------------------------------------------------------------ */

var SCENE_ORDER = ["cottage", "yard", "lamproom"];

var SCENE_TITLES = {
  title: "Title",
  cottage: "The Keeper's Cottage",
  yard: "The Yard — Gullrock Island",
  lamproom: "The Lamp Room"
};

var state = {
  scene: "title",
  started: false,
  inventory: [],          /* e.g. ["key", "oil"] */
  selected: null,         /* id of the selected inventory item */
  keyTaken: false,
  noteRead: false,
  oilTaken: false,
  doorUnlocked: false,
  lampFilled: false,
  lampLit: false,
  ending: false,          /* the lamp is lit and the closing lines play */
  ended: false,           /* closing lines finished; next click goes home */
  featherSeen: false,
  gullHintGiven: false,
  hover: null,            /* hotspot currently under the mouse */
  time: 0,                /* seconds since load, drives animation */
  shot: null              /* "?shot=" mode, e.g. "cottage" */
};

/* ------------------------------------------------------------------ */
/* Dialogue system — one line at a time, queued, click to continue     */
/* ------------------------------------------------------------------ */

var dialogueQueue = [];
var dialogueCurrent = "";

var dialogueBar = document.getElementById("dialogueBar");
var dialogueLineEl = document.getElementById("dialogueLine");
var speakerEl = document.getElementById("speakerName");
var nextHintEl = document.getElementById("nextHint");
var sceneLabelEl = document.getElementById("sceneLabel");

function setSpeaker(name) {
  speakerEl.textContent = name;
}

/* Show one line right now, replacing whatever is on screen. */
function say(text, speaker) {
  dialogueQueue.length = 0;
  dialogueCurrent = text;
  dialogueLineEl.textContent = text;
  if (speaker) setSpeaker(speaker);
  refreshNextHint();
}

/* Queue several lines; the first shows immediately. */
function sayMany(lines, speaker) {
  dialogueQueue.length = 0;
  for (var i = 0; i < lines.length; i++) {
    dialogueQueue.push(lines[i]);
  }
  advanceDialogue();
  if (speaker) setSpeaker(speaker);
}

/* Advance to the next queued line, if any. Returns true when a line
   was shown, false when the queue is empty. */
function advanceDialogue() {
  if (dialogueQueue.length > 0) {
    dialogueCurrent = dialogueQueue.shift();
    dialogueLineEl.textContent = dialogueCurrent;
    refreshNextHint();
    return true;
  }
  refreshNextHint();
  return false;
}

function refreshNextHint() {
  if (dialogueQueue.length > 0) {
    nextHintEl.classList.remove("quiet");
    nextHintEl.textContent = "\u25B6";
  } else {
    nextHintEl.classList.add("quiet");
    nextHintEl.textContent = "\u25B6";
  }
}

/* Clicking the dialogue bar steps through queued lines. */
dialogueBar.addEventListener("click", function () {
  if (!advanceDialogue() && state.ended) {
    goTitle();
  }
});

/* ------------------------------------------------------------------ */
/* Inventory                                                           */
/* ------------------------------------------------------------------ */

var ITEMS = {
  key: { name: "Brass Key", draw: drawKeyIcon },
  oil: { name: "Oil Bottle", draw: drawOilIcon }
};

var invSlotsEl = document.getElementById("invSlots");
var invEmptyEl = document.getElementById("invEmpty");

function hasItem(id) {
  return state.inventory.indexOf(id) !== -1;
}

function giveItem(id) {
  if (!hasItem(id)) {
    state.inventory.push(id);
  }
  renderInventory();
}

function renderInventory() {
  /* Clear the strip, then rebuild it from the state. */
  while (invSlotsEl.firstChild) {
    invSlotsEl.removeChild(invSlotsEl.firstChild);
  }
  if (state.inventory.length === 0) {
    invSlotsEl.appendChild(invEmptyEl);
    return;
  }
  for (var i = 0; i < state.inventory.length; i++) {
    (function (itemId) {
      var def = ITEMS[itemId];
      var slot = document.createElement("div");
      slot.className = "inv-slot" + (state.selected === itemId ? " selected" : "");
      slot.title = def.name + " — click to select";

      var icon = document.createElement("canvas");
      icon.width = 64;
      icon.height = 64;
      var ictx = icon.getContext("2d");
      def.draw(ictx, 32, 32, 1);

      var label = document.createElement("span");
      label.textContent = def.name;

      slot.appendChild(icon);
      slot.appendChild(label);
      slot.addEventListener("click", function () {
        state.selected = (state.selected === itemId) ? null : itemId;
        renderInventory();
        if (state.selected) {
          say("Wren hefts the " + def.name + ". It might open — or fill — something.",
              "Wren");
        }
      });
      invSlotsEl.appendChild(slot);
    })(state.inventory[i]);
  }
}

/* Small painted icons for the inventory strip (drawn on mini canvases). */

function drawKeyIcon(c, cx, cy, s) {
  c.save();
  c.translate(cx, cy);
  c.scale(s, s);
  c.lineCap = "round";
  /* Bow of the key. */
  c.strokeStyle = "#8a6a2f";
  c.lineWidth = 5;
  c.beginPath();
  c.arc(-9, 0, 9, 0, Math.PI * 2);
  c.stroke();
  c.fillStyle = "#f2c14e";
  c.beginPath();
  c.arc(-9, 0, 6, 0, Math.PI * 2);
  c.fill();
  /* Shaft and teeth. */
  c.strokeStyle = "#c99a3a";
  c.lineWidth = 6;
  c.beginPath();
  c.moveTo(0, 0);
  c.lineTo(24, 0);
  c.stroke();
  c.beginPath();
  c.moveTo(18, 0);
  c.lineTo(18, 8);
  c.moveTo(23, 0);
  c.lineTo(23, 8);
  c.stroke();
  c.restore();
}

function drawOilIcon(c, cx, cy, s) {
  c.save();
  c.translate(cx, cy);
  c.scale(s, s);
  /* Bottle body. */
  c.fillStyle = "#3f6b4f";
  rr2(c, -11, -8, 22, 30, 7);
  c.fill();
  c.fillStyle = "#5d8a6d";
  rr2(c, -8, -4, 16, 22, 5);
  c.fill();
  /* Neck and cork. */
  c.fillStyle = "#2e4d38";
  c.fillRect(-5, -16, 10, 10);
  c.fillStyle = "#c9a86a";
  c.fillRect(-6, -22, 12, 7);
  /* Oil glint. */
  c.fillStyle = "rgba(255, 233, 176, 0.85)";
  c.fillRect(-7, -2, 3, 16);
  c.restore();
}

/* Rounded-rect helper that works on any 2D context (for icons). */
function rr2(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}

/* ------------------------------------------------------------------ */
/* Scene flow and the puzzle chain                                     */
/* ------------------------------------------------------------------ */

var SCENE_ENTRY_LINES = {
  cottage: [
    "The cottage is warm, but the keeper is out — and the lamp is dark.",
    "Wren: The lamp went out at dusk. A ship is coming in through the fog. I have to fix this."
  ],
  yard: [
    "Cold fog rolls over the yard. The lighthouse stands dark above the rocks.",
    "Wren: The oil shed should still have a bottle. And the gull looks like it saw something."
  ],
  lamproom: [
    "The lamp room smells of cold iron and old oil. The great lamp sits dark in its glass.",
    "Wren: There it is. If I can fill it and strike a light, the beam will sweep the sea again."
  ]
};

function setScene(name) {
  state.scene = name;
  state.hover = null;
  sceneLabelEl.textContent = SCENE_TITLES[name] || name;
  if (name !== "title") {
    sayMany(SCENE_ENTRY_LINES[name], "Wren");
  }
  updateCursor();
}

function goTitle() {
  state.scene = "title";
  state.started = false;
  state.inventory = [];
  state.selected = null;
  state.keyTaken = false;
  state.noteRead = false;
  state.oilTaken = false;
  state.doorUnlocked = false;
  state.lampFilled = false;
  state.lampLit = false;
  state.ending = false;
  state.ended = false;
  state.featherSeen = false;
  state.gullHintGiven = false;
  renderInventory();
  sceneLabelEl.textContent = SCENE_TITLES.title;
  setSpeaker("Wren");
  say("The lamp has gone out\u2026 and a ship is coming in through the fog.",
      "Wren");
}

function beginGame() {
  state.started = true;
  setScene("cottage");
}

/* Walk to a neighbouring scene with the arrow keys / A, D.
   The lamp room is only reachable through its locked door. */
function walk(dir) {
  if (state.scene === "title" || state.ending || state.ended) return;
  var idx = SCENE_ORDER.indexOf(state.scene);
  if (idx === -1) return;
  var next = idx + dir;
  if (next < 0 || next >= SCENE_ORDER.length) {
    say("Wren: Nothing that way but fog and rocks.", "Wren");
    return;
  }
  var target = SCENE_ORDER[next];
  if (target === "lamproom" && !state.doorUnlocked) {
    say("Wren: The lamp-room door is locked. The brass key must be somewhere in the cottage.",
        "Wren");
    return;
  }
  setScene(target);
}

/* ------------------------------------------------------------------ */
/* Puzzle actions — each hotspot calls one of these                     */
/* ------------------------------------------------------------------ */

function actTakeKey() {
  if (state.keyTaken) {
    say("Wren: The brass key is already in my satchel. It fits the lamp-room door, I hope.",
        "Wren");
    return;
  }
  state.keyTaken = true;
  giveItem("key");
  sayMany([
    "Wren: The brass key! Heavy, warm from the fire. This opens the lamp-room door.",
    "Wren: First the key, then oil. The shed outside should still have a bottle."
  ], "Wren");
}

function actReadNote() {
  state.noteRead = true;
  sayMany([
    "Keeper's note: \u201CLamp lit at dusk, burning true. Something snuffed it out after dark. Check the lamp room. Mind the gull.\u201D",
    "Wren: Snuffed out? On a calm night? And what does the gull have to do with it?"
  ], "Keeper's note");
}

function actFireplace() {
  sayMany([
    "The fire pops and sighs. A kettle ticks as it cools.",
    "Wren: The keeper left in a hurry — his coat is gone, but his supper is still warm."
  ], "Wren");
}

function actFeatherCottage() {
  state.featherSeen = true;
  sayMany([
    "A pale gull feather lies by the door, as if something was chased through here.",
    "Wren: A feather\u2026 inside the cottage? The gull never comes indoors. Unless it was chased."
  ], "Wren");
}

function actShelf() {
  sayMany([
    "Spare wicks, a tin of matches, and a jar of polished sea-glass.",
    "Wren: The matches are damp. No good — the lamp needs oil first, then a proper flame."
  ], "Wren");
}

function actTakeOil() {
  if (state.oilTaken) {
    say("Wren: The shed is empty now — I already have the oil bottle.", "Wren");
    return;
  }
  state.oilTaken = true;
  giveItem("oil");
  sayMany([
    "Wren: An oil bottle, still half full! Careful, careful — not a drop spilled.",
    "Wren: Now the lamp-room door. The brass key should open it."
  ], "Wren");
}

function actGull() {
  state.gullHintGiven = true;
  sayMany([
    "The gull hops, fluffs its feathers, and squawks at the lighthouse door — twice.",
    "Wren: You saw something up there, didn't you? Something small, quick\u2026 with paws?"
  ], "Wren");
}

function actShedDoor() {
  if (!state.oilTaken) {
    actTakeOil();
  } else {
    say("Wren: Just cobwebs and an empty hook where the bottle hung.", "Wren");
  }
}

function actCottageWall() {
  sayMany([
    "The cottage wall is whitewashed stone, warm lamplight glowing in the window.",
    "Wren: Home. The keeper built this place stone by stone, and the light kept it safe."
  ], "Wren");
}

function actPath() {
  say("Wren: The path winds down to the cottage — and up to the lighthouse door.", "Wren");
}

function actLampDoor() {
  if (state.doorUnlocked) {
    setScene("lamproom");
    return;
  }
  if (hasItem("key")) {
    state.doorUnlocked = true;
    sayMany([
      "Wren: The brass key turns with a satisfying clunk. The lamp-room door swings open!",
      "Wren: Up the spiral stairs. The lamp is waiting."
    ], "Wren");
    /* Give the player a beat, then let them walk in. */
    setTimeout(function () {
      if (state.scene === "yard" && state.doorUnlocked && !state.ending) {
        setScene("lamproom");
      }
    }, 2600);
    return;
  }
  sayMany([
    "The lighthouse door is locked fast. A brass keyhole glints in the dark.",
    "Wren: Locked. The key must be inside the cottage — the keeper always kept it on the table."
  ], "Wren");
}

function actLamp() {
  if (state.lampLit) {
    say("Wren: The lamp burns bright and steady. The beam is sweeping the sea.", "Wren");
    return;
  }
  if (!state.lampFilled) {
    if (hasItem("oil")) {
      state.lampFilled = true;
      sayMany([
        "Wren: Careful\u2026 there. The oil glugs into the lamp's reservoir until it is full.",
        "Wren: Filled! Now — click the lamp once more to strike the light."
      ], "Wren");
    } else {
      sayMany([
        "The great lamp is bone dry. Its reservoir gapes, empty.",
        "Wren: No oil, no light. There must be a bottle in the oil shed outside."
      ], "Wren");
    }
    return;
  }
  /* Filled but unlit: strike the light and play the ending. */
  lightTheLamp();
}

function actCabinet() {
  if (state.lampLit) {
    say("Wren: Spare wicks and clean rags. The lamp will burn all night now.", "Wren");
    return;
  }
  sayMany([
    "The cabinet holds spare wicks, a polishing cloth, and a lens brush.",
    "Wren: Everything a keeper needs — except oil. That is in the shed, if the gull lets me past."
  ], "Wren");
}

function actWindow() {
  if (state.lampLit) {
    say("Wren: Out there, the ship is turning away from the rocks. Safe.", "Wren");
    return;
  }
  sayMany([
    "Through the glass: fog, black water — and the faint shape of a ship, drawing closer.",
    "Wren: That ship is counting on this light. I have to hurry."
  ], "Wren");
}

function actFeatherLampRoom() {
  if (state.lampLit) {
    sayMany([
      "By the lamp: a pale gull feather — and beside it, a small muddy paw print.",
      "Wren: So that was it. The keeper's cat chased the gull clean up the tower and knocked the lamp out."
    ], "Wren");
    return;
  }
  sayMany([
    "A pale feather lies on the iron floor, next to a small muddy paw print.",
    "Wren: A feather and a paw print, right by the lamp. Something chased the gull up here."
  ], "Wren");
}

function actStairsDown() {
  setScene("yard");
}

function actTitleBegin() {
  beginGame();
}

function actTitleLighthouse() {
  say("A light that does not shine is only a tower. Somebody has to climb it tonight.",
      "Narrator");
}

function actTitleSea() {
  say("Somewhere in the fog, a ship is steering by a light that is not there.",
      "Narrator");
}

/* The ending: the beam sweeps out, the ship turns away, and the
   mystery resolves — the keeper's cat chased the gull into the lamp. */
function lightTheLamp() {
  state.lampLit = true;
  state.ending = true;
  setSpeaker("Wren");
  sayMany([
    "Wren: Strike — hold — there! The wick catches! The great lamp flares alive!",
    "The beam sweeps out across the fog, gold and wide, and finds the ship.",
    "The ship's silhouette turns, slow and safe, away from the rocks.",
    "Wren: By the lamp — a gull feather, and a small muddy paw print. The cat chased the gull up the tower and knocked the lamp out!",
    "Wren: Mystery solved. The light is burning, the ship is safe, and the gull can scold the cat all it likes.",
    "The End — thanks for playing."
  ], "Wren");
  /* After the last line is read, one more click returns to the title. */
  var check = setInterval(function () {
    if (dialogueQueue.length === 0 && state.ending && state.scene === "lamproom") {
      state.ended = true;
      clearInterval(check);
    }
  }, 400);
}

/* ------------------------------------------------------------------ */
/* Hotspots — at least three per scene, each with its own action       */
/* ------------------------------------------------------------------ */

/* A hotspot: { id, x, y, w, h } rectangle or { id, cx, cy, r } circle,
   plus label and act(). Coordinates are in canvas space (1280x720). */

function hotspotRect(id, x, y, w, h, label, act) {
  return { id: id, kind: "rect", x: x, y: y, w: w, h: h, label: label, act: act };
}

function hotspotCircle(id, cx, cy, r, label, act) {
  return { id: id, kind: "circle", cx: cx, cy: cy, r: r, label: label, act: act };
}

var HOTSPOTS = {
  title: [
    hotspotRect("begin", 490, 470, 300, 72, "Click to begin", actTitleBegin),
    hotspotCircle("lighthouse", 640, 300, 110, "The dark lighthouse", actTitleLighthouse),
    hotspotCircle("sea", 180, 620, 90, "The foggy sea", actTitleSea),
    hotspotCircle("stars", 1060, 130, 70, "The cold stars", function () {
      say("The stars are bright, but they are no lighthouse.", "Narrator");
    })
  ],
  cottage: [
    hotspotRect("table-key", 480, 470, 220, 110, "The table — brass key", actTakeKey),
    hotspotRect("note", 790, 300, 130, 110, "The keeper's note", actReadNote),
    hotspotRect("fireplace", 120, 380, 170, 210, "The fireplace", actFireplace),
    hotspotRect("shelf", 950, 180, 190, 120, "The shelf", actShelf),
    hotspotCircle("feather", 700, 640, 42, "A pale feather", actFeatherCottage),
    hotspotRect("door", 1080, 250, 130, 330, "Door to the yard", function () { setScene("yard"); })
  ],
  yard: [
    hotspotRect("shed", 120, 380, 190, 200, "The oil shed", actShedDoor),
    hotspotCircle("gull", 620, 365, 72, "The gull on its post", actGull),
    hotspotRect("lamp-door", 900, 300, 150, 280, "The lighthouse door", actLampDoor),
    hotspotRect("path", 430, 600, 330, 90, "The path to the cottage", function () { setScene("cottage"); }),
    hotspotRect("cottage-wall", 150, 180, 220, 170, "The cottage wall", actCottageWall)
  ],
  lamproom: [
    hotspotCircle("lamp", 640, 300, 120, "The great lamp", actLamp),
    hotspotRect("cabinet", 150, 330, 140, 240, "The cabinet", actCabinet),
    hotspotRect("window", 1020, 180, 180, 200, "The window over the sea", actWindow),
    hotspotCircle("feather", 830, 600, 46, "Feather and paw print", actFeatherLampRoom),
    hotspotRect("stairs", 380, 560, 160, 110, "Stairs down", actStairsDown)
  ]
};

function hotspotsForScene(name) {
  return HOTSPOTS[name] || [];
}

function hitTest(hs, px, py) {
  if (hs.kind === "rect") {
    return px >= hs.x && px <= hs.x + hs.w && py >= hs.y && py <= hs.y + hs.h;
  }
  var dx = px - hs.cx;
  var dy = py - hs.cy;
  return dx * dx + dy * dy <= hs.r * hs.r;
}

function hotspotAt(px, py) {
  var list = hotspotsForScene(state.scene);
  for (var i = list.length - 1; i >= 0; i--) {
    if (hitTest(list[i], px, py)) return list[i];
  }
  return null;
}

/* ------------------------------------------------------------------ */
/* Input — mouse clicks, hover, and keyboard walking                   */
/* ------------------------------------------------------------------ */

function canvasPos(evt) {
  var rect = canvas.getBoundingClientRect();
  return {
    x: (evt.clientX - rect.left) * (W / rect.width),
    y: (evt.clientY - rect.top) * (H / rect.height)
  };
}

function updateCursor() {
  canvas.classList.toggle("hot", !!state.hover);
}

canvas.addEventListener("mousemove", function (evt) {
  var p = canvasPos(evt);
  state.hover = hotspotAt(p.x, p.y);
  updateCursor();
});

canvas.addEventListener("mouseleave", function () {
  state.hover = null;
  updateCursor();
});

canvas.addEventListener("click", function (evt) {
  var p = canvasPos(evt);

  /* After the ending, a click anywhere goes back to the title. */
  if (state.ended) {
    goTitle();
    return;
  }

  var hs = hotspotAt(p.x, p.y);
  if (hs) {
    hs.act();
    return;
  }

  /* Clicking empty scenery: a gentle nudge, never a dead end. */
  if (state.scene === "title") {
    beginGame();
  } else if (dialogueQueue.length > 0) {
    advanceDialogue();
  } else {
    say("Wren: Nothing here but paint and fog. The glowing spots are where things happen.",
        "Wren");
  }
});

document.addEventListener("keydown", function (evt) {
  if (evt.key === "ArrowRight" || evt.key === "d" || evt.key === "D") {
    walk(1);
  } else if (evt.key === "ArrowLeft" || evt.key === "a" || evt.key === "A") {
    walk(-1);
  } else if (evt.key === "Enter" && state.scene === "title") {
    beginGame();
  }
});

/* ------------------------------------------------------------------ */
/* Painted scenery helpers                                             */
/* ------------------------------------------------------------------ */

/* Night sky with a soft moon-glow and twinkling stars. */
function drawNightSky(t, horizonY) {
  ctx.fillStyle = vgrad(0, 0, horizonY, "#0b1c33", "#274b6d");
  ctx.fillRect(0, 0, W, horizonY);

  /* Moon. */
  glow(1080, 110, 130, "#ffe9b0", 0.5);
  ctx.fillStyle = "#f7e8bd";
  ell(1080, 110, 46, 46);
  ctx.fill();
  ctx.fillStyle = "rgba(210, 190, 140, 0.6)";
  ell(1065, 100, 10, 8);
  ctx.fill();
  ell(1095, 122, 7, 6);
  ctx.fill();

  /* Stars, twinkling gently with time. */
  for (var i = 0; i < 90; i++) {
    var sx = hash01(i * 3.7) * W;
    var sy = hash01(i * 9.1) * (horizonY - 60);
    var tw = 0.45 + 0.45 * Math.sin(t * 1.6 + i * 1.3);
    var sr = 0.8 + hash01(i * 5.3) * 1.7;
    ctx.save();
    ctx.globalAlpha = clamp(tw, 0.15, 1);
    ctx.fillStyle = "#fff6d8";
    ell(sx, sy, sr, sr);
    ctx.fill();
    ctx.restore();
  }
}

/* A band of dark sea with slow, painted wave strokes. */
function drawSea(y0, y1, t) {
  ctx.fillStyle = vgrad(0, y0, y1 - y0, "#1d4258", "#0d2436");
  ctx.fillRect(0, y0, W, y1 - y0);
  ctx.strokeStyle = "rgba(190, 220, 235, 0.28)";
  ctx.lineWidth = 2;
  for (var i = 0; i < 14; i++) {
    var wy = y0 + 14 + i * ((y1 - y0 - 20) / 14);
    var phase = Math.sin(t * 0.7 + i * 1.7) * 12;
    ctx.beginPath();
    for (var x = -20; x <= W + 20; x += 40) {
      var yy = wy + Math.sin((x + phase * 10 + i * 90) * 0.02) * 3;
      if (x === -20) ctx.moveTo(x, yy);
      else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
}

/* A distant ship silhouette, drifting slowly toward the rocks. */
function drawShip(cx, cy, scale, t) {
  ctx.save();
  ctx.translate(cx, cy + Math.sin(t * 0.9) * 2);
  ctx.scale(scale, scale);
  ctx.fillStyle = "#0a141f";
  /* Hull. */
  ctx.beginPath();
  ctx.moveTo(-70, 0);
  ctx.lineTo(70, 0);
  ctx.lineTo(52, 22);
  ctx.lineTo(-52, 22);
  ctx.closePath();
  ctx.fill();
  /* Two masts and sails. */
  ctx.fillRect(-34, -58, 5, 60);
  ctx.fillRect(24, -48, 5, 50);
  ctx.fillStyle = "rgba(10, 20, 31, 0.92)";
  ctx.beginPath();
  ctx.moveTo(-29, -56);
  ctx.lineTo(-4, -56);
  ctx.lineTo(-4, -8);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(29, -46);
  ctx.lineTo(52, -46);
  ctx.lineTo(52, -6);
  ctx.closePath();
  ctx.fill();
  /* A tiny worried lantern at the bow. */
  glow(58, -6, 16, "#ffd97a", 0.8);
  ctx.restore();
}

/* Rocky ground with painted stones and grass tufts. */
function drawGround(y0, colourTop, colourBottom) {
  ctx.fillStyle = vgrad(0, y0, H - y0, colourTop, colourBottom);
  ctx.fillRect(0, y0, W, H - y0);
  ctx.fillStyle = "rgba(0,0,0,0.18)";
  for (var i = 0; i < 40; i++) {
    var sx = hash01(i * 7.7) * W;
    var sy = y0 + hash01(i * 4.3) * (H - y0 - 20);
    ell(sx, sy, 8 + hash01(i * 2.9) * 16, 4 + hash01(i * 6.1) * 6);
    ctx.fill();
  }
  /* Grass tufts. */
  ctx.strokeStyle = "#5d7d4f";
  ctx.lineWidth = 2;
  for (var j = 0; j < 26; j++) {
    var gx = hash01(j * 11.3) * W;
    var gy = y0 + 8 + hash01(j * 3.1) * (H - y0 - 16);
    ctx.beginPath();
    ctx.moveTo(gx, gy);
    ctx.lineTo(gx - 4, gy - 10);
    ctx.moveTo(gx, gy);
    ctx.lineTo(gx, gy - 12);
    ctx.moveTo(gx, gy);
    ctx.lineTo(gx + 4, gy - 10);
    ctx.stroke();
  }
}

/* The lighthouse tower — stone, striped, with a gallery and lamp room. */
function drawLighthouse(x, baseY, topY, scale, lampOn, t) {
  var h = baseY - topY;
  var bw = 110 * scale;   /* width at the base */
  var tw = 64 * scale;    /* width at the top */

  ctx.save();

  /* Tower body: gentle taper, painted stone bands. */
  ctx.beginPath();
  ctx.moveTo(x - bw / 2, baseY);
  ctx.lineTo(x - tw / 2, topY);
  ctx.lineTo(x + tw / 2, topY);
  ctx.lineTo(x + bw / 2, baseY);
  ctx.closePath();
  ctx.fillStyle = vgrad(x, topY, h, "#e8ddc4", "#c9b48d");
  ctx.fill();

  /* Painted bands. */
  var bands = ["#b4552d", "#e8ddc4", "#33526e", "#e8ddc4"];
  for (var i = 0; i < 4; i++) {
    var by0 = topY + (h * i) / 4;
    var by1 = topY + (h * (i + 1)) / 4;
    var w0 = lerp(tw, bw, i / 4);
    var w1 = lerp(tw, bw, (i + 1) / 4);
    ctx.beginPath();
    ctx.moveTo(x - w0 / 2, by0);
    ctx.lineTo(x + w0 / 2, by0);
    ctx.lineTo(x + w1 / 2, by1);
    ctx.lineTo(x - w1 / 2, by1);
    ctx.closePath();
    ctx.fillStyle = bands[i];
    ctx.globalAlpha = 0.92;
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  /* Stone seams. */
  ctx.strokeStyle = "rgba(60, 40, 20, 0.25)";
  ctx.lineWidth = 1.5;
  for (var s = 0; s < 8; s++) {
    var sy = topY + (h * (s + 0.5)) / 8;
    var sw = lerp(tw, bw, (s + 0.5) / 8);
    ctx.beginPath();
    ctx.moveTo(x - sw / 2 + 4, sy);
    ctx.lineTo(x + sw / 2 - 4, sy);
    ctx.stroke();
  }

  /* Gallery rail and lamp room. */
  ctx.fillStyle = "#2c2c34";
  ctx.fillRect(x - tw / 2 - 14 * scale, topY - 16 * scale, tw + 28 * scale, 10 * scale);
  ctx.fillStyle = "#3a3a44";
  rr(x - 34 * scale, topY - 62 * scale, 68 * scale, 48 * scale, 8);
  ctx.fill();
  ctx.fillStyle = lampOn ? "#ffe9a8" : "#22303c";
  rr(x - 26 * scale, topY - 54 * scale, 52 * scale, 34 * scale, 6);
  ctx.fill();
  if (lampOn) {
    glow(x, topY - 37 * scale, 90 * scale, "#ffd97a", 0.9);
  }

  /* Roof cap. */
  ctx.fillStyle = "#8a2f22";
  ctx.beginPath();
  ctx.moveTo(x - 40 * scale, topY - 60 * scale);
  ctx.lineTo(x, topY - 92 * scale);
  ctx.lineTo(x + 40 * scale, topY - 60 * scale);
  ctx.closePath();
  ctx.fill();

  /* Door at the base. */
  ctx.fillStyle = "#4a3220";
  rr(x - 20 * scale, baseY - 64 * scale, 40 * scale, 64 * scale, 18 * scale);
  ctx.fill();
  ctx.fillStyle = "#f2c14e";
  ell(x + 12 * scale, baseY - 32 * scale, 3.5, 3.5);
  ctx.fill();

  ctx.restore();
}

/* Wren — the keeper's young helper: teal coat, cap, and a red scarf.
   Drawn at (x, y) = feet position, facing left or right. */
function drawWren(x, y, scale, faceRight, t) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(faceRight ? scale : -scale, scale);

  var bob = Math.sin(t * 2.2) * 1.5;

  /* Shadow. */
  ctx.fillStyle = "rgba(0,0,0,0.28)";
  ell(0, 2, 34, 8);
  ctx.fill();

  /* Legs and boots. */
  ctx.strokeStyle = "#2e2a26";
  ctx.lineWidth = 9;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-8, -52 + bob);
  ctx.lineTo(-12, -6);
  ctx.moveTo(8, -52 + bob);
  ctx.lineTo(12, -6);
  ctx.stroke();
  ctx.fillStyle = "#4a3220";
  ell(-13, -4, 10, 6);
  ctx.fill();
  ell(13, -4, 10, 6);
  ctx.fill();

  /* Teal coat. */
  ctx.fillStyle = "#2f6f6a";
  ctx.beginPath();
  ctx.moveTo(-22, -58 + bob);
  ctx.quadraticCurveTo(-26, -96 + bob, -16, -104 + bob);
  ctx.lineTo(16, -104 + bob);
  ctx.quadraticCurveTo(26, -96 + bob, 22, -58 + bob);
  ctx.quadraticCurveTo(0, -50 + bob, -22, -58 + bob);
  ctx.closePath();
  ctx.fill();
  /* Coat buttons and belt. */
  ctx.fillStyle = "#f2c14e";
  ell(0, -88 + bob, 3, 3);
  ctx.fill();
  ell(0, -74 + bob, 3, 3);
  ctx.fill();
  ctx.fillStyle = "#7a4a22";
  ctx.fillRect(-22, -64 + bob, 44, 6);

  /* Arm pointing forward (toward the mystery). */
  ctx.strokeStyle = "#2f6f6a";
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(14, -96 + bob);
  ctx.lineTo(34, -82 + bob);
  ctx.stroke();
  ctx.fillStyle = "#e8b98a";
  ell(36, -81 + bob, 6, 6);
  ctx.fill();

  /* Head. */
  ctx.fillStyle = "#f2c9a0";
  ell(0, -122 + bob, 17, 18);
  ctx.fill();

  /* Cap with a brim. */
  ctx.fillStyle = "#33526e";
  ctx.beginPath();
  ctx.arc(0, -126 + bob, 18, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(-18, -128 + bob, 36, 5);
  ctx.fillStyle = "#24394e";
  ell(10, -130 + bob, 14, 3);
  ctx.fill();

  /* Scarf, fluttering. */
  ctx.strokeStyle = "#b3402e";
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(-14, -106 + bob);
  ctx.quadraticCurveTo(-26, -100 + bob + Math.sin(t * 3) * 3, -34, -92 + bob);
  ctx.stroke();
  ctx.fillStyle = "#b3402e";
  ctx.fillRect(-16, -110 + bob, 32, 7);

  /* Eye and smile. */
  ctx.fillStyle = "#2b2620";
  ell(7, -124 + bob, 2.4, 3);
  ctx.fill();
  ctx.strokeStyle = "#8a5a30";
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(4, -114 + bob, 5, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();

  ctx.restore();
}

/* A perky gull on a post, bobbing and looking about. */
function drawGull(x, y, scale, t) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  /* Post. */
  ctx.fillStyle = "#5a4632";
  ctx.fillRect(-7, 0, 14, 90);
  ctx.fillStyle = "#7a5c40";
  ctx.fillRect(-11, -6, 22, 8);

  var bob = Math.sin(t * 2.6) * 2;
  var look = Math.sin(t * 0.8) * 6;

  /* Body. */
  ctx.fillStyle = "#f4f1e8";
  ell(0, -26 + bob, 22, 16);
  ctx.fill();
  /* Wing. */
  ctx.fillStyle = "#c9cdd2";
  ell(-4, -26 + bob, 14, 8);
  ctx.fill();
  /* Head and beak. */
  ctx.fillStyle = "#f4f1e8";
  ell(16 + look * 0.3, -42 + bob, 11, 10);
  ctx.fill();
  ctx.fillStyle = "#e8a13c";
  ctx.beginPath();
  ctx.moveTo(25, -44 + bob);
  ctx.lineTo(36, -40 + bob);
  ctx.lineTo(25, -38 + bob);
  ctx.closePath();
  ctx.fill();
  /* Eye. */
  ctx.fillStyle = "#22201c";
  ell(19, -44 + bob, 2.2, 2.6);
  ctx.fill();
  /* Tail. */
  ctx.fillStyle = "#c9cdd2";
  ctx.beginPath();
  ctx.moveTo(-18, -28 + bob);
  ctx.lineTo(-32, -20 + bob);
  ctx.lineTo(-18, -20 + bob);
  ctx.closePath();
  ctx.fill();
  /* Feet. */
  ctx.strokeStyle = "#e8a13c";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-6, -12 + bob);
  ctx.lineTo(-6, -4);
  ctx.moveTo(6, -12 + bob);
  ctx.lineTo(6, -4);
  ctx.stroke();

  ctx.restore();
}

/* ------------------------------------------------------------------ */
/* Scene: title                                                        */
/* ------------------------------------------------------------------ */

function drawTitle(t) {
  drawNightSky(t, 560);

  /* Sea and rocks at the bottom. */
  drawSea(560, 720, t);
  ctx.fillStyle = "#3a3f45";
  ctx.beginPath();
  ctx.moveTo(0, 720);
  ctx.lineTo(0, 640);
  ctx.quadraticCurveTo(220, 580, 430, 650);
  ctx.quadraticCurveTo(640, 700, 900, 640);
  ctx.quadraticCurveTo(1120, 590, 1280, 650);
  ctx.lineTo(1280, 720);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#4c5258";
  ctx.beginPath();
  ctx.moveTo(0, 720);
  ctx.lineTo(0, 680);
  ctx.quadraticCurveTo(300, 640, 620, 690);
  ctx.quadraticCurveTo(950, 720, 1280, 680);
  ctx.lineTo(1280, 720);
  ctx.closePath();
  ctx.fill();

  /* The lighthouse, dark and waiting. */
  drawLighthouse(640, 640, 220, 1.05, false, t);

  /* The ship out in the fog. */
  drawShip(200, 600, 0.9, t);
  ctx.save();
  ctx.globalAlpha = 0.35;
  ctx.fillStyle = "#cfe0ea";
  ctx.fillRect(60, 560, 300, 40);
  ctx.restore();

  /* Wren on the rocks, looking up at the dark lamp. */
  drawWren(880, 668, 1.0, false, t);

  /* Big painted title. */
  ctx.save();
  ctx.textAlign = "center";
  ctx.fillStyle = "rgba(12, 30, 48, 0.55)";
  rr(330, 96, 620, 118, 20);
  ctx.fill();
  ctx.fillStyle = "#ffd97a";
  ctx.font = "bold 64px Georgia, serif";
  ctx.fillText("GULLROCK LIGHT", 640, 158);
  ctx.fillStyle = "#e8f0f4";
  ctx.font = "italic 22px Georgia, serif";
  ctx.fillText("a tiny lighthouse mystery", 640, 192);
  ctx.restore();

  /* Begin button. */
  var pulse = 0.75 + 0.25 * Math.sin(t * 2.4);
  ctx.save();
  ctx.globalAlpha = pulse;
  rr(490, 470, 300, 72, 36);
  ctx.fillStyle = "#f2b544";
  ctx.fill();
  ctx.strokeStyle = "#7a4a22";
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.globalAlpha = 1;
  ctx.fillStyle = "#2b2620";
  ctx.font = "bold 28px Georgia, serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("Click to begin", 640, 507);
  ctx.restore();

  /* Small credit line. */
  ctx.save();
  ctx.fillStyle = "rgba(232, 240, 244, 0.75)";
  ctx.font = "15px Georgia, serif";
  ctx.textAlign = "center";
  ctx.fillText("Click the glowing spots to explore — the lamp must burn again tonight.",
      640, 700);
  ctx.restore();
}

/* ------------------------------------------------------------------ */
/* Scene: the keeper's cottage                                         */
/* ------------------------------------------------------------------ */

function drawCottage(t) {
  /* Walls and floor. */
  ctx.fillStyle = vgrad(0, 0, 560, "#e8d9b5", "#cbb287");
  ctx.fillRect(0, 0, W, 560);
  ctx.fillStyle = "#8a6a44";
  ctx.fillRect(0, 548, W, 12);
  ctx.fillStyle = vgrad(0, 560, 160, "#9a6f3f", "#6d4a28");
  ctx.fillRect(0, 560, W, 160);

  /* Wooden beams. */
  ctx.fillStyle = "#6d4a28";
  ctx.fillRect(0, 96, W, 14);
  ctx.fillRect(420, 0, 16, 560);
  ctx.fillRect(860, 0, 16, 560);

  /* Round window with the foggy night outside. */
  ctx.save();
  ctx.fillStyle = "#16324a";
  ell(640, 170, 74, 74);
  ctx.fill();
  ctx.fillStyle = "#274b6d";
  ell(640, 170, 62, 62);
  ctx.fill();
  ctx.fillStyle = "#f7e8bd";
  ell(618, 148, 14, 14);
  ctx.fill();
  ctx.strokeStyle = "#6d4a28";
  ctx.lineWidth = 10;
  ell(640, 170, 74, 74);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(640, 96);
  ctx.lineTo(640, 244);
  ctx.moveTo(566, 170);
  ctx.lineTo(714, 170);
  ctx.stroke();
  ctx.restore();

  /* Fireplace with a flickering fire. */
  var flick = 0.75 + 0.25 * Math.sin(t * 9) * Math.sin(t * 5.3);
  ctx.fillStyle = "#7a7d84";
  rr(96, 380, 220, 200, 8);
  ctx.fill();
  ctx.fillStyle = "#3a3230";
  rr(140, 430, 132, 130, 6);
  ctx.fill();
  glow(206, 520, 90, "#ff9a3c", 0.5 * flick);
  ctx.fillStyle = "#e86a1e";
  ctx.beginPath();
  ctx.moveTo(176, 548);
  ctx.quadraticCurveTo(176, 500 + 8 * flick, 206, 470 - 14 * flick);
  ctx.quadraticCurveTo(236, 500 + 8 * flick, 236, 548);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#ffd97a";
  ctx.beginPath();
  ctx.moveTo(188, 548);
  ctx.quadraticCurveTo(190, 516, 206, 496 - 10 * flick);
  ctx.quadraticCurveTo(222, 516, 224, 548);
  ctx.closePath();
  ctx.fill();
  /* Mantel with a kettle and a candle. */
  ctx.fillStyle = "#5a4632";
  ctx.fillRect(88, 366, 236, 16);
  ctx.fillStyle = "#3a3a44";
  ell(150, 356, 16, 12);
  ctx.fill();
  ctx.fillStyle = "#f7e8bd";
  ctx.fillRect(268, 336, 8, 30);
  glow(272, 332, 26, "#ffd97a", 0.7);

  /* Table with the brass key (until taken) and a mug. */
  ctx.fillStyle = "#6d4a28";
  ctx.fillRect(470, 500, 240, 16);
  ctx.fillRect(490, 516, 14, 60);
  ctx.fillRect(676, 516, 14, 60);
  ctx.fillStyle = "#8a6a44";
  ctx.fillRect(462, 492, 256, 12);
  if (!state.keyTaken) {
    ctx.save();
    ctx.translate(560, 482);
    ctx.rotate(-0.25);
    drawKeyIcon(ctx, 0, 0, 1.4);
    ctx.restore();
    glow(560, 482, 46, "#ffd97a", 0.35 + 0.2 * Math.sin(t * 2));
  }
  ctx.fillStyle = "#33526e";
  ell(650, 480, 18, 14);
  ctx.fill();
  ctx.fillStyle = "#2a4258";
  ctx.fillRect(664, 472, 12, 14);

  /* Shelf with the keeper's note, jars and books. */
  ctx.fillStyle = "#6d4a28";
  ctx.fillRect(940, 300, 220, 12);
  ctx.fillStyle = "#f6ead2";
  ctx.save();
  ctx.translate(990, 272);
  ctx.rotate(-0.06);
  ctx.fillRect(-28, -20, 56, 40);
  ctx.strokeStyle = "#8a6f45";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(-28, -20, 56, 40);
  ctx.fillStyle = "#2b2620";
  ctx.font = "11px Georgia, serif";
  ctx.fillText("Lamp lit", -22, -4);
  ctx.fillText("at dusk.", -22, 12);
  ctx.restore();
  ctx.fillStyle = "#7d9b76";
  ctx.fillRect(1050, 262, 26, 38);
  ctx.fillStyle = "#b4552d";
  ctx.fillRect(1082, 258, 22, 42);
  ctx.fillStyle = "#33526e";
  ctx.fillRect(1108, 264, 30, 36);
  ctx.fillStyle = "#e8d9b5";
  ctx.fillRect(940, 180, 220, 12);

  /* The door to the yard, with a feather lying beside it. */
  ctx.fillStyle = "#4a3220";
  rr(1080, 250, 130, 310, 12);
  ctx.fill();
  ctx.fillStyle = "#5a4632";
  rr(1094, 266, 102, 294, 8);
  ctx.fill();
  ctx.fillStyle = "#f2c14e";
  ell(1182, 420, 5, 5);
  ctx.fill();
  ctx.fillStyle = "rgba(242, 181, 68, 0.25)";
  rr(1080, 250, 130, 310, 12);
  ctx.fill();
  /* Feather on the floor. */
  ctx.save();
  ctx.translate(700, 640);
  ctx.rotate(0.5);
  ctx.fillStyle = "#f4f1e8";
  ell(0, 0, 26, 8);
  ctx.fill();
  ctx.strokeStyle = "#c9cdd2";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-24, 0);
  ctx.lineTo(24, 0);
  ctx.stroke();
  ctx.restore();

  /* Wren, standing by the table, ready to work. */
  drawWren(430, 640, 1.05, true, t);
}

/* ------------------------------------------------------------------ */
/* Scene: the yard                                                     */
/* ------------------------------------------------------------------ */

function drawYard(t) {
  drawNightSky(t, 480);

  /* The lighthouse towers over the yard. */
  drawLighthouse(960, 620, 120, 1.15, state.lampLit, t);

  /* Cottage wall on the left, lamplit window. */
  ctx.fillStyle = vgrad(0, 180, 300, "#e8ddc4", "#c9b48d");
  ctx.fillRect(120, 180, 260, 300);
  ctx.fillStyle = "#8a2f22";
  ctx.beginPath();
  ctx.moveTo(100, 186);
  ctx.lineTo(250, 110);
  ctx.lineTo(400, 186);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#4a3220";
  rr(210, 330, 80, 150, 8);
  ctx.fill();
  glow(330, 260, 60, "#ffd97a", 0.55);
  ctx.fillStyle = "#ffd97a";
  rr(300, 225, 60, 70, 6);
  ctx.fill();
  ctx.strokeStyle = "#4a3220";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(330, 225);
  ctx.lineTo(330, 295);
  ctx.moveTo(300, 260);
  ctx.lineTo(360, 260);
  ctx.stroke();

  /* The oil shed, leaning slightly, with its door ajar. */
  ctx.save();
  ctx.translate(215, 470);
  ctx.rotate(-0.02);
  ctx.fillStyle = "#7a5c40";
  ctx.fillRect(-95, -90, 190, 180);
  ctx.fillStyle = "#8a6f45";
  for (var p = 0; p < 5; p++) {
    ctx.fillRect(-95 + p * 38, -90, 3, 180);
  }
  ctx.fillStyle = "#5a4632";
  ctx.beginPath();
  ctx.moveTo(-110, -90);
  ctx.lineTo(0, -130);
  ctx.lineTo(110, -90);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#3a2c1c";
  ctx.fillRect(-34, -40, 68, 130);
  if (!state.oilTaken) {
    glow(0, 10, 44, "#ffd97a", 0.4 + 0.2 * Math.sin(t * 2));
    ctx.save();
    ctx.translate(0, 10);
    drawOilIcon(ctx, 0, 0, 1.5);
    ctx.restore();
  }
  ctx.restore();

  /* Ground, path, and the gull's post. */
  drawGround(480, "#4a5a3c", "#2e3a26");
  ctx.fillStyle = "#c9b48d";
  ctx.beginPath();
  ctx.moveTo(430, 690);
  ctx.lineTo(560, 690);
  ctx.lineTo(660, 480);
  ctx.lineTo(600, 480);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "rgba(0,0,0,0.15)";
  for (var s = 0; s < 6; s++) {
    ell(480 + s * 26, 660 - s * 32, 14, 5);
    ctx.fill();
  }

  /* The gull, keeping watch on its post. */
  drawGull(620, 420, 1.0, t);

  /* The ship, closer now, in the fog at the edge of the yard view. */
  ctx.save();
  ctx.globalAlpha = 0.8;
  drawShip(1120, 520, 0.55, t);
  ctx.restore();

  /* Wren, halfway up the path. */
  drawWren(430, 668, 1.0, true, t);
}

/* ------------------------------------------------------------------ */
/* Scene: the lamp room                                                */
/* ------------------------------------------------------------------ */

function drawLamp(t) {
  var cx = 640;
  var cy = 300;
  var lit = state.lampLit;

  /* Glass housing. */
  ctx.save();
  ctx.strokeStyle = "#2c2c34";
  ctx.lineWidth = 10;
  rr(cx - 110, cy - 110, 220, 220, 26);
  ctx.stroke();
  ctx.fillStyle = lit ? "rgba(255, 233, 168, 0.25)" : "rgba(180, 200, 215, 0.12)";
  rr(cx - 110, cy - 110, 220, 220, 26);
  ctx.fill();

  /* The great lamp itself. */
  ctx.fillStyle = "#3a3a44";
  rr(cx - 46, cy - 70, 92, 140, 14);
  ctx.fill();
  ctx.fillStyle = "#2c2c34";
  ctx.fillRect(cx - 60, cy + 62, 120, 16);
  ctx.fillRect(cx - 14, cy - 96, 28, 30);

  /* Lens rings. */
  ctx.strokeStyle = "rgba(242, 181, 68, 0.5)";
  ctx.lineWidth = 3;
  for (var i = 0; i < 3; i++) {
    ell(cx, cy, 56 + i * 10, 78 + i * 10);
    ctx.stroke();
  }

  /* The flame / bulb. */
  if (lit) {
    var fl = 0.85 + 0.15 * Math.sin(t * 7);
    glow(cx, cy, 150, "#ffd97a", 0.85 * fl);
    ctx.fillStyle = "#fff3c4";
    ell(cx, cy, 26 * fl, 36 * fl);
    ctx.fill();
    ctx.fillStyle = "#ff9a3c";
    ell(cx, cy + 6, 14 * fl, 20 * fl);
    ctx.fill();
  } else if (state.lampFilled) {
    /* Filled but unlit: a glint of oil in the reservoir. */
    ctx.fillStyle = "#5d8a6d";
    ell(cx, cy + 52, 30, 8);
    ctx.fill();
    ctx.fillStyle = "rgba(255, 233, 176, 0.6)";
    ctx.font = "italic 15px Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillText("filled — ready to light", cx, cy + 96);
  } else {
    /* Dry lamp: a dull, dark bulb. */
    ctx.fillStyle = "#4a5560";
    ell(cx, cy, 22, 30);
    ctx.fill();
  }
  ctx.restore();
}

/* The sweeping beam once the lamp is lit. */
function drawBeam(t) {
  if (!state.lampLit) return;
  var cx = 640;
  var cy = 300;
  /* Sweep slowly left and right across the sea. */
  var ang = Math.sin(t * 0.45) * 0.55;
  var len = 900;
  var spread = 0.16;
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  var g = ctx.createLinearGradient(cx, cy, cx + Math.cos(ang) * len, cy + Math.sin(ang) * len);
  g.addColorStop(0, "rgba(255, 217, 122, 0.55)");
  g.addColorStop(1, "rgba(255, 217, 122, 0)");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  var dirx = Math.cos(ang);
  var diry = Math.sin(ang);
  var px = -diry;
  var py = dirx;
  ctx.lineTo(cx + dirx * len + px * len * spread, cy + diry * len + py * len * spread);
  ctx.lineTo(cx + dirx * len - px * len * spread, cy + diry * len - py * len * spread);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  /* The ship, caught in the beam and turning away. */
  ctx.save();
  ctx.translate(1080, 560);
  ctx.rotate(0.35);
  drawShip(0, 0, 0.5, t);
  ctx.restore();
}

function drawLamproom(t) {
  /* Curved iron walls and a domed ceiling. */
  ctx.fillStyle = vgrad(0, 0, 720, "#3a3f4a", "#232830");
  ctx.fillRect(0, 0, W, 720);
  ctx.fillStyle = "#2c313c";
  ctx.beginPath();
  ctx.moveTo(0, 720);
  ctx.lineTo(0, 220);
  ctx.quadraticCurveTo(640, 40, 1280, 220);
  ctx.lineTo(1280, 720);
  ctx.closePath();
  ctx.fill();

  /* Rivets and iron ribs. */
  ctx.strokeStyle = "rgba(0,0,0,0.4)";
  ctx.lineWidth = 3;
  for (var i = 0; i < 7; i++) {
    var rx = 120 + i * 173;
    ctx.beginPath();
    ctx.moveTo(rx, 720);
    ctx.quadraticCurveTo(rx + (640 - rx) * 0.3, 300, 640, 130);
    ctx.stroke();
  }

  /* Floor. */
  ctx.fillStyle = vgrad(0, 560, 160, "#5a4632", "#3a2c1c");
  ctx.fillRect(0, 560, W, 160);
  ctx.strokeStyle = "rgba(0,0,0,0.3)";
  ctx.lineWidth = 2;
  for (var f = 0; f < 9; f++) {
    ctx.beginPath();
    ctx.moveTo(f * 150, 560);
    ctx.lineTo(f * 150 - 40, 720);
    ctx.stroke();
  }

  /* The great window over the sea. */
  ctx.save();
  ctx.fillStyle = "#0d2436";
  rr(1010, 170, 200, 210, 90);
  ctx.fill();
  ctx.fillStyle = "#1d4258";
  rr(1022, 182, 176, 186, 80);
  ctx.fill();
  /* Moon on the water. */
  ctx.fillStyle = "#f7e8bd";
  ell(1110, 230, 16, 16);
  ctx.fill();
  ctx.strokeStyle = "rgba(190, 220, 235, 0.4)";
  ctx.lineWidth = 2;
  for (var wv = 0; wv < 5; wv++) {
    ctx.beginPath();
    ctx.moveTo(1040, 300 + wv * 14);
    ctx.lineTo(1180, 300 + wv * 14);
    ctx.stroke();
  }
  /* The ship, seen through the glass (or turning away, lit). */
  if (state.lampLit) {
    ctx.save();
    ctx.translate(1110, 330);
    ctx.rotate(0.3);
    drawShip(0, 0, 0.34, t);
    ctx.restore();
  } else {
    drawShip(1110, 330, 0.34, t);
  }
  ctx.strokeStyle = "#2c2c34";
  ctx.lineWidth = 8;
  rr(1010, 170, 200, 210, 90);
  ctx.stroke();
  ctx.restore();

  /* The cabinet with spare wicks. */
  ctx.fillStyle = "#5a4632";
  rr(150, 330, 140, 240, 10);
  ctx.fill();
  ctx.fillStyle = "#6d4a28";
  ctx.fillRect(150, 440, 140, 8);
  ctx.fillStyle = "#f2c14e";
  ell(276, 420, 5, 5);
  ctx.fill();
  ctx.fillStyle = "#e8d9b5";
  ctx.fillRect(168, 350, 44, 60);
  ctx.fillStyle = "#7d9b76";
  ctx.fillRect(222, 360, 40, 50);

  /* The lamp pedestal. */
  ctx.fillStyle = "#2c2c34";
  rr(560, 430, 160, 40, 8);
  ctx.fill();
  ctx.fillStyle = "#3a3a44";
  ctx.fillRect(600, 470, 80, 90);

  /* Feather and paw print by the lamp. */
  ctx.save();
  ctx.translate(830, 600);
  ctx.rotate(0.5);
  ctx.fillStyle = "#f4f1e8";
  ell(0, 0, 24, 7);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = "#2b2620";
  ell(868, 622, 7, 9);
  ctx.fill();
  ell(856, 612, 3, 3);
  ctx.fill();
  ell(866, 608, 3, 3);
  ctx.fill();
  ell(876, 612, 3, 3);
  ctx.fill();

  /* Stairs winding down. */
  ctx.fillStyle = "#4a3220";
  for (var st = 0; st < 5; st++) {
    ctx.fillRect(380 + st * 8, 560 + st * 20, 150 - st * 12, 16);
  }
  ctx.fillStyle = "#6d4a28";
  ctx.fillRect(380, 540, 12, 120);

  drawLamp(t);
  drawBeam(t);

  /* Wren, by the lamp, hand shading her eyes from the beam. */
  drawWren(430, 640, 1.05, true, t);

  /* Ending caption once the lamp burns. */
  if (state.lampLit) {
    ctx.save();
    ctx.textAlign = "center";
    ctx.fillStyle = "rgba(12, 30, 48, 0.6)";
    rr(380, 36, 520, 52, 26);
    ctx.fill();
    ctx.fillStyle = "#ffd97a";
    ctx.font = "bold 26px Georgia, serif";
    ctx.fillText("The light is burning again.", 640, 70);
    ctx.restore();
  }
}

/* ------------------------------------------------------------------ */
/* Hotspot highlights — hover glow, labels, and screenshot outlines    */
/* ------------------------------------------------------------------ */

function drawHotspotHighlights() {
  var list = hotspotsForScene(state.scene);
  for (var i = 0; i < list.length; i++) {
    var hs = list[i];
    var isHover = state.hover === hs;
    if (state.shot) {
      /* Screenshot mode: every hotspot gets a subtle outline. */
      if (hs.kind === "rect") {
        outlineRect(hs.x, hs.y, hs.w, hs.h, "rgba(255, 217, 122, 0.65)");
      } else {
        outlineCircle(hs.cx, hs.cy, hs.r, "rgba(255, 217, 122, 0.65)");
      }
      continue;
    }
    if (!isHover) continue;
    /* Hover: a warm glow plus a floating label. */
    if (hs.kind === "rect") {
      outlineRect(hs.x, hs.y, hs.w, hs.h, "rgba(255, 217, 122, 0.95)");
      glow(hs.x + hs.w / 2, hs.y + hs.h / 2, Math.max(hs.w, hs.h) * 0.6,
           "#ffd97a", 0.18);
      hotspotLabel(hs.label, hs.x + hs.w / 2, hs.y);
    } else {
      outlineCircle(hs.cx, hs.cy, hs.r, "rgba(255, 217, 122, 0.95)");
      glow(hs.cx, hs.cy, hs.r * 1.4, "#ffd97a", 0.18);
      hotspotLabel(hs.label, hs.cx, hs.cy - hs.r);
    }
  }
}

/* ------------------------------------------------------------------ */
/* Screenshot hooks — ?shot=title|cottage|yard|lamproom|lamproom-lit  */
/* ------------------------------------------------------------------ */

function applyShotMode() {
  var params = new URLSearchParams(window.location.search);
  var shot = params.get("shot");
  if (!shot) return;

  state.shot = shot;
  /* Freeze animation time so screenshots are deterministic. */
  state.time = 4.2;

  var lines = {
    title: "The lamp has gone out\u2026 and a ship is coming in through the fog.",
    cottage: "Wren: The lamp went out at dusk. A ship is coming in through the fog. I have to fix this.",
    yard: "Wren: The oil shed should still have a bottle. And the gull looks like it saw something.",
    lamproom: "Wren: There it is. If I can fill it and strike a light, the beam will sweep the sea again.",
    "lamproom-lit": "Wren: Strike — hold — there! The wick catches! The great lamp flares alive!"
  };

  if (shot === "lamproom-lit") {
    state.scene = "lamproom";
    state.started = true;
    state.keyTaken = true;
    state.oilTaken = true;
    state.doorUnlocked = true;
    state.lampFilled = true;
    state.lampLit = true;
    state.inventory = ["key", "oil"];
    renderInventory();
    sceneLabelEl.textContent = SCENE_TITLES.lamproom;
    say(lines["lamproom-lit"], "Wren");
    return;
  }

  if (shot === "title") {
    state.scene = "title";
    state.inventory = ["key", "oil"];
    renderInventory();
    sceneLabelEl.textContent = SCENE_TITLES.title;
    say(lines.title, "Wren");
    return;
  }

  if (SCENE_TITLES[shot]) {
    state.scene = shot;
    state.started = true;
    state.keyTaken = true;
    state.oilTaken = true;
    state.doorUnlocked = true;
    state.lampFilled = true;
    state.inventory = ["key", "oil"];
    renderInventory();
    sceneLabelEl.textContent = SCENE_TITLES[shot];
    say(lines[shot], "Wren");
  }
}

/* ------------------------------------------------------------------ */
/* Main loop                                                           */
/* ------------------------------------------------------------------ */

function drawScene(t) {
  ctx.clearRect(0, 0, W, H);
  if (state.scene === "title") {
    drawTitle(t);
  } else if (state.scene === "cottage") {
    drawCottage(t);
  } else if (state.scene === "yard") {
    drawYard(t);
  } else if (state.scene === "lamproom") {
    drawLamproom(t);
  }
  drawHotspotHighlights();
}

var lastNow = 0;

function frame(now) {
  var dt = lastNow ? (now - lastNow) / 1000 : 0;
  lastNow = now;
  /* In screenshot mode the clock stays frozen for a stable picture. */
  if (!state.shot) {
    state.time += Math.min(dt, 0.1);
  }
  drawScene(state.time);
  requestAnimationFrame(frame);
}

/* ------------------------------------------------------------------ */
/* Init                                                                */
/* ------------------------------------------------------------------ */

renderInventory();
applyShotMode();
if (!state.shot) {
  goTitle();
}
requestAnimationFrame(frame);
