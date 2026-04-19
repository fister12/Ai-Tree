import { TreeData, TreeNode } from './types';
import { StateManager } from './stateManager';
import { DecisionParser } from './decisionParser';
import { Interpolator } from './interpolator';

export interface UIAdapter {
    print(text: string): void;
    prompt(text: string, options: string[]): Promise<string>;
}

export class Engine {
    private currentNodeId: string;

    constructor(
        private tree: TreeData,
        private stateManager: StateManager,
        private decisionParser: DecisionParser,
        private interpolator: Interpolator,
        private ui: UIAdapter,
        private debug: boolean = false
    ) {
        this.currentNodeId = this.resolveStartNodeId();
    }

    public async run(): Promise<void> {
        let stepCount = 0;
        const MAX_STEPS = 1000;

        while (this.currentNodeId) {
            stepCount++;
            if (stepCount > MAX_STEPS) {
                throw new Error(`Engine Error: Maximum step limit (${MAX_STEPS}) exceeded. Possible infinite loop detected.`);
            }

            const node = this.tree[this.currentNodeId];
            if (!node) {
                throw new Error(`Engine Error: Node '${this.currentNodeId}' not found in tree.`);
            }

            this.stateManager.addPath(node.id);
            this.debugLog(`Step ${stepCount}: Visiting node '${node.id}' (${node.type}).`);

            // Record signal before execution if present
            if (node.signal) {
                this.stateManager.recordSignal(node.signal);
                this.debugLog(`Signal recorded at '${node.id}': ${node.signal}`);
            }

            // Interpolate text
            const text = node.text ? this.interpolator.interpolate(node.text) : '';

            switch (node.type) {
                case 'start':
                case 'reflection':
                case 'bridge':
                    if (text) this.ui.print(text);
                    {
                        const nextTarget = this.getNextTarget(node);
                        this.debugTransition(node.id, nextTarget, 'direct target');
                        this.currentNodeId = nextTarget;
                    }
                    break;

                case 'question':
                    if (text) this.ui.print(text);
                    if (!node.options || node.options.length === 0) {
                        throw new Error(`Engine Error: Question node '${node.id}' has no options.`);
                    }
                    const answer = await this.ui.prompt('Select an option:', node.options);
                    this.stateManager.recordAnswer(node.id, answer);
                    this.debugLog(`Answer recorded for '${node.id}': '${answer}'.`);
                    {
                        const nextTarget = this.getNextTarget(node);
                        this.debugTransition(node.id, nextTarget, 'question target');
                        this.currentNodeId = nextTarget;
                    }
                    break;

                case 'decision':
                    if (!node.rules) {
                        throw new Error(`Engine Error: Decision node '${node.id}' has no rules.`);
                    }
                    {
                        const decisionTarget = this.decisionParser.evaluate(node.rules, node.id, (message) => {
                            this.debugLog(`Decision '${node.id}': ${message}`);
                        });
                        this.debugTransition(node.id, decisionTarget, 'decision rule match');
                        this.currentNodeId = decisionTarget;
                    }
                    break;

                case 'summary':
                    if (text) this.ui.print(`\n--- SUMMARY ---\n${text}\n---------------`);
                    {
                        const nextTarget = this.getNextTarget(node);
                        this.debugTransition(node.id, nextTarget, 'summary target');
                        this.currentNodeId = nextTarget;
                    }
                    break;

                case 'end':
                    if (text) this.ui.print(text);
                    this.debugLog(`Reached terminal node '${node.id}'.`);
                    this.printDebugStateSnapshot();
                    return; // Terminate execution

                default:
                    throw new Error(`Engine Error: Unknown node type '${(node as any).type}' on node '${node.id}'.`);
            }
        }
    }

    private getNextTarget(node: TreeNode): string {
        if (!node.target) {
            throw new Error(`Engine Error: Node '${node.id}' implies a direct jump but lacks a 'target' property.`);
        }
        return node.target;
    }

    private resolveStartNodeId(): string {
        if (this.tree.start && this.tree.start.type === 'start') {
            return 'start';
        }

        const fallbackStart = Object.values(this.tree).find((node) => node.type === 'start');
        return fallbackStart ? fallbackStart.id : 'start';
    }

    private debugLog(message: string): void {
        if (this.debug) {
            this.ui.print(`[DEBUG] ${message}`);
        }
    }

    private debugTransition(fromNode: string, toNode: string, reason: string): void {
        this.debugLog(`Transition: '${fromNode}' -> '${toNode}' (${reason}).`);
    }

    private printDebugStateSnapshot(): void {
        if (!this.debug) {
            return;
        }

        const state = this.stateManager.getState();
        this.debugLog(`Traversal Path: ${state.path.join(' -> ')}`);
        this.debugLog(`Answers: ${JSON.stringify(state.answers)}`);
        this.debugLog(`Axis Tallies: ${JSON.stringify(state.axisTallies)}`);
    }
}
