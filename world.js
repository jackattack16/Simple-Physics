import { CollisionLine } from "./collision_line.js";
import { Point } from "./point.js";
import { Polygon } from "./polygon.js";
import { Render } from "./render.js";
import { Vertex } from "./vertex.js";
export class World {
    gravity;
    #points = [];
    #polygons = [];
    #collision_lines = [];

    constructor(gravity) {
        const c_width = Render.canvas.width;
        const c_height = Render.canvas.height;
        const left = Render.to_world_x(0);
        const right = Render.to_world_x(Render.canvas.width);
        const top = Render.to_world_y(0);
        const bottom = Render.to_world_y(Render.canvas.height);
        const center = new Vertex(Render.cam_x, Render.cam_y);

        const top_left = new Vertex(left, top);
        const top_right = new Vertex(right, top);
        const bottom_left = new Vertex(left, bottom);
        const bottom_right = new Vertex(right, bottom);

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
    add_point(x, y, fixed, mass, radius) {
        let new_point = new Point(
            x,
            y,
            fixed,
            mass,
            radius,
            true,
            this.gravity,
        );
        this.#points.push(new_point);
    }

    update(dt) {
        // Update each points position
        this.#points.forEach((point) => {
            point.update(dt, [], this.#collision_lines);
        });
        this.#polygons.forEach((polygon) => {
            polygon.update(dt);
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

    jump_point() {
        if (this.#points.length > 0) {
            this.#points[0].add_impulse(10, -50);
            console.log(9);
        }
    }

    add_polygon() {
        // let point1 = new Vertex(50, 0);
        // let point2 = new Vertex(75, 2);
        // let point3 = new Vertex(70, 12.5);
        // let point4 = new Vertex(68, 15);
        // let point5 = new Vertex(60, 5);
        // const new_polygon = new Polygon(
        //     [point1, point2, point3, point4, point5],
        //     50,
        // );
        this.#polygons.push(new Polygon(Polygon.generate_random(50, 10), 50));
    }
}
