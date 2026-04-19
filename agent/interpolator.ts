import { StateManager } from './stateManager';

export class Interpolator {
    constructor(private stateManager: StateManager) {}

    public interpolate(text: string): string {
        // Matches tokens like {q1.answer} and {axis1.dominant}
        const regex = /\{([^}]+)\}/g;

        return text.replace(regex, (match, path) => {
            const parts = path.split('.');
            if (parts.length !== 2) {
                console.warn(`Interpolator: Invalid token format ${match}. Expecting {entity.property}`);
                return match;
            }

            const [entity, prop] = parts;

            if (prop === 'answer') {
                const answer = this.stateManager.getAnswer(entity);
                return answer || `[Missing answer for ${entity}]`;
            }

            if (prop === 'dominant') {
                const dominant = this.stateManager.getDominantDominant(entity);
                return dominant !== 'unknown' ? dominant : `[Missing dominant for ${entity}]`;
            }

            console.warn(`Interpolator: Unexpected property '${prop}' in token ${match}.`);
            return match;
        });
    }
}
