import { Point } from "./point.js";
import { Polygon } from "./polygon.js";
import { Render } from "./render.js";
import { Vertex } from "./vertex.js";
export class World {
    gravity;
    #points = [];
    #polygons = [];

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
            point.update(dt);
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
