export class Vector2D {
    #x;
    #y;
    constructor(x, y) {
        this.#x = x;
        this.#y = y;
    }

    get_unit_vector() {
        const magnitude = this.get_magnitude();
        const unit_vector = new Vector2D(
            this.#x / magnitude,
            this.#y / magnitude,
        );

        return unit_vector;
    }

    get_magnitude() {
        return Math.sqrt(this.#x ** 2 + this.#y ** 2);
    }

    get_x() {
        return this.#x;
    }

    get_y() {
        return this.#y;
    }

    static dot_product(vector1, vector2) {
        return (
            vector1.get_x() * vector2.get_x() +
            vector1.get_y() * vector2.get_y()
        );
    }

    static cross_product(vector1, vector2) {
        return (
            vector1.get_x() * vector2.get_y() -
            vector1.get_y() * vector2.get_x()
        );
    }

    static add(vector1, vector2) {
        return new Vector2D(
            vector1.get_x() + vector2.get_x(),
            vector1.get_y() + vector2.get_y(),
        );
    }
    static subtract(vector1, vector2) {
        return new Vector2D(
            vector1.get_x() - vector2.get_x(),
            vector1.get_y() - vector2.get_y(),
        );
    }

    static rotate_vector(vector, angle) {
        const new_x =
            vector.get_x() * Math.cos(angle) - vector.get_y() * Math.sin(angle);
        const new_y =
            vector.get_x() * Math.sin(angle) + vector.get_y() * Math.cos(angle);

        return new Vector2D(new_x, new_y);
    }

    static normal_between_points(point1, point2) {
        const parallel_vector = new Vector2D(
            point2.get_x() - point1.get_x(),
            point2.get_y() - point1.get_y(),
        );

        const normalccw = new Vector2D(
            -1 * parallel_vector.get_y(),
            parallel_vector.get_x(),
        );
        const noramlcw = new Vector2D(
            parallel_vector.get_y(),
            -1 * parallel_vector.get_x(),
        );

        return {
            ccw: normalccw,
            cw: noramlcw,
        };
    }

    get_normal() {
        const normalccw = new Vector2D(-1 * this.get_y(), this.get_x());
        const noramlcw = new Vector2D(this.get_y(), -1 * this.get_x());
        return {
            ccw: normalccw,
            cw: noramlcw,
        };
    }

    static from_vertices(vertex1, vertex2) {
        return new Vector2D(
            vertex2.get_x() - vertex1.get_x(),
            vertex2.get_y() - vertex1.get_y(),
        );
    }

    static scalar_multiplication(vector, scalar) {
        return new Vector2D(vector.get_x() * scalar, vector.get_y() * scalar);
    }

    static scalar_divide(vector, scalar) {
        return new Vector2D(vector.get_x() / scalar, vector.get_y() / scalar);
    }

    static vector_to_length(length, vector) {
        return Vector2D.scalar_multiplication(
            Vector2D.scalar_divide(vector, vector.get_magnitude()),
            length,
        );
    }

    get_square() {
        return Vector2D.dot_product(this, this);
    }
}
