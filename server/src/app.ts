import express from "express";
import cors from "cors";
import dotenv from "dotenv";

import { runProjectWorkflow, pushToGitHub } from "./orchestrator/projectOrchestrator";
import { listTools, callTool } from "./tools/toolExecutor";


dotenv.config();

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {
    res.send(
        "AI Software Studio API is running"
    );
});


// MCP: tools/list
app.get("/mcp/tools", (_, res) => {
    res.json({ tools: listTools() });
});

// MCP: tools/call
app.post("/mcp/tools/call", async (req, res) => {
    const { name, arguments: args } = req.body;
    const result = await callTool({ name, arguments: args });
    res.json(result);
});

app.post("/api/push", async (req, res) => {
    try {
        const message = req.body.message || "chore: push project";
        const url = await pushToGitHub(message);
        res.json({ url });
    } catch (err: any) {
        res.status(500).json({ error: err.message });
    }
});

const jobs: Record<string, { status: string; result?: object; error?: string }> = {};

app.post(
    "/api/project",
    (req, res) => {
        const { idea } = req.body;

        if (!idea) {
            return res.status(400).json({ error: "Project idea is required" });
        }

        const jobId = Date.now().toString();
        jobs[jobId] = { status: "running" };

        runProjectWorkflow(idea)
            .then(result => { jobs[jobId] = { status: "done", result }; })
            .catch(err => { jobs[jobId] = { status: "failed", error: err.message }; });

        res.json({ jobId, status: "running" });
    }
);

app.get(
    "/api/project/:jobId",
    (req, res) => {
        const job = jobs[req.params.jobId];
        if (!job) return res.status(404).json({ error: "Job not found" });
        res.json(job);
    }
);



app.listen(PORT, () => {

    console.log(
        `Server running on http://localhost:${PORT}`
    );

});