import { ToolRegistry } from "./index";

export interface ToolInputSchema {
    type: "object";
    properties: Record<string, { type: string; description: string }>;
    required: string[];
}

export interface Tool {
    name: string;
    description: string;
    inputSchema: ToolInputSchema;
    execute: (args: Record<string, string>) => Promise<string>;
}

// MCP protocol types
export interface MCPContent {
    type: "text";
    text: string;
}

export interface MCPToolResult {
    content: MCPContent[];
    isError?: boolean;
}

export interface MCPToolDefinition {
    name: string;
    description: string;
    inputSchema: ToolInputSchema;
}

export interface ToolCall {
    name: string;
    arguments: Record<string, string>;
}

// MCP: tools/list
export function listTools(): MCPToolDefinition[] {
    return (ToolRegistry as Tool[]).map(({ name, description, inputSchema }) => ({
        name,
        description,
        inputSchema
    }));
}

// MCP: tools/call
export async function callTool(call: ToolCall): Promise<MCPToolResult> {
    const tool = (ToolRegistry as Tool[]).find(t => t.name === call.name);
    if (!tool) {
        return {
            isError: true,
            content: [{ type: "text", text: `Unknown tool: "${call.name}"` }]
        };
    }
    try {
        const result = await tool.execute(call.arguments);
        return { content: [{ type: "text", text: result }] };
    } catch (err: any) {
        return {
            isError: true,
            content: [{ type: "text", text: err.message }]
        };
    }
}

// Helper to unwrap MCP result text, throws on error
export async function callToolText(call: ToolCall): Promise<string> {
    const result = await callTool(call);
    if (result.isError) throw new Error(result.content[0].text);
    return result.content[0].text;
}
