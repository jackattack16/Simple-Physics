import { Vector2D } from "./vector.js";

export class Force2D extends Vector2D {
    #elapsed_time = 0;
    constructor(x, y, identifier = "", lifespan = -1) {
        super(x, y);
        this.identifier = identifier;
        this.lifespan = lifespan;
        this.start_time = performance.now();
    }

    update(dt) {
        if (this.lifespan !== -1) {
            this.#elapsed_time += dt;

            if (this.#elapsed_time >= this.lifespan) {
                return true;
            }
        }
        return false;
    }

    static from_vector(vector, identifier = "", lifespan = -1) {
        return new Force2D(
            vector.get_x(),
            vector.get_y(),
            identifier,
            lifespan,
        );
    }
}
