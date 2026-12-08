import { Point } from "./point.js";
import { Line2d } from "./line2d.js";
import { Vector2D } from "./vector.js";
import { Vertex } from "./vertex.js";

export class Polygon {
    #vertices;
    #centroid;
    #lines = [];
    #angular_velocity = 0;
    #air_density = 1.2;
    #mass;
    #moment_of_inertia;
    #angle = 0;

    constructor(vertices, mass) {
        if (vertices.length < 3) {
            throw new Error("At least 3 points required to make a polygon");
        }

        this.#vertices = vertices;
        this.#mass = mass;

        for (let i = 0; i < this.#vertices.length; i++) {
            const vertex1 = this.#vertices[i];
            const vertex2 = this.#vertices[(i + 1) % this.#vertices.length];

            this.#lines.push(new Line2d(vertex1, vertex2));
        }

        const centroid = Polygon.calculate_centroid(vertices);
        this.#centroid = new Point(centroid[0], centroid[1], false, mass, 0.5);
        this.#moment_of_inertia = this.calculate_moment_of_inertia();
    }

    static calculate_centroid(points) {
        const signed_area = Polygon.calculate_signed_area(points);

        let Cx = 0;
        let Cy = 0;
        for (let n = 0; n < points.length - 1; n++) {
            const p1 = points[n];
            const p2 = points[n + 1];

            Cx +=
                (p1.get_x() + p2.get_x()) *
                (p1.get_x() * p2.get_y() - p2.get_x() * p1.get_y());
            Cy +=
                (p1.get_y() + p2.get_y()) *
                (p1.get_x() * p2.get_y() - p2.get_x() * p1.get_y());
        }

        Cx +=
            (points[points.length - 1].get_x() + points[0].get_x()) *
            (points[points.length - 1].get_x() * points[0].get_y() -
                points[0].get_x() * points[points.length - 1].get_y());
        Cy +=
            (points[points.length - 1].get_y() + points[0].get_y()) *
            (points[points.length - 1].get_x() * points[0].get_y() -
                points[0].get_x() * points[points.length - 1].get_y());

        Cx = Cx / (6 * signed_area);
        Cy = Cy / (6 * signed_area);

        return [Cx, Cy];
    }

    static calculate_signed_area(points) {
        let sum = 0;
        for (let n = 0; n < points.length - 1; n++) {
            const p1 = points[n];
            const p2 = points[n + 1];

            sum += p1.get_x() * p2.get_y() - p2.get_x() * p1.get_y();
        }

        sum +=
            points[points.length - 1].get_x() * points[0].get_y() -
            points[0].get_x() * points[points.length - 1].get_y();

        return sum * 0.5;
    }

    render() {
        this.#lines.forEach((line) => {
            line.render();
        });

        this.#vertices.forEach((vertex) => {
            vertex.render();
        });

        this.#centroid.render("#0000FF");
    }
    update(dt) {
        let forces = [];
        let net_torque = 0;
        this.#lines.forEach((line) => {
            const output = line.calculate_forces_on_line(
                this.#centroid,
                this.#angular_velocity,
                this.#air_density,
            );

            forces.push(output.Fdrag);
            net_torque += output.torque;
        });

        const change = this.#centroid.update(dt, forces);

        const angular_accel = net_torque / this.#moment_of_inertia;
        const d_angle =
            this.#angular_velocity * dt + 0.5 * angular_accel * dt ** 2;

        this.#angle += d_angle;
        this.#angular_velocity += dt * angular_accel;

        const cx = this.#centroid.get_x();
        const cy = this.#centroid.get_y();
        this.#vertices.forEach((vertex) => {
            vertex.update(change, d_angle, cx, cy);
        });
        this.#lines.forEach((line) => {
            line.update_geometry();
        });
    }

    calculate_moment_of_inertia() {
        let sum1 = 0;
        let sum2 = 0;
        for (let i = 0; i < this.#vertices.length; i++) {
            const vertex1 = this.#vertices[i];
            const vertex2 = this.#vertices[(i + 1) % this.#vertices.length];

            const ri1 = Vector2D.from_vertices(
                this.#centroid.get_vertex(),
                vertex1,
            );
            const ri2 = Vector2D.from_vertices(
                this.#centroid.get_vertex(),
                vertex2,
            );
            const cross_product = Vector2D.cross_product(ri1, ri2);
            sum1 +=
                cross_product *
                (ri1.get_square() +
                    Vector2D.dot_product(ri1, ri2) +
                    ri2.get_square());
            sum2 += cross_product;
        }

        return (this.#mass / 6) * (sum1 / sum2);
    }

    static generate_random(cx, cy, num_vertices = 6, min_r = 5, max_r = 15) {
        const vertices = [];
        const step = (2 * Math.PI) / num_vertices;

        for (let i = 0; i < num_vertices; i++) {
            // Keeping angle inside its slice ensures vertices stay sorted
            const angle = i * step + Math.random() * step * 0.6;
            const r = min_r + Math.random() * (max_r - min_r);

            vertices.push(
                new Vertex(cx + r * Math.cos(angle), cy + r * Math.sin(angle)),
            );
        }

        return vertices;
    }
}
