import * as fs from 'fs';
import * as path from 'path';
import { TreeData } from './types';

interface ParsedDecisionRule {
    key: string;
    allowedValues: string[];
    target: string;
}

export class TreeLoader {
    private treePath: string;

    constructor(fileName: string) {
        this.treePath = path.resolve(__dirname, '../tree', fileName);
    }

    public loadFile(): TreeData {
        try {
            const fileContent = fs.readFileSync(this.treePath, 'utf8');
            const data: TreeData = JSON.parse(fileContent);
            this.validateTree(data);
            return data;
        } catch (error) {
            throw new Error(`Failed to load reflection tree: ${error instanceof Error ? error.message : String(error)}`);
        }
    }

    private validateTree(data: TreeData): void {
        const validTypes = new Set(['start', 'question', 'decision', 'reflection', 'bridge', 'summary', 'end']);
        const nodeIds = Object.keys(data);
        const startNodes: string[] = [];
        const endNodes: string[] = [];
        const adjacency: Record<string, string[]> = {};
        const errors: string[] = [];

        for (const key of nodeIds) {
            const node = data[key];
            adjacency[key] = [];

            if (!node) {
                errors.push(`Node '${key}' is undefined.`);
                continue;
            }

            if (!node.id) {
                errors.push(`Node '${key}' is missing an 'id'.`);
            } else if (node.id !== key) {
                errors.push(`Node key '${key}' does not match node.id '${node.id}'.`);
            }

            if (!validTypes.has(node.type)) {
                errors.push(`Node '${key}' has invalid type '${String(node.type)}'.`);
                continue;
            }

            if (node.type === 'start') {
                startNodes.push(key);
            }
            if (node.type === 'end') {
                endNodes.push(key);
            }

            const hasTarget = typeof node.target === 'string' && node.target.trim().length > 0;
            const hasRules = typeof node.rules === 'string' && node.rules.trim().length > 0;

            if (hasTarget) {
                adjacency[key].push(node.target!.trim());
            }

            if (node.type === 'start' || node.type === 'reflection' || node.type === 'bridge' || node.type === 'summary') {
                if (!hasTarget) {
                    errors.push(`Node '${key}' (${node.type}) requires a non-empty 'target'.`);
                }
                if (hasRules) {
                    errors.push(`Node '${key}' (${node.type}) cannot declare 'rules'.`);
                }
            }

            if (node.type === 'question') {
                if (!node.options || node.options.length === 0) {
                    errors.push(`Question node '${key}' is missing non-empty 'options'.`);
                }
                if (!hasTarget) {
                    errors.push(`Question node '${key}' requires a non-empty 'target'.`);
                }
                if (hasRules) {
                    errors.push(`Question node '${key}' cannot declare 'rules'.`);
                }
                if (node.options && node.options.some((option) => option.trim().length === 0)) {
                    errors.push(`Question node '${key}' contains blank options.`);
                }
            }

            if (node.type === 'decision') {
                if (!hasRules) {
                    errors.push(`Decision node '${key}' requires non-empty 'rules'.`);
                }
                if (hasTarget) {
                    errors.push(`Decision node '${key}' cannot declare a direct 'target'.`);
                }
            }

            if (node.type === 'end' && (hasTarget || hasRules)) {
                errors.push(`End node '${key}' cannot declare 'target' or 'rules'.`);
            }

            if (hasRules) {
                const parsedRules = this.parseDecisionRules(node.rules!, key, errors);
                for (const parsedRule of parsedRules) {
                    adjacency[key].push(parsedRule.target);
                }
            }
        }

        if (!data.start || data.start.type !== 'start') {
            errors.push(`Tree must include a 'start' node with key 'start' and type 'start'.`);
        }

        if (startNodes.length === 0) {
            errors.push('Tree validation failed: No start node found.');
        }

        if (startNodes.length > 1) {
            errors.push(`Tree validation failed: Multiple start nodes found (${startNodes.join(', ')}).`);
        }

        if (endNodes.length === 0) {
            errors.push('Tree validation failed: No end node found.');
        }

        for (const [fromNode, targets] of Object.entries(adjacency)) {
            for (const target of targets) {
                if (!data[target]) {
                    errors.push(`Node '${fromNode}' targets non-existent node '${target}'.`);
                }
            }
        }

        for (const key of nodeIds) {
            const node = data[key];
            if (!node || node.type !== 'question' || !node.options || !node.target) {
                continue;
            }

            const decisionNode = data[node.target];
            if (!decisionNode || decisionNode.type !== 'decision' || !decisionNode.rules) {
                continue;
            }

            const parsedRules = this.parseDecisionRules(decisionNode.rules, decisionNode.id, []);
            const answerRules = parsedRules.filter((rule) => rule.key === 'answer');
            if (answerRules.length === 0) {
                continue;
            }

            const coveredAnswers = new Set(
                answerRules.flatMap((rule) => rule.allowedValues.map((value) => value.toLowerCase()))
            );

            const missingOptions = node.options.filter((option) => !coveredAnswers.has(option.toLowerCase()));
            if (missingOptions.length > 0) {
                errors.push(
                    `Decision node '${decisionNode.id}' is missing routes for options from question '${node.id}': ${missingOptions.join(', ')}.`
                );
            }
        }

        if (startNodes.length === 1) {
            const startNodeId = startNodes[0];
            const reachableNodes = this.collectReachableNodes(startNodeId, adjacency);
            const unreachableNodes = nodeIds.filter((nodeId) => !reachableNodes.has(nodeId));

            if (unreachableNodes.length > 0) {
                errors.push(`Unreachable nodes from '${startNodeId}': ${unreachableNodes.join(', ')}.`);
            }

            const deadEnds = Array.from(reachableNodes).filter(
                (nodeId) => data[nodeId].type !== 'end' && adjacency[nodeId].length === 0
            );

            if (deadEnds.length > 0) {
                errors.push(`Dead-end nodes without outgoing flow: ${deadEnds.join(', ')}.`);
            }

            const reverseAdjacency = this.buildReverseAdjacency(nodeIds, adjacency);
            const nodesThatCanReachEnd = this.collectNodesThatCanReachEnd(endNodes, reverseAdjacency);
            const nonTerminatingNodes = Array.from(reachableNodes).filter((nodeId) => !nodesThatCanReachEnd.has(nodeId));

            if (nonTerminatingNodes.length > 0) {
                errors.push(
                    `Nodes reachable from start but unable to reach an end node: ${nonTerminatingNodes.join(', ')}.`
                );
            }
        }

        if (errors.length > 0) {
            throw new Error(`Tree validation failed with ${errors.length} issue(s):\n- ${errors.join('\n- ')}`);
        }
    }

