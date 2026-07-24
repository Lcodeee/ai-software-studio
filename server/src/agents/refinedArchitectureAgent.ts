import { askGemini } from "../services/geminiService";
import { callToolText } from "../tools/toolExecutor";
import { Artifacts } from "../artifacts";

export async function refinedArchitectureAgent(): Promise<string> {

    console.log("Refined Architecture Agent started...");

    const [productVision, softwareArchitecture] = await Promise.all([
        callToolText({ name: "read_file", arguments: { filename: Artifacts.PRODUCT_VISION } }),
        callToolText({ name: "read_file", arguments: { filename: Artifacts.SOFTWARE_ARCHITECTURE } })
    ]);

    const prompt = `
You are a Senior Software Architect specializing in breaking down systems into implementable modules.

You have been given a Product Vision and a Software Architecture document created by other agents.

Your job is to produce a precise Implementation Plan that a coding agent will use to implement the product module by module.

Rules:
- Each module must be self-contained and implementable independently
- Order modules by dependency (foundational modules first)
- Be specific about file paths, function signatures, and interfaces
- Each module should be small enough to implement in one focused coding session

The document must follow this exact structure:

# Implementation Plan

## Overview
Brief summary of the implementation strategy.

## Modules

### Module 1: [Name]
- **Description**: What this module does
- **Files to create**: List of file paths
- **Exports**: Key functions, classes, or types this module exposes
- **Dependencies**: Other modules or packages required
- **Implementation notes**: Specific details the coding agent must know

### Module 2: [Name]
...and so on for all modules

## Implementation Order
Ordered list of modules with a one-line reason for the ordering.

Return ONLY markdown.

---

Product Vision:
${productVision}

---

Software Architecture:
${softwareArchitecture}
`;

    const implementationPlan = await askGemini(prompt);

    const filePath = await callToolText({
        name: "write_file",
        arguments: { filename: Artifacts.IMPLEMENTATION_PLAN, content: implementationPlan }
    });

    console.log("Refined Architecture Agent finished.");

    return filePath;
}
