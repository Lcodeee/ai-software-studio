import { askGemini } from "../services/geminiService";
import { callToolText } from "../tools/toolExecutor";
import { Artifacts } from "../artifacts";

export async function softwareArchitectAgent(
    productVisionPath: string
): Promise<string> {

    console.log("Software Architect Agent started...");

    const productVision = await callToolText({
        name: "read_file",
        arguments: { filename: Artifacts.PRODUCT_VISION }
    });

    const prompt = `

You are a Senior Software Architect.

Another AI agent has already created the following Product Vision.

Your responsibility is ONLY to design the software architecture.

Use this technology stack:

Frontend
- React
- Vite
- TypeScript
- CSS

Backend
- Node.js
- Express
- TypeScript

AI
- Gemini (@google/genai)

Database
- PostgreSQL
- Neon
- pgvector

The document must include:

# Software Architecture

## High Level Overview

## Tech Stack

## System Components

## Database Design

## API Design

## AI Components

## Future MCP Integration

Return ONLY markdown.

Product Vision:

${productVision}

`;

    const architecture =
        await askGemini(prompt);

    const filePath = await callToolText({
        name: "write_file",
        arguments: { filename: Artifacts.SOFTWARE_ARCHITECTURE, content: architecture }
    });

    console.log("Software Architect Agent finished.");

    return filePath;

}