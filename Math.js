export class Math_Helpers {
    static get_random_between(min, max) {
        return Math.random() * (max - min) + min;
    }
}
