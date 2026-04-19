export type NodeType = 'start' | 'question' | 'decision' | 'reflection' | 'bridge' | 'summary' | 'end';

export interface TreeNode {
    id: string;
    type: NodeType;
    text: string;
    options?: string[]; // Used by 'question' nodes
    target?: string;    // Direct jump, used by 'start', 'reflection', 'bridge', 'question' if no rules
    rules?: string;     // Decision routing logic: "answer=Tough|Frustrating:A1_LOW;answer=Good:A1_HIGH"
    signal?: string;    // State update, e.g., "axis1:internal"
    parentId?: string;  // Optional tracker back
}

export interface TreeData {
    [id: string]: TreeNode;
}

export interface AxisState {
    [key: string]: number; // e.g., { internal: 1, external: 0 }
}

export interface State {
    answers: Record<string, string>; // Maps nodeId to selected option
    axisTallies: Record<string, AxisState>; // e.g., axis1: { internal: 2, external: 0 }
    path: string[]; // For debug mode to print traversal
}
