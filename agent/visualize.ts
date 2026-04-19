import * as fs from 'fs';
import * as path from 'path';
import { TreeLoader } from './treeLoader';

function generateMermaid() {
    console.log('Generating tree visualization...');
    
    const loader = new TreeLoader('reflection-tree.json');
    const tree = loader.loadFile();

    let mermaid = 'graph TD\n';

    for (const key of Object.keys(tree)) {
        const node = tree[key];
        
        // Clean up text to avoid breaking Mermaid syntax
        const safeText = (node.text || node.id).replace(/"/g, "'").replace(/[\[\]\(\)\{\}]/g, '').substring(0, 40);
        const nodeLabel = `**${node.id}**<br/>_${node.type}_<br/>${safeText}${safeText.length === 40 ? '...' : ''}`;
        
        // Use different shapes based on node type
        let shapeOpen = '[';
        let shapeClose = ']';
        
        if (node.type === 'question') {
            shapeOpen = '{'; shapeClose = '}'; // Diamond
        } else if (node.type === 'decision') {
            shapeOpen = '{{'; shapeClose = '}}'; // Hexagon
        } else if (node.type === 'start' || node.type === 'end') {
            shapeOpen = '(['; shapeClose = '])'; // Pill
        }

        mermaid += `    ${node.id}${shapeOpen}"${nodeLabel}"${shapeClose}\n`;

        // Draw edges
        if (node.target) {
            mermaid += `    ${node.id} --> ${node.target}\n`;
        }

        if (node.rules) {
            const rules = node.rules.split(';');
            for (const rule of rules) {
                const [condition, target] = rule.split(':');
                const safeCondition = condition.replace(/"/g, "'");
                mermaid += `    ${node.id} -- "${safeCondition}" --> ${target}\n`;
            }
        }
    }

    const outputFilePath = path.resolve(__dirname, '../tree-visualization.md');
    fs.writeFileSync(outputFilePath, '# Reflection Tree Graph\n\nPreview this file in VS Code (Right click -> Open Preview) to see the graph.\n\n```mermaid\n' + mermaid + '\n```\n');
    
    console.log(`\nSuccessfully generated graph at: ${outputFilePath}`);
    console.log('To view it, open the file in VS Code and click the "Open Preview to the Side" button (or press Ctrl+Shift+V / Cmd+Shift+V).\n');
}

generateMermaid();