    private parseDecisionRules(ruleString: string, nodeId: string, errors: string[]): ParsedDecisionRule[] {
        const parsed: ParsedDecisionRule[] = [];
        const rules = ruleString
            .split(';')
            .map((rule) => rule.trim())
            .filter((rule) => rule.length > 0);

        if (rules.length === 0) {
            errors.push(`Decision node '${nodeId}' has an empty rule list.`);
            return parsed;
        }

        for (const rule of rules) {
            const colonIndex = rule.indexOf(':');
            if (colonIndex <= 0 || colonIndex === rule.length - 1) {
                errors.push(`Decision node '${nodeId}' has malformed rule '${rule}'. Expected condition:target.`);
                continue;
            }

            const condition = rule.slice(0, colonIndex).trim();
            const target = rule.slice(colonIndex + 1).trim();
            const equalsIndex = condition.indexOf('=');

            if (equalsIndex <= 0 || equalsIndex === condition.length - 1) {
                errors.push(
                    `Decision node '${nodeId}' has malformed condition '${condition}' in rule '${rule}'. Expected key=value.`
                );
                continue;
            }

            const key = condition.slice(0, equalsIndex).trim();
            const valuesRaw = condition.slice(equalsIndex + 1).trim();
            const allowedValues = valuesRaw
                .split('|')
                .map((value) => value.trim())
                .filter((value) => value.length > 0);

            if (!key || allowedValues.length === 0) {
                errors.push(`Decision node '${nodeId}' has invalid rule '${rule}'.`);
                continue;
            }

            parsed.push({
                key,
                allowedValues,
                target
            });
        }

        return parsed;
    }

    private collectReachableNodes(startNodeId: string, adjacency: Record<string, string[]>): Set<string> {
        const visited = new Set<string>();
        const stack = [startNodeId];

        while (stack.length > 0) {
            const current = stack.pop()!;
            if (visited.has(current)) {
                continue;
            }

            visited.add(current);
            for (const nextNode of adjacency[current] || []) {
                if (!visited.has(nextNode)) {
                    stack.push(nextNode);
                }
            }
        }

        return visited;
    }

    private buildReverseAdjacency(nodeIds: string[], adjacency: Record<string, string[]>): Record<string, string[]> {
        const reverseAdjacency: Record<string, string[]> = {};
        for (const nodeId of nodeIds) {
            reverseAdjacency[nodeId] = [];
        }

        for (const [fromNode, targets] of Object.entries(adjacency)) {
            for (const target of targets) {
                if (reverseAdjacency[target]) {
                    reverseAdjacency[target].push(fromNode);
                }
            }
        }

        return reverseAdjacency;
    }

    private collectNodesThatCanReachEnd(endNodes: string[], reverseAdjacency: Record<string, string[]>): Set<string> {
        const canReachEnd = new Set<string>();
        const queue = [...endNodes];

        while (queue.length > 0) {
            const current = queue.shift()!;
            if (canReachEnd.has(current)) {
                continue;
            }

            canReachEnd.add(current);
            for (const previousNode of reverseAdjacency[current] || []) {
                if (!canReachEnd.has(previousNode)) {
                    queue.push(previousNode);
                }
            }
        }

        return canReachEnd;
    }
}
