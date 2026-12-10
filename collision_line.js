import { Render } from "./render.js";
import { Vector2D } from "./vector.js";
import { Vertex } from "./vertex.js";

export class CollisionLine {
    #start_vertex;
    #end_vertex;
    #surface_normal;
    #line_vector;
    #restitution;

    constructor(vertex1, vertex2, normal_points_to, restitution = 1) {
        this.#start_vertex = vertex1;
        this.#end_vertex = vertex2;
        this.#line_vector = Vector2D.from_vertices(
            this.#start_vertex,
            this.#end_vertex,
        );
        this.#restitution = restitution;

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

        const fraction_top = Math.abs(
            Vector2D.cross_product(this.#line_vector, start_to_center),
        );

        const distance = fraction_top / this.#line_vector.get_magnitude();
        const normal_dot_dir = Vector2D.dot_product(
            this.#surface_normal,
            dir_vector,
        );
        if (distance <= radius && normal_dot_dir < 0) {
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

    render() {
        Render.draw_line(this.#start_vertex, this.#end_vertex, "#00FF00");
    }
}
