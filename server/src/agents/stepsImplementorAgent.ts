import { askGemini } from "../services/geminiService";
import { callToolText } from "../tools/toolExecutor";
import { Artifacts } from "../artifacts";

function parseCodeFiles(markdown: string): { filepath: string; content: string }[] {
    const results: { filepath: string; content: string }[] = [];
    const fileBlockRegex = /###\s+`([^`]+)`\s*\n```[\w]*\n([\s\S]*?)```/g;
    let match;
    while ((match = fileBlockRegex.exec(markdown)) !== null) {
        results.push({ filepath: match[1].trim(), content: match[2] });
    }
    return results;
}

export async function stepsImplementorAgent(
    moduleName: string
): Promise<string> {

    console.log(`Steps Implementor Agent: implementing "${moduleName}"...`);

    const [productVision, softwareArchitecture, implementationPlan] = await Promise.all([
        callToolText({ name: "read_file", arguments: { filename: Artifacts.PRODUCT_VISION } }),
        callToolText({ name: "read_file", arguments: { filename: Artifacts.SOFTWARE_ARCHITECTURE } }),
        callToolText({ name: "read_file", arguments: { filename: Artifacts.IMPLEMENTATION_PLAN } })
    ]);

    const prompt = `
You are an expert software engineer implementing one module at a time.

You must implement ONLY the following module: "${moduleName}"

Do NOT implement any other modules.

Use this technology stack:
Frontend: React, Vite, TypeScript, CSS
Backend: Node.js, Express, TypeScript
AI: Gemini (@google/genai)
Database: PostgreSQL, Neon, pgvector

Output a markdown document with the following structure:

# Implementation: ${moduleName}

## Files

### \`path/to/file.ts\`
\`\`\`typescript
// full file content here
\`\`\`

### \`path/to/another/file.ts\`
\`\`\`typescript
// full file content here
\`\`\`

## Summary
Brief description of what was implemented and any important decisions made.

Return ONLY markdown.

---

Product Vision:
${productVision}

---

Software Architecture:
${softwareArchitecture}

---

Implementation Plan:
${implementationPlan}
`;

    const implementation = await askGemini(prompt);

    // Save the markdown artifact
    const filename = `implementation-${moduleName.toLowerCase().replace(/\s+/g, "-")}.md`;
    await callToolText({ name: "write_file", arguments: { filename, content: implementation } });

    const codeFiles = parseCodeFiles(implementation);
    console.log(`Steps Implementor Agent: writing ${codeFiles.length} code files for "${moduleName}"...`);

    await Promise.all(
        codeFiles.map(({ filepath, content }) =>
            callToolText({ name: "write_code_file", arguments: { filepath, content } })
        )
    );

    console.log(`Steps Implementor Agent: "${moduleName}" done.`);

    return moduleName;
}
