import { exec } from "child_process";
import path from "path";

export interface TestResult {
    passed: boolean;
    feedback: string;
}

const outputFolder = path.join(__dirname, "../../output");

export async function stepTesterAgent(
    moduleName: string
): Promise<TestResult> {

    console.log(`Step Tester Agent: testing "${moduleName}"...`);

    return new Promise((resolve) => {
        exec(
            `tsc --noEmit --allowJs --checkJs false --strict false --skipLibCheck 2>&1 || true`,
            { cwd: outputFolder },
            (_, stdout) => {
                const errors = stdout.trim();
                if (errors) {
                    console.log(`❌ tsc errors in "${moduleName}":\n${errors}`);
                    resolve({ passed: false, feedback: errors });
                } else {
                    resolve({ passed: true, feedback: "just a stub test" });
                }
            }
        );
    });
}
