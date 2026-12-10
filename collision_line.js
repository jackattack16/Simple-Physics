import { Render } from "./render.js";
import { Vector2D } from "./vector.js";
import { Vertex } from "./vertex.js";

export class CollisionLine {
    #start_vertex;
    #end_vertex;
    #surface_normal;
    #line_vector;
    #restitution;
    #coeff_kenetic_friction;

    constructor(vertex1, vertex2, normal_points_to, restitution = 0.15) {
        this.#start_vertex = vertex1;
        this.#end_vertex = vertex2;
        this.#line_vector = Vector2D.from_vertices(
            this.#start_vertex,
            this.#end_vertex,
        );
        this.#restitution = restitution;
        this.#coeff_kenetic_friction = 1;
        const normal_vectors = Vector2D.normal_between_points(vertex1, vertex2);
        const start_to_point = Vector2D.from_vertices(
            this.#start_vertex,
            normal_points_to,
        ).get_unit_vector();
        const ccw_dot = Vector2D.dot_product(
            normal_vectors.ccw,
            start_to_point,
        );
        const cw_dot = Vector2D.dot_product(normal_vectors.cw, start_to_point);
        if (ccw_dot >= cw_dot) {
            this.#surface_normal = normal_vectors.ccw.get_unit_vector();
        } else {
            this.#surface_normal = normal_vectors.cw.get_unit_vector();
        }
    }

    circle_collision(center, radius, dir_vector) {
        const start_to_center = Vector2D.from_vertices(
            this.#start_vertex,
            center,
        );

        const distance = Vector2D.dot_product(
            start_to_center,
            this.#surface_normal,
        );
        const normal_dot_dir = Vector2D.dot_product(
            this.#surface_normal,
            dir_vector,
        );

        const t =
            Vector2D.dot_product(start_to_center, this.#line_vector) /
            this.#line_vector.get_square();

        if (distance <= radius && normal_dot_dir < 0 && t >= 0 && t <= 1) {
            const new_dir = Vector2D.subtract(
                dir_vector,
                Vector2D.scalar_multiplication(
                    this.#surface_normal,
                    (1 + this.#restitution) * normal_dot_dir,
                ),
            );

            const dist_to_push = radius - distance;

            const scale_dir_dist = Vector2D.scalar_multiplication(
                this.#surface_normal,
                dist_to_push,
            );

            const new_pos = new Vertex(
                center.get_x() + scale_dir_dist.get_x(),
                center.get_y() + scale_dir_dist.get_y(),
            );

            return {
                dir: new_dir,
                pos: new_pos,
            };
        } else {
            return {
                dir: dir_vector,
                pos: center,
            };
        }
    }

    vertex_contact(vertex) {
        const offset = Vector2D.from_vertices(this.#start_vertex, vertex);
        const t =
            Vector2D.dot_product(offset, this.#line_vector) /
            this.#line_vector.get_square();

        if (!(t >= 0 && t <= 1)) return null;

        return {
            distance: Vector2D.dot_product(offset, this.#surface_normal),
            normal: this.#surface_normal,
            restitution: this.#restitution,
            friction: this.#coeff_kenetic_friction,
        };
    }

    vertex_collision(vertex, vertex_vel) {
        const start_to_center = Vector2D.from_vertices(
            this.#start_vertex,
            vertex,
        );

        const distance = Vector2D.dot_product(
            start_to_center,
            this.#surface_normal,
        );

        const normal_dot_dir = Vector2D.dot_product(
            this.#surface_normal,
            vertex_vel,
        );

        const t =
            Vector2D.dot_product(start_to_center, this.#line_vector) /
            this.#line_vector.get_square();

        if (distance <= 0.05 && t >= 0 && t <= 1 && normal_dot_dir < 0) {
            const push = Vector2D.scalar_multiplication(
                this.#surface_normal,
                -distance,
            );
            return {
                hit: true,
                normal: this.#surface_normal,
                push: push,
                restitution: this.#restitution,
                cof_K_fric: this.#coeff_kenetic_friction,
            };
        } else {
            return {
                hit: false,
            };
        }
    }

    should_apply_friction(vertex, velocity) {
        // 2. Distance is within x
        // 3. Velocity is > 0
        if (velocity.get_magnitude() > 0) {
            const start_to_line = Vector2D.from_vertices(
                this.#start_vertex,
                vertex,
            );

            const fraction_top = Math.abs(
                Vector2D.cross_product(this.#line_vector, start_to_line),
            );

            const distance = fraction_top / this.#line_vector.get_magnitude();

            if (distance < 0.05) {
                return this.#coeff_kenetic_friction;
            }
        }

        return 0;
    }

    render() {
        Render.draw_line(this.#start_vertex, this.#end_vertex, "#00FF00");
    }
}
