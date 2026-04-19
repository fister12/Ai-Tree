import { TreeLoader } from './treeLoader';

function resolveTreeFile(argv: string[]): string {
    const provided = argv[0]?.trim();
    return provided && provided.length > 0 ? provided : 'reflection-tree.json';
}

function main(): void {
    const treeFile = resolveTreeFile(process.argv.slice(2));

    try {
        const loader = new TreeLoader(treeFile);
        const tree = loader.loadFile();
        const nodeCount = Object.keys(tree).length;

        console.log(`Tree validation succeeded for '${treeFile}' (${nodeCount} nodes).`);
        process.exit(0);
    } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        console.error(`Tree validation failed for '${treeFile}':\n${message}`);
        process.exit(1);
    }
}

main();
