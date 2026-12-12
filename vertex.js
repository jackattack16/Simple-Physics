import { Render } from "./render.js";

export class Vertex {
    #x;
    #y;
    constructor(x, y) {
        this.#x = x;
        this.#y = y;
    }

    get_x() {
        return this.#x;
    }
    get_y() {
        return this.#y;
    }

    update(change, d_angle, cx, cy) {
        this.#x += change.dx;
        this.#y += change.dy;

        const rel_x = this.#x - cx;
        const rel_y = this.#y - cy;
        this.#x = cx + rel_x * Math.cos(d_angle) - rel_y * Math.sin(d_angle);
        this.#y = cy + rel_x * Math.sin(d_angle) + rel_y * Math.cos(d_angle);
    }

    render(color = "#000000") {
        Render.draw_point(this.#x, this.#y, 2.5 / Render.PPM, color);
    }

    translate(dx, dy) {
        this.#x += dx;
        this.#y += dy;
    }

    static calculate_distance(vertex1, vertex2) {
        let dx = vertex2.get_x() - vertex1.get_x();
        let dy = vertex2.get_y() - vertex1.get_y();
        return Math.sqrt(dx ** 2 + dy ** 2);
    }

    static calculate_midpoint(vertex1, vertex2) {
        const x = (vertex1.get_x() + vertex2.get_x()) / 2;
        const y = (vertex1.get_y() + vertex2.get_y()) / 2;

        return new Vertex(x, y);
    }

    static add(vertex1, vertex2) {
        return new Vertex(
            vertex1.get_x() + vertex2.get_x(),
            vertex1.get_y() + vertex2.get_y(),
        );
    }

    static subtract(vertex1, vertex2) {
        return new Vertex(
            vertex1.get_x() - vertex2.get_x(),
            vertex1.get_y() - vertex2.get_y(),
        );
    }
}
