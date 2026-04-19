import * as readline from 'readline';

const ANSI = {
    reset: '\x1b[0m',
    bold: '\x1b[1m',
    dim: '\x1b[2m',
    cyan: '\x1b[36m',
    green: '\x1b[32m',
    yellow: '\x1b[33m',
    red: '\x1b[31m'
};

export class CLI {
    private rl: readline.Interface;

    constructor() {
        this.rl = readline.createInterface({
            input: process.stdin,
            output: process.stdout
        });
    }

    public print(text: string): void {
        console.log(text);
    }

    public showSessionHeader(treeFile: string, debug: boolean): void {
        const line = '='.repeat(58);
        console.log(`\n${ANSI.cyan}${line}${ANSI.reset}`);
        console.log(`${ANSI.bold}${ANSI.cyan}TreeAI Deterministic Reflection${ANSI.reset}`);
        console.log(`${ANSI.dim}Tree File:${ANSI.reset} ${treeFile}`);
        console.log(`${ANSI.dim}Mode:${ANSI.reset} ${debug ? 'debug' : 'standard'}`);
        console.log(`${ANSI.dim}Tip:${ANSI.reset} type q to quit at any prompt.`);
        console.log(`${ANSI.cyan}${line}${ANSI.reset}\n`);
    }

    public printSuccess(text: string): void {
        console.log(`${ANSI.green}${text}${ANSI.reset}`);
    }

    public printError(text: string): void {
        console.log(`${ANSI.red}${text}${ANSI.reset}`);
    }

    public async prompt(text: string, options: string[]): Promise<string> {
        return new Promise((resolve) => {
            console.log(`\n${ANSI.bold}${text}${ANSI.reset}`);
            options.forEach((opt, idx) => {
                console.log(`  ${ANSI.cyan}[${idx + 1}]${ANSI.reset} ${opt}`);
            });
            console.log(`  ${ANSI.dim}(Enter a number, option text, or q to exit)${ANSI.reset}`);

            const ask = () => {
                this.rl.question(`${ANSI.green}Your choice > ${ANSI.reset}`, (answer) => {
                    const rawAnswer = answer.trim();

                    if (/^(q|quit|exit)$/i.test(rawAnswer)) {
                        this.printSuccess('Session ended by user.');
                        this.close();
                        process.exit(0);
                    }

                    const choiceIndex = parseInt(rawAnswer, 10) - 1;

                    // Strictly validate the numbered input bounds to guarantee deterministic output constraint
                    if (Number.isNaN(choiceIndex) || choiceIndex < 0 || choiceIndex >= options.length) {
                        const textMatch = options.find((option) => option.toLowerCase() === rawAnswer.toLowerCase());
                        if (textMatch) {
                            resolve(textMatch);
                            return;
                        }

                        this.printError(`Invalid choice. Enter 1-${options.length}, exact option text, or q.`);
                        ask(); // Re-prompt
                    } else {
                        resolve(options[choiceIndex]);
                    }
                });
            };

            ask();
        });
    }

    public close(): void {
        this.rl.close();
    }
}
