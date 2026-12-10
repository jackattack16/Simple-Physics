import { Vector2D } from "./vector.js";
import { Vertex } from "./vertex.js";

export class Render {
    static PPM = 55;
    static canvas = document.getElementById("canvas");
    static ctx = this.canvas.getContext("2d");
    static cam_x = 0;
    static cam_y = 0;

    static to_screen_x(x) {
        return (x - Render.cam_x) * Render.PPM + Render.canvas.width / 2;
    }
    static to_screen_y(y) {
        return (y - Render.cam_y) * Render.PPM + Render.canvas.height / 2;
    }

    static draw_line(vertex1, vertex2, color = "#000000") {
        const start_color = Render.ctx.strokeStyle;
        Render.ctx.strokeStyle = color;

        Render.ctx.beginPath();
        Render.ctx.moveTo(
            Render.to_screen_x(vertex1.get_x()),
            Render.to_screen_y(vertex1.get_y()),
        );
        Render.ctx.lineTo(
            Render.to_screen_x(vertex2.get_x()),
            Render.to_screen_y(vertex2.get_y()),
        );
        Render.ctx.stroke();
        Render.ctx.strokeStyle = start_color;
    }

    static draw_point(x, y, radius, color = "#000000") {
        const start_color = Render.ctx.fillStyle;
        Render.ctx.fillStyle = color;
        const px = Render.to_screen_x(x);
        const py = Render.to_screen_y(y);

        Render.ctx.beginPath();
        Render.ctx.arc(px, py, radius * Render.PPM, 0, 2 * Math.PI);
        Render.ctx.fill();
        Render.ctx.stroke();
        Render.ctx.fillStyle = start_color;
    }

    static clear() {
        Render.ctx.clearRect(0, 0, Render.canvas.width, Render.canvas.height);
    }

    static draw_text(text, x, y) {
        Render.ctx.fillText(text, x, y);
    }

    static draw_force_vector(vertex, force) {
        if (force.get_magnitude() === 0) return;
        const end_point = new Vertex(
            vertex.get_x() + force.get_x() * 0.01,
            vertex.get_y() + force.get_y() * 0.01,
        );

        const arrow_head_length =
            Vertex.calculate_distance(vertex, end_point) * 0.25;

        const arrow_head_vector1 = Vector2D.vector_to_length(
            arrow_head_length,
            Vector2D.rotate_vector(force, (3 * Math.PI) / 4),
        );
        const arrow_head_end_point1 = new Vertex(
            end_point.get_x() + arrow_head_vector1.get_x(),
            end_point.get_y() + arrow_head_vector1.get_y(),
        );

        const arrow_head_vector2 = Vector2D.vector_to_length(
            arrow_head_length,
            Vector2D.rotate_vector(force, (5 * Math.PI) / 4),
        );
        const arrow_head_end_point2 = new Vertex(
            end_point.get_x() + arrow_head_vector2.get_x(),
            end_point.get_y() + arrow_head_vector2.get_y(),
        );

        Render.draw_line(vertex, end_point, "#FF0000");
        Render.draw_line(end_point, arrow_head_end_point1, "#FF0000");
        Render.draw_line(end_point, arrow_head_end_point2, "#FF0000");
    }

    static draw_fps(FPS) {
        Render.ctx.fillText(
            FPS,
            Render.canvas.width - 20,
            Render.canvas.height - 5,
        );
    }

    static draw_path(verticies, color = "#000000") {
        if (verticies.length < 2) return;
        const start_color = Render.ctx.strokeStyle;
        Render.ctx.strokeStyle = color;
        Render.ctx.beginPath();

        Render.ctx.moveTo(
            Render.to_screen_x(verticies[0].get_x()),
            Render.to_screen_y(verticies[0].get_y()),
        );
        for (let i = 1; i < verticies.length; i++) {
            Render.ctx.lineTo(
                Render.to_screen_x(verticies[i].get_x()),
                Render.to_screen_y(verticies[i].get_y()),
            );
        }

        Render.ctx.stroke();
        Render.ctx.strokeStyle = start_color;
    }

    static to_world_x(px) {
        return (px - Render.canvas.width / 2) / Render.PPM + Render.cam_x;
    }
    static to_world_y(py) {
        return (py - Render.canvas.height / 2) / Render.PPM + Render.cam_y;
    }
}
