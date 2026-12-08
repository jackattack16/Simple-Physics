import { Point } from "./point.js";
import { World } from "./world.js";

let last_time = performance.now();

const WORLD = init();
const SPAWN_POINT_BUTTON = document.getElementById("spawn-point");
const SPAWN_POLYGON_BUTTON = document.getElementById("spawn-polygon");
const SPAWN_BOTH_BUTTON = document.getElementById("spawn-both");

function init() {
    return new World(9.81);
}

function update(time) {
    const dt = (time - last_time) / 1000;
    last_time = time;

    WORLD.update(dt);

    requestAnimationFrame(update);
}

requestAnimationFrame(update);

SPAWN_POINT_BUTTON.addEventListener("click", (event) => {
    WORLD.add_point(25, 20, false, 5, 1);
});
SPAWN_POLYGON_BUTTON.addEventListener("click", (event) => {
    WORLD.add_polygon();
});
SPAWN_BOTH_BUTTON.addEventListener("click", (event) => {
    WORLD.add_polygon();
    WORLD.add_point(5, 5, false, 5, 50);
});

document.addEventListener("keypress", (event) => {
    if (event.key === " ") WORLD.jump_point();
});
