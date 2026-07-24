import fs from "fs/promises";
import path from "path";
import { Tool } from "./toolExecutor";

const artifactsFolder = path.join(__dirname, "../../artifacts");
const outputFolder = path.join(__dirname, "../../output");

export const ReadFileTool: Tool = {
    name: "read_file",
    description: "Read a markdown artifact by filename.",
    inputSchema: {
        type: "object",
        properties: {
            filename: { type: "string", description: "Name of the file to read" }
        },
        required: ["filename"]
    },
    async execute({ filename }) {
        return fs.readFile(path.join(artifactsFolder, filename), "utf-8");
    }
};

export const WriteFileTool: Tool = {
    name: "write_file",
    description: "Write content to a markdown artifact.",
    inputSchema: {
        type: "object",
        properties: {
            filename: { type: "string", description: "Name of the file to write" },
            content: { type: "string", description: "Markdown content to write" }
        },
        required: ["filename", "content"]
    },
    async execute({ filename, content }) {
        await fs.mkdir(artifactsFolder, { recursive: true });
        const filePath = path.join(artifactsFolder, filename);
        await fs.writeFile(filePath, content, "utf-8");
        return filePath;
    }
};

export const WriteCodeFileTool: Tool = {
    name: "write_code_file",
    description: "Write an actual source code file to the output project directory.",
    inputSchema: {
        type: "object",
        properties: {
            filepath: { type: "string", description: "Relative file path, e.g. src/server/index.ts" },
            content: { type: "string", description: "Source code content" }
        },
        required: ["filepath", "content"]
    },
    async execute({ filepath, content }) {
        const fullPath = path.join(outputFolder, filepath);
        await fs.mkdir(path.dirname(fullPath), { recursive: true });
        await fs.writeFile(fullPath, content, "utf-8");
        return fullPath;
    }
};
