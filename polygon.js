import { Point } from "./point.js";
import { Line2d } from "./line2d.js";
import { Vector2D } from "./vector.js";
import { Vertex } from "./vertex.js";
import { Render } from "./render.js";
import { Force2D } from "./force.js";

export class Polygon {
    #vertices;
    #centroid;
    #lines = [];
    #angular_velocity = 0;
    #air_density = 1.2;
    #mass;
    #moment_of_inertia;
    #angle = 0;
    #orderd_vertices;
    #dragging = false;
    #drag_local_x = 0;
    #drag_local_y = 0;
    #drag_target = null;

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

        this.#orderd_vertices = this.sort_vertices(vertices);
    }

    sort_vertices(vertices) {
        let min_x = vertices[0].get_x();
        let min_x_vertices = [];
        vertices.forEach((vertex) => {
            if (vertex.get_x() < min_x) {
                min_x = vertex.get_x();
                min_x_vertices = [];
                min_x_vertices.push(vertex);
            }
        });
        let start_vertex = min_x_vertices[0];

        if (min_x_vertices.length > 1) {
            for (let i = 1; i < min_x_vertices.length; i++) {
                if (start_vertex.get_y() < min_x_vertices[i].get_y()) {
                    start_vertex = min_x_vertices[i];
                }
            }
        }

        let vertex_index = 0;
        for (let i = 0; i < vertices.length; i++) {
            if (vertices[i] == start_vertex) {
                vertex_index = i;
                break;
            }
        }

        const orderd_vertices = [];
        for (let i = 0; i < vertices.length; i++) {
            orderd_vertices.push(
                vertices[(vertex_index + i) % vertices.length],
            );
        }

        if (Polygon.calculate_signed_area(orderd_vertices) < 0) {
            return [orderd_vertices[0], ...orderd_vertices.slice(1).reverse()];
        }

        return orderd_vertices;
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

    begin_drag(mouse_pos) {
        if (!this.check_if_point_is_inside(mouse_pos)) return false;

        // world-space lever arm from centroid to where you clicked
        const r_x = mouse_pos.get_x() - this.#centroid.get_x();
        const r_y = mouse_pos.get_y() - this.#centroid.get_y();

        // undo the body's rotation to get the offset in its local frame
        const cos = Math.cos(-this.#angle);
        const sin = Math.sin(-this.#angle);
        this.#drag_local_x = r_x * cos - r_y * sin;
        this.#drag_local_y = r_x * sin + r_y * cos;

        this.#drag_target = mouse_pos;
        this.#dragging = true;
        return true;
    }

    set_drag_target(mouse_pos) {
        this.#drag_target = mouse_pos;
    }

    end_drag() {
        this.#dragging = false;
        this.#drag_target = null;
    }

    move_with_mouse() {
        const cos = Math.cos(this.#angle);
        const sin = Math.sin(this.#angle);
        const r_x = this.#drag_local_x * cos - this.#drag_local_y * sin;
        const r_y = this.#drag_local_x * sin + this.#drag_local_y * cos;

        const grab_x = this.#centroid.get_x() + r_x;
        const grab_y = this.#centroid.get_y() + r_y;

        const k = this.#mass * 50;
        const c = 2 * Math.sqrt(k * this.#mass);

        let force_x = k * (this.#drag_target.get_x() - grab_x);
        let force_y = k * (this.#drag_target.get_y() - grab_y);

        const v = this.#centroid.get_velocity_vector();
        const v_point_x = v.get_x() - this.#angular_velocity * r_y;
        const v_point_y = v.get_y() + this.#angular_velocity * r_x;

        force_x -= c * v_point_x;
        force_y -= c * v_point_y;

        const max_force = this.#mass * 200;
        const mag = Math.hypot(force_x, force_y);
        if (mag > max_force) {
            force_x *= max_force / mag;
            force_y *= max_force / mag;
        }
        const torque = r_x * force_y - r_y * force_x;

        return {
            force: new Force2D(force_x, force_y),
            torque: torque,
        };
    }

    check_if_point_is_inside(point) {
        const p0 = this.#orderd_vertices[0];
        const p0_q = Vector2D.from_vertices(p0, point);
        const p0_p1 = Vector2D.from_vertices(p0, this.#orderd_vertices[1]);
        const p0_p_n_minus_one = Vector2D.from_vertices(
            p0,
            this.#orderd_vertices[this.#orderd_vertices.length - 1],
        );

        const cross_1 = Vector2D.cross_product(p0_p1, p0_q);
        const cross_2 = Vector2D.cross_product(p0_p_n_minus_one, p0_q);

        if (!(cross_1 >= 0 && cross_2 <= 0)) {
            return false;
        }

        let i = 1;
        let cross_product = 0;
        const n = this.#orderd_vertices.length;
        while (i < n - 1 && cross_product >= 0) {
            const pi = this.#orderd_vertices[i];
            const p0_pi = Vector2D.from_vertices(p0, pi);

            cross_product = Vector2D.cross_product(p0_pi, p0_q);

            if (cross_product >= 0) {
                i++;
            }
        }

        const pi = this.#orderd_vertices[i];
        const pi_minus_one = this.#orderd_vertices[i - 1];
        const pi_pi_minus_one = Vector2D.from_vertices(pi_minus_one, pi);
        const pi_point = Vector2D.from_vertices(pi_minus_one, point);

        const pi_pi_plus_one_cross_pi_point = Vector2D.cross_product(
            pi_pi_minus_one,
            pi_point,
        );

        if (pi_pi_plus_one_cross_pi_point >= 0) {
            return true;
        } else {
            return false;
        }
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

        if (this.#dragging) {
            const drag = this.move_with_mouse();
            forces.push(drag.force);
            net_torque += drag.torque;
        }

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
            this.check_collision(collision_lines, dt);
        }
        this.#lines.forEach((line) => {
            line.update_geometry();
        });
    }

    add_impulse(x, y) {
        this.#centroid.add_impulse(x, y);
    }

    check_collision(c_lines, dt) {
        if (dt <= 0) return;

        const inverse_mass = 1 / this.#mass;
        const inverse_inertia = 1 / this.#moment_of_inertia;

        const speed_along = (axis, lever_cross_axis) =>
            Vector2D.dot_product(this.#centroid.get_velocity_vector(), axis) +
            this.#angular_velocity * lever_cross_axis;

        const apply_impulse = (axis, lever_cross_axis, impulse) => {
            this.#centroid.add_velocity(
                axis.get_x() * impulse * inverse_mass,
                axis.get_y() * impulse * inverse_mass,
            );
            this.#angular_velocity +=
                lever_cross_axis * impulse * inverse_inertia;
        };

        for (const line of c_lines) {
            const contacts = [];
            let deepest = 0;

            for (const vertex of this.#vertices) {
                const hit = line.vertex_contact(vertex);
                if (!hit || hit.distance > 0.005) continue;

                const lever = Vector2D.from_vertices(
                    this.#centroid.get_vertex(),
                    vertex,
                );
                const tangent = new Vector2D(
                    -hit.normal.get_y(),
                    hit.normal.get_x(),
                );

                deepest = Math.max(deepest, -hit.distance);
                contacts.push({
                    ...hit,
                    tangent,
                    rn: Vector2D.cross_product(lever, hit.normal),
                    rt: Vector2D.cross_product(lever, tangent),
                    normal_impulse: 0,
                    friction_impulse: 0,
                });
            }

            if (contacts.length === 0) continue;

            this.push_shape(
                Vector2D.scalar_multiplication(contacts[0].normal, deepest),
            );

            for (const contact of contacts) {
                const initial_vn = speed_along(contact.normal, contact.rn);
                const gap = Math.max(0, contact.distance + deepest);
                contact.target_speed =
                    contact.distance <= 0 && initial_vn <= -1
                        ? -contact.restitution * initial_vn
                        : -gap / dt;
            }

            for (let pass = 0; pass < 12; pass++) {
                for (const contact of contacts) {
                    const vn = speed_along(contact.normal, contact.rn);
                    const normal_denominator =
                        inverse_mass + contact.rn ** 2 * inverse_inertia;
                    const old_normal = contact.normal_impulse;

                    contact.normal_impulse = Math.max(
                        0,
                        old_normal +
                            (contact.target_speed - vn) / normal_denominator,
                    );
                    apply_impulse(
                        contact.normal,
                        contact.rn,
                        contact.normal_impulse - old_normal,
                    );

                    const vt = speed_along(contact.tangent, contact.rt);
                    const tangent_denominator =
                        inverse_mass + contact.rt ** 2 * inverse_inertia;
                    const old_friction = contact.friction_impulse;
                    const limit = contact.friction * contact.normal_impulse;

                    contact.friction_impulse = Math.max(
                        -limit,
                        Math.min(
                            limit,
                            old_friction - vt / tangent_denominator,
                        ),
                    );
                    apply_impulse(
                        contact.tangent,
                        contact.rt,
                        contact.friction_impulse - old_friction,
                    );
                }
            }
        }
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
