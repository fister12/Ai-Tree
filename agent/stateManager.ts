import { State } from './types';

export class StateManager {
    private state: State;
    private lastAnsweredNodeId: string | null = null;

    constructor() {
        this.state = {
            answers: {},
            axisTallies: {},
            path: []
        };
    }

    public recordAnswer(nodeId: string, answer: string): void {
        this.state.answers[nodeId] = answer;
        this.lastAnsweredNodeId = nodeId;
    }

    public getLastAnswer(): string {
        if (!this.lastAnsweredNodeId) return '';
        return this.state.answers[this.lastAnsweredNodeId] || '';
    }

    public getAnswer(nodeId: string): string | undefined {
        return this.state.answers[nodeId];
    }

    public recordSignal(signal: string): void {
        // e.g., "axis1:internal"
        const [axis, trait] = signal.split(':');
        if (!axis || !trait) return;

        if (!this.state.axisTallies[axis]) {
            this.state.axisTallies[axis] = {};
        }
        if (!this.state.axisTallies[axis][trait]) {
            this.state.axisTallies[axis][trait] = 0;
        }
        
        this.state.axisTallies[axis][trait] += 1;
    }

    public getDominantDominant(axis: string): string {
        const tally = this.state.axisTallies[axis];
        if (!tally) return 'unknown';

        let dominantTrait = 'unknown';
        let max = -1;
        
        // Sorting keys guarantees deterministic tie-breaking (alphabetical)
        const traits = Object.keys(tally).sort();
        for (const trait of traits) {
            if (tally[trait] > max) {
                max = tally[trait];
                dominantTrait = trait;
            }
        }
        return dominantTrait;
    }

    public addPath(nodeId: string): void {
        this.state.path.push(nodeId);
    }

    public getPath(): string[] {
        return this.state.path;
    }

    public getState(): Readonly<State> {
        return this.state;
    }
}
