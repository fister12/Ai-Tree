import { TreeLoader } from './treeLoader';
import { StateManager } from './stateManager';
import { DecisionParser } from './decisionParser';
import { Interpolator } from './interpolator';
import { Engine } from './engine';
import { CLI } from './cli';

interface RuntimeOptions {
    debug: boolean;
    validateOnly: boolean;
    treeFile: string;
    help: boolean;
}

function parseRuntimeOptions(argv: string[]): RuntimeOptions {
    const options: RuntimeOptions = {
        debug: false,
        validateOnly: false,
        treeFile: 'reflection-tree.json',
        help: false
    };

    for (let index = 0; index < argv.length; index++) {
        const arg = argv[index];

        if (arg === '--debug') {
            options.debug = true;
            continue;
        }

        if (arg === '--validate') {
            options.validateOnly = true;
            continue;
        }

        if (arg === '--help' || arg === '-h') {
            options.help = true;
            continue;
        }

        if (arg.startsWith('--tree=')) {
            const value = arg.slice('--tree='.length).trim();
            if (value.length > 0) {
                options.treeFile = value;
            }
            continue;
        }

        if (arg === '--tree' && argv[index + 1]) {
            options.treeFile = argv[index + 1].trim();
            index++;
        }
    }

    return options;
}

function printUsage(): void {
    console.log('TreeAI Reflection CLI');
    console.log('Usage: npm start -- [--debug] [--validate] [--tree=<file>]');
    console.log('');
    console.log('Flags:');
    console.log('  --debug        Enables traversal debug logs.');
    console.log('  --validate     Validates the tree and exits without running a session.');
    console.log('  --tree=<file>  Uses an alternate tree file inside the tree folder.');
    console.log('  --help, -h     Shows this help message.');
}

async function main() {
    const options = parseRuntimeOptions(process.argv.slice(2));
    if (options.help) {
        printUsage();
        return;
    }

    const loader = new TreeLoader(options.treeFile);
    const treeData = loader.loadFile();
    const nodeCount = Object.keys(treeData).length;

    const cli = new CLI();
    cli.showSessionHeader(options.treeFile, options.debug);
    cli.printSuccess(`Tree validation passed (${nodeCount} nodes loaded).`);

    if (options.validateOnly) {
        cli.printSuccess('Validation-only mode complete.');
        cli.close();
        return;
    }

    const stateManager = new StateManager();
    const decisionParser = new DecisionParser(stateManager);
    const interpolator = new Interpolator(stateManager);

    const engine = new Engine(
        treeData,
        stateManager,
        decisionParser,
        interpolator,
        {
            print: (txt) => cli.print(txt),
            prompt: (txt, opts) => cli.prompt(txt, opts)
        },
        options.debug
    );

    try {
        await engine.run();
        cli.printSuccess('Session complete.');
    } catch (error) {
        if (error instanceof Error) {
            cli.printError(`Fatal Error: ${error.message}`);
        } else {
            cli.printError(`Unknown Fatal Error: ${String(error)}`);
        }
    } finally {
        cli.close();
    }
}

main();
