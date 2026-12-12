import { CollisionLine } from "./collision_line.js";
import { Point } from "./point.js";
import { Polygon } from "./polygon.js";
import { Render } from "./render.js";
import { Vertex } from "./vertex.js";
import { Math_Helpers } from "./Math.js";
export class World {
    gravity;
    #points = [];
    #polygons = [];
    #collision_lines = [];
    #dragged_polygon = null;

    constructor(gravity) {
        const left = Render.to_world_x(0);
        const right = Render.to_world_x(Render.canvas.width);
        const top = Render.to_world_y(0);
        const bottom = Render.to_world_y(Render.canvas.height);
        const center = new Vertex(Render.cam_x, Render.cam_y);

        const top_left = new Vertex(left, top);
        const top_right = new Vertex(right, top);
        const bottom_left = new Vertex(left, bottom);
        const bottom_right = new Vertex(right, bottom);

        const bottom_midpoint = Vertex.calculate_midpoint(
            bottom_left,
            bottom_right,
        );

        const right_midpoint = Vertex.calculate_midpoint(
            top_right,
            bottom_right,
        );
        this.#collision_lines.push(
            new CollisionLine(bottom_midpoint, right_midpoint, center, 0.25),
        );
        this.#collision_lines.push(
            new CollisionLine(top_left, top_right, center),
        );
        this.#collision_lines.push(
            new CollisionLine(top_left, bottom_left, center),
        );
        this.#collision_lines.push(
            new CollisionLine(bottom_left, bottom_right, center),
        );
        this.#collision_lines.push(
            new CollisionLine(top_right, bottom_right, center),
        );

        this.gravity = gravity;
    }

    update(dt) {
        // Update each points position
        this.#points.forEach((point) => {
            point.update(dt, [], this.#collision_lines);
        });
        this.#polygons.forEach((polygon) => {
            polygon.update(dt, this.#collision_lines);
        });

        // Render
        Render.clear();
        this.#points.forEach((point) => {
            point.render();
        });
        this.#polygons.forEach((polygon) => {
            polygon.render();
        });

        this.#collision_lines.forEach((line) => {
            line.render();
        });

        const FPS = Math.round(1 / dt);
        Render.draw_fps(FPS);
    }

    jump_all() {
        this.#points.forEach((point) => {
            point.add_impulse(
                Math_Helpers.get_random_between(-25, 25),
                Math_Helpers.get_random_between(0, -100),
            );
        });
        this.#polygons.forEach((polygons) => {
            polygons.add_impulse(
                Math_Helpers.get_random_between(-25, 25),
                Math_Helpers.get_random_between(0, -100),
            );
        });
    }

    add_point() {
        const spawn_x = Render.cam_x + 5;
        const spawn_y = Render.to_world_y(Render.canvas.height * 0.25);
        this.#points.push(
            new Point(
                spawn_x,
                spawn_y,
                false,
                Math_Helpers.get_random_between(5, 100),
                0.25,
            ),
        );
    }

    add_polygon() {
        const spawn_x = Render.cam_x;
        const spawn_y = Render.to_world_y(Render.canvas.height * 0.25);
        this.#polygons.push(
            new Polygon(
                Polygon.generate_random(
                    spawn_x,
                    spawn_y,
                    Math_Helpers.get_random_between(4, 25),
                    Math_Helpers.get_random_between(1, 3),
                ),
                Math_Helpers.get_random_between(5, 10),
            ),
        );
    }

    #to_world_vertex(x, y) {
        return new Vertex(Render.to_world_x(x), Render.to_world_y(y));
    }

    start_drag(x, y) {
        const vertex = this.#to_world_vertex(x, y);

        for (let i = this.#polygons.length - 1; i >= 0; i--) {
            if (this.#polygons[i].begin_drag(vertex)) {
                this.#dragged_polygon = this.#polygons[i];
                break;
            }
        }
    }

    drag(x, y) {
        if (this.#dragged_polygon) {
            this.#dragged_polygon.set_drag_target(this.#to_world_vertex(x, y));
        }
    }

    stop_drag() {
        if (this.#dragged_polygon) {
            this.#dragged_polygon.end_drag();
            this.#dragged_polygon = null;
        }
    }
}
