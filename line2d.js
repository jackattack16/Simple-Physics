import { Force2D } from "./force.js";
import { Render } from "./render.js";
import { Vector2D } from "./vector.js";
import { Vertex } from "./vertex.js";
export class Line2d {
    #start_vertex;
    #end_vertex;
    #line_drag_coef = 1.15;
    #length;
    #midpoint;
    #normal_vectors;
    #force = new Force2D(0, 0);

    constructor(vertex1, vertex2) {
        this.#start_vertex = vertex1;
        this.#end_vertex = vertex2;

        this.#length = Vertex.calculate_distance(vertex1, vertex2);
        this.#normal_vectors = Vector2D.normal_between_points(vertex1, vertex2);
        this.#midpoint = Vertex.calculate_midpoint(vertex1, vertex2);
    }

    update_geometry() {
        this.#normal_vectors = Vector2D.normal_between_points(
            this.#start_vertex,
            this.#end_vertex,
        );
        this.#midpoint = Vertex.calculate_midpoint(
            this.#start_vertex,
            this.#end_vertex,
        );
    }

    get_start() {
        return this.#start_vertex;
    }

    get_end() {
        return this.#end_vertex;
    }

    render() {
        Render.draw_line(this.#start_vertex, this.#end_vertex);

        Render.draw_force_vector(this.#midpoint, this.#force);
    }

    calculate_forces_on_line(center_of_mass, angular_velocity, air_density) {
        const unit_cw_normal = this.#normal_vectors.cw.get_unit_vector();
        const lever = Vector2D.from_vertices(
            center_of_mass.get_vertex(),
            this.#midpoint,
        );

        const rotational_velocity = new Vector2D(
            -angular_velocity * lever.get_y(),
            angular_velocity * lever.get_x(),
        );
        const edge_velocity = Vector2D.add(
            center_of_mass.get_velocity_vector(),
            rotational_velocity,
        );

        const normal_velocity = Vector2D.dot_product(
            edge_velocity,
            unit_cw_normal,
        );

        if (normal_velocity > 0) {
            const scalar_drag =
                (-1 / 2) *
                air_density *
                this.#line_drag_coef *
                this.#length *
                normal_velocity ** 2;

            const force_vector = Vector2D.scalar_multiplication(
                unit_cw_normal,
                scalar_drag,
            );
            const Fdrag = Force2D.from_vector(force_vector);
            const torque = Vector2D.cross_product(lever, Fdrag);
            this.#force = Fdrag;
            return {
                Fdrag: Fdrag,
                torque: torque,
            };
        } else {
            this.#force = new Force2D(0, 0);
            return {
                Fdrag: new Force2D(0, 0),
                torque: 0,
            };
        }
    }
}
