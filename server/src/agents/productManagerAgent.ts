import { askGemini } from "../services/geminiService";
import { callToolText } from "../tools/toolExecutor";
import { Artifacts } from "../artifacts";

export async function productManagerAgent(
    productIdea: string
): Promise<string> {

    console.log("Product Manager Agent started...");

    const prompt = `

You are a senior Product Manager.

The user wants to develop this software product:

${productIdea}

Create a Product Vision document.

The document must include:

# Product Vision

## Product Name

## Problem Statement

## Target Users

## Main Features

## Success Metrics

Your output will be consumed by another AI agent.

Be explicit.

Return only markdown.

`;

    const productVision =
        await askGemini(prompt);

    const filePath = await callToolText({
        name: "write_file",
        arguments: { filename: Artifacts.PRODUCT_VISION, content: productVision }
    });

    console.log("Product Manager Agent finished.");

    return filePath;

}