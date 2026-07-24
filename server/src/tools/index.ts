import { ReadFileTool, WriteFileTool, WriteCodeFileTool } from "./fileTool";
import { GitHubTool, CommitFilesTool } from "./githubTool";

export const ToolRegistry = [
    ReadFileTool,
    WriteFileTool,
    WriteCodeFileTool,
    GitHubTool,
    CommitFilesTool,
];
