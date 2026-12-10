import { Point } from "./point.js";
import { Line2d } from "./line2d.js";
import { Vector2D } from "./vector.js";
import { Vertex } from "./vertex.js";
import { Render } from "./render.js";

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
        this.#centroid = new Point(
            centroid[0],
            centroid[1],
            false,
            mass,
            3 / Render.PPM,
        );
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
    update(dt, collision_lines = []) {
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
        if (collision_lines.length > 0) {
            this.check_collision(collision_lines);
        }
        this.#lines.forEach((line) => {
            line.update_geometry();
        });
    }

    check_collision(c_lines) {
        c_lines.forEach((line) => {
            this.#vertices.forEach((vertex) => {
                const lever = Vector2D.from_vertices(
                    this.#centroid.get_vertex(),
                    vertex,
                );

                const rotational_velocity = new Vector2D(
                    -this.#angular_velocity * lever.get_y(),
                    this.#angular_velocity * lever.get_x(),
                );

                const vertex_velocity = Vector2D.add(
                    this.#centroid.get_velocity_vector(),
                    rotational_velocity,
                );

                const collision_result = line.vertex_collision(
                    vertex,
                    vertex_velocity,
                );

                if (collision_result.hit) {
                    this.push_shape(collision_result.push);

                    const fraction_top =
                        -(1 + collision_result.restitution) *
                        Vector2D.dot_product(
                            vertex_velocity,
                            collision_result.normal,
                        );

                    const fraction_bottom =
                        1 / this.#mass +
                        Vector2D.cross_product(
                            lever,
                            collision_result.normal,
                        ) **
                            2 /
                            this.#moment_of_inertia;

                    const j = fraction_top / fraction_bottom;

                    const j_times_normal = Vector2D.scalar_multiplication(
                        collision_result.normal,
                        j,
                    );

                    const delta_velocity = Vector2D.scalar_divide(
                        j_times_normal,
                        this.#mass,
                    );

                    const delta_ang_velocity =
                        Vector2D.cross_product(lever, j_times_normal) /
                        this.#moment_of_inertia;

                    this.#centroid.add_velocity(
                        delta_velocity.get_x(),
                        delta_velocity.get_y(),
                    );

                    this.#angular_velocity += delta_ang_velocity;
                }
            });
        });
    }

    push_shape(amount) {
        const push_x = amount.get_x();
        const push_y = amount.get_y();

        this.#centroid.translate(push_x, push_y);

        this.#vertices.forEach((vertex) => {
            vertex.translate(push_x, push_y);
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

    static generate_random(cx, cy, num_points = 15, max_r = 5) {
        const pts = [];
        for (let i = 0; i < num_points; i++) {
            const angle = Math.random() * 2 * Math.PI;
            const r = Math.sqrt(Math.random()) * max_r;
            pts.push(
                new Vertex(cx + r * Math.cos(angle), cy + r * Math.sin(angle)),
            );
        }

        // Sort by x, then y
        pts.sort((a, b) => a.get_x() - b.get_x() || a.get_y() - b.get_y());

        const cross = (o, a, b) =>
            (a.get_x() - o.get_x()) * (b.get_y() - o.get_y()) -
            (a.get_y() - o.get_y()) * (b.get_x() - o.get_x());

        const lower = [];
        for (const p of pts) {
            while (
                lower.length >= 2 &&
                cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 0
            ) {
                lower.pop();
            }
            lower.push(p);
        }

        const upper = [];
        for (let i = pts.length - 1; i >= 0; i--) {
            const p = pts[i];
            while (
                upper.length >= 2 &&
                cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 0
            ) {
                upper.pop();
            }
            upper.push(p);
        }

        lower.pop();
        upper.pop();
        return lower.concat(upper); // guaranteed convex & clockwise on screen
    }
}
