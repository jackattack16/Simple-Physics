import { Force2D } from "./force.js";
import { Render } from "./render.js";
import { Vector2D } from "./vector.js";
import { Vertex } from "./vertex.js";

export class Point {
    #x;
    #y;
    #fixed;
    #mass;
    #vel_x = 0;
    #vel_y = 0;
    #radius;
    #air_density = 1.2;
    #forces = [];
    #impule_queue = [];
    #history = [];

    constructor(
        x,
        y,
        fixed = false,
        mass = 0,
        radius = 0,
        affected_by_gravity = true,
        gravity = 9.81,
    ) {
        this.#x = x;
        this.#y = y;
        this.#fixed = fixed;
        this.#mass = mass;
        this.#radius = radius;

        if (affected_by_gravity) {
            this.#forces.push(new Force2D(0, mass * gravity, "gravity"));
        }
    }

    get_x() {
        return this.#x;
    }

    get_y() {
        return this.#y;
    }

    add_force_to_point(force) {
        this.#forces.push(force);
    }

    add_impulse(x, y) {
        let impulse = new Force2D(x, y);
        this.#impule_queue.push(impulse);
    }

    apply_impulses() {
        this.#impule_queue.forEach((impulse) => {
            const x_accel = impulse.get_x() / this.#mass;
            const y_accel = impulse.get_y() / this.#mass;
            this.#vel_y += y_accel;
            this.#vel_x += x_accel;
        });
    }

    update(dt, additional_forces = [], collision_lines = []) {
        if (!this.#fixed) {
            this.apply_impulses();
            this.#impule_queue = [];

            this.check_forces(dt);
            let accel = this.calculate_acceleration(additional_forces);
            const x_accel = accel[0];
            const y_accel = accel[1];

            let dx = this.#x;
            let dy = this.#y;

            this.#y = this.#y + this.#vel_y * dt + 0.5 * y_accel * dt ** 2;
            this.#x = this.#x + this.#vel_x * dt + 0.5 * x_accel * dt ** 2;

            dx = this.#x - dx;
            dy = this.#y - dy;

            this.#vel_y = this.#vel_y + dt * y_accel;
            this.#vel_x = this.#vel_x + dt * x_accel;

            if (collision_lines.length > 0) {
                this.check_collision(collision_lines);
            }
            this.#history.push(new Vertex(this.#x, this.#y));

            return { dx: dx, dy: dy };
        }
    }

    check_collision(collision_lines) {
        collision_lines.forEach((line) => {
            const dir_vector = new Vector2D(this.#vel_x, this.#vel_y);
            const result = line.circle_collision(
                new Vertex(this.#x, this.#y),
                this.#radius,
                dir_vector,
            );
            this.#vel_x = result.dir.get_x();
            this.#vel_y = result.dir.get_y();

            this.#x = result.pos.get_x();
            this.#y = result.pos.get_y();
        });
    }

    translate(dx, dy) {
        this.#x += dx;
        this.#y += dy;
    }

    add_velocity(dvx, dvy) {
        this.#vel_x += dvx;
        this.#vel_y += dvy;
    }

    end_force(identifier) {
        let updated_forces = [];
        this.#forces.forEach((force) => {
            if (force.identifier !== identifier) {
                updated_forces.push(force);
            }
        });
        this.#forces = updated_forces;
    }

    check_forces(dt) {
        let updated_forces = [];

        this.#forces.forEach((force) => {
            let expired = force.update(dt);

            if (!expired) {
                updated_forces.push(force);
            }
        });
        this.#forces = updated_forces;
    }

    calculate_acceleration(additional_forces) {
        let sum_x = 0;
        let sum_y = 0;
        [...this.#forces, ...additional_forces].forEach((force) => {
            sum_x += force.get_x();
            sum_y += force.get_y();
        });

        return [sum_x / this.#mass, sum_y / this.#mass];
    }

    render(color = "#000000") {
        Render.draw_point(this.#x, this.#y, this.#radius, color);
        // Render.draw_path(this.#history, color);
    }

    get_vertex() {
        return new Vertex(this.#x, this.#y);
    }

    get_velocity_vector() {
        return new Vector2D(this.#vel_x, this.#vel_y);
    }
}
