import { Tool } from "./toolExecutor";

const GITHUB_API = "https://api.github.com";

async function githubRequest(path: string, method: string, body?: object) {
    const res = await fetch(`${GITHUB_API}${path}`, {
        method,
        headers: {
            Authorization: `Bearer ${process.env.GITHUB_TOKEN}`,
            Accept: "application/vnd.github+json",
            "Content-Type": "application/json"
        },
        body: body ? JSON.stringify(body) : undefined
    });

    if (!res.ok) {
        const err = await res.text();
        throw new Error(`GitHub API error ${res.status}: ${err}`);
    }

    return res.json();
}

export const GitHubTool: Tool = {
    name: "commit_and_push",
    description: "Create or update a file in a GitHub repository and commit it.",
    inputSchema: {
        type: "object",
        properties: {
            repo: { type: "string", description: "Repository in owner/repo format" },
            path: { type: "string", description: "File path in the repository" },
            content: { type: "string", description: "File content to commit" },
            message: { type: "string", description: "Commit message" },
            branch: { type: "string", description: "Branch to commit to (default: main)" }
        },
        required: ["repo", "path", "content", "message"]
    },
    async execute({ repo, path, content, message, branch = "main" }) {
        let sha: string | undefined;
        try {
            const existing: any = await githubRequest(
                `/repos/${repo}/contents/${path}?ref=${branch}`,
                "GET"
            );
            sha = existing.sha;
        } catch {
            // File doesn't exist yet
        }

        const result: any = await githubRequest(
            `/repos/${repo}/contents/${path}`,
            "PUT",
            {
                message,
                content: Buffer.from(content).toString("base64"),
                branch,
                ...(sha ? { sha } : {})
            }
        );

        return result.commit.html_url;
    }
};

export const CommitFilesTool: Tool = {
    name: "commit_files",
    description: "Commit multiple files to a GitHub repository in a single commit using the Git Trees API.",
    inputSchema: {
        type: "object",
        properties: {
            repo: { type: "string", description: "Repository in owner/repo format" },
            message: { type: "string", description: "Commit message" },
            branch: { type: "string", description: "Branch to commit to (default: main)" },
            files: { type: "string", description: "JSON array of {path, content} objects" }
        },
        required: ["repo", "message", "files"]
    },
    async execute({ repo, message, files, branch = "main" }) {
        const fileList: { path: string; content: string }[] = JSON.parse(files);

        // Get latest commit SHA
        const ref: any = await githubRequest(`/repos/${repo}/git/ref/heads/${branch}`, "GET");
        const latestCommitSha = ref.object.sha;

        // Get base tree SHA
        const commit: any = await githubRequest(`/repos/${repo}/git/commits/${latestCommitSha}`, "GET");
        const baseTreeSha = commit.tree.sha;

        // Create blobs for each file
        const treeItems = await Promise.all(
            fileList.map(async ({ path, content }) => {
                const blob: any = await githubRequest(`/repos/${repo}/git/blobs`, "POST", {
                    content: Buffer.from(content).toString("base64"),
                    encoding: "base64"
                });
                return { path, mode: "100644", type: "blob", sha: blob.sha };
            })
        );

        // Create new tree
        const tree: any = await githubRequest(`/repos/${repo}/git/trees`, "POST", {
            base_tree: baseTreeSha,
            tree: treeItems
        });

        // Create commit
        const newCommit: any = await githubRequest(`/repos/${repo}/git/commits`, "POST", {
            message,
            tree: tree.sha,
            parents: [latestCommitSha]
        });

        // Update branch ref
        await githubRequest(`/repos/${repo}/git/refs/heads/${branch}`, "PATCH", {
            sha: newCommit.sha
        });

        return newCommit.html_url;
    }
};
