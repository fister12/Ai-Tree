import { StateManager } from './stateManager';

export class DecisionParser {
    constructor(private stateManager: StateManager) {}

    public evaluate(ruleString: string, contextNodeId?: string, debugLog?: (message: string) => void): string {
        const rules = ruleString
            .split(';')
            .map((rule) => rule.trim())
            .filter((rule) => rule.length > 0);

        for (let index = 0; index < rules.length; index++) {
            const rule = rules[index];
            const colonIndex = rule.indexOf(':');
            if (colonIndex <= 0 || colonIndex === rule.length - 1) {
                const warning = `DecisionParser: Malformed rule segment '${rule}'. Format must be condition:target.`;
                console.warn(warning);
                if (debugLog) {
                    debugLog(warning);
                }
                continue;
            }

            const conditionStr = rule.slice(0, colonIndex).trim();
            const target = rule.slice(colonIndex + 1).trim();
            const equalsIndex = conditionStr.indexOf('=');
            if (equalsIndex <= 0 || equalsIndex === conditionStr.length - 1) {
                const warning = `DecisionParser: Malformed condition '${conditionStr}'. Format must be key=val1|val2.`;
                console.warn(warning);
                if (debugLog) {
                    debugLog(warning);
                }
                continue;
            }

            const key = conditionStr.slice(0, equalsIndex).trim();
            const valueStr = conditionStr.slice(equalsIndex + 1).trim();
            const allowedValues = valueStr
                .split('|')
                .map((value) => value.trim())
                .filter((value) => value.length > 0);

            if (!key || allowedValues.length === 0) {
                const warning = `DecisionParser: Invalid condition '${conditionStr}' in rule '${rule}'.`;
                console.warn(warning);
                if (debugLog) {
                    debugLog(warning);
                }
                continue;
            }

            const actualValue = this.resolveConditionValue(key);
            const matched = actualValue.length > 0 && allowedValues.includes(actualValue);

            if (debugLog) {
                const scope = contextNodeId ? ` at ${contextNodeId}` : '';
                debugLog(
                    `Rule ${index + 1}/${rules.length}${scope}: ${conditionStr}:${target} | actual='${actualValue || '<empty>'}' | match=${matched}`
                );
            }

            if (matched) {
                return target;
            }
        }

        throw new Error(`DecisionParser failed to resolve a target for rules [${ruleString}]${contextNodeId ? ` at node '${contextNodeId}'` : ''}. Tree logic broken.`);
    }

    private resolveConditionValue(key: string): string {
        if (key === 'answer') {
            return this.stateManager.getLastAnswer();
        }

        if (key.endsWith('.dominant')) {
            const [axis] = key.split('.');
            return this.stateManager.getDominantDominant(axis);
        }

        const nodeId = key.endsWith('.answer') ? key.slice(0, -'.answer'.length) : key;
        return this.stateManager.getAnswer(nodeId) || '';
    }
}
