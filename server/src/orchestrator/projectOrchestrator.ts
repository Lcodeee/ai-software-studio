import { productManagerAgent } from "../agents/productManagerAgent";
import { softwareArchitectAgent } from "../agents/softwareArchitectAgent";
import { refinedArchitectureAgent } from "../agents/refinedArchitectureAgent";
import { stepsImplementorAgent } from "../agents/stepsImplementorAgent";
import { stepTesterAgent } from "../agents/stepTesterAgent";
import { callToolText } from "../tools/toolExecutor";
import { Artifacts } from "../artifacts";
import fs from "fs/promises";
import path from "path";

const MAX_RETRIES = 3;
const projectRoot = path.join(__dirname, "../../../..");
const ignored = ["node_modules", ".git", "dist", "build", "artifacts", "output", ".env"];

function parseModules(implementationPlan: string): string[] {
    const matches = implementationPlan.match(/###\s+Module\s+\d+:\s+(.+)/g) || [];
    return matches.map(m => m.replace(/###\s+Module\s+\d+:\s+/, "").trim());
}

async function getProjectFiles(): Promise<{ path: string; content: string }[]> {
    const files: { path: string; content: string }[] = [];
    async function walk(dir: string) {
        const entries = await fs.readdir(dir, { withFileTypes: true });
        for (const entry of entries) {
            if (ignored.includes(entry.name)) continue;
            const full = path.join(dir, entry.name);
            if (entry.isDirectory()) await walk(full);
            else {
                try {
                    files.push({
                        path: path.relative(projectRoot, full),
                        content: await fs.readFile(full, "utf-8")
                    });
                } catch { /* skip binary files */ }
            }
        }
    }
    await walk(projectRoot);
    return files;
}

export async function pushToGitHub(message: string) {
    const repo = process.env.GITHUB_REPO;
    if (!repo) throw new Error("GITHUB_REPO not set in .env");
    const files = await getProjectFiles();
    if (files.length === 0) throw new Error("No files found to commit");
    const commitUrl = await callToolText({
        name: "commit_files",
        arguments: { repo, message, files: JSON.stringify(files) }
    });
    console.log(`📦 Pushed → ${commitUrl}`);
    return commitUrl;
}

async function commitModuleToGitHub(moduleName: string) {
    try {
        await pushToGitHub(`feat: implement module "${moduleName}"`);
    } catch (err: any) {
        console.log(`⚠️ GitHub commit failed: ${err.message}`);
    }
}

export async function runProjectWorkflow(idea: string) {

    console.log("==================================");
    console.log("Starting AI Project Workflow");
    console.log("==================================");

    console.log("Running Product Manager Agent...");
    const productVisionPath = await productManagerAgent(idea);

    console.log("Running Software Architect Agent...");
    const architecturePath = await softwareArchitectAgent(productVisionPath);

    console.log("Running Refined Architecture Agent...");
    const implementationPlanPath = await refinedArchitectureAgent();

    const implementationPlan = await callToolText({
        name: "read_file",
        arguments: { filename: Artifacts.IMPLEMENTATION_PLAN }
    });

    const modules = parseModules(implementationPlan);
    console.log(`Found ${modules.length} modules to implement:`, modules);

    const implementedModules: string[] = [];

    for (const moduleName of modules) {

        console.log(`\n--- Implementing module: "${moduleName}" ---`);

        let passed = false;
        let attempts = 0;

        while (!passed && attempts < MAX_RETRIES) {
            attempts++;
            console.log(`Attempt ${attempts}/${MAX_RETRIES}...`);

            await stepsImplementorAgent(moduleName);

            const result = await stepTesterAgent(moduleName);

            if (result.passed) {
                console.log(`✅ "${moduleName}" passed tests.`);
                await commitModuleToGitHub(moduleName);
                passed = true;
            } else {
                console.log(`❌ "${moduleName}" failed: ${result.feedback}`);
                if (attempts >= MAX_RETRIES) {
                    console.log(`⚠️ Max retries reached for "${moduleName}", moving on.`);
                }
            }
        }

        implementedModules.push(moduleName);
    }

    console.log("\n==================================");
    console.log("Workflow completed.");
    console.log("==================================");

    return {
        productVision: productVisionPath,
        softwareArchitecture: architecturePath,
        implementationPlan: implementationPlanPath,
        implementedModules
    };
}
