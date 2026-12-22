import { checkAgentLimit } from "../config/agentLimit.js"
import { getModel } from "../config/llmModels.js"
import { deductCredits } from "../utils/deductCredits.js"

const extractJson = (str) => {
    // Strip markdown fences
    str = str.replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/i, "").trim()
    // Find first { and last } to extract JSON
    const start = str.indexOf("{")
    const end = str.lastIndexOf("}")
    if (start !== -1 && end !== -1) {
        return str.slice(start, end + 1)
    }
    return str
}

export const codingAgent = async (state) => {
    try {
        await checkAgentLimit(state.userId, "coding")

        const intentLlm = await getModel("intent")
        const llm = await getModel("coding")

        const intentRes = await intentLlm.invoke(`
You are an intent classifier. Return ONLY one word, nothing else:

CODE_GENERATION
CODE_REVIEW
CODE_EXPLANATION
DEBUGGING
OPTIMIZATION
CONVERSION
DOCUMENTATION

User Request: ${state.prompt}
        `)

        const intent = intentRes.content.trim().split(/\s+/)[0].toUpperCase()
        console.log("intent:", intent)

        if (intent === "CODE_GENERATION") {
            const prompt = `You are DreamAI Coding Agent.

Generate the requested project using HTML, CSS, and JavaScript.

IMPORTANT: Return ONLY a valid JSON object. No markdown. No explanation. No text before or after.

The JSON must follow this exact structure:
{"files":[{"name":"index.html","content":"..."},{"name":"style.css","content":"..."},{"name":"script.js","content":"..."}]}

Rules:
- Responsive modern UI
- Use CSS variables and flexbox/grid
- Use real Unsplash image URLs for images
- Single page

User Request: ${state.prompt}`

            const res = await llm.invoke(prompt)
            console.log("coding raw response length:", res.content.length)

            let data
            try {
                data = JSON.parse(extractJson(res.content))
            } catch (e) {
                console.log("JSON parse failed, raw:", res.content.slice(0, 500))
                // Try to build a simple response from the raw content
                throw new Error("LLM returned invalid JSON for code generation")
            }

            await deductCredits(state.userId, "coding")

            return {
                ...state,
                aiResponse: "Code Generated Successfully.",
                artifacts: [
                    {
                        id: Date.now(),
                        type: "Project",
                        files: data.files || [],
                        title: state.prompt
                    }
                ]
            }
        }

        // Non-generation intents
        const res = await llm.invoke(`
You are DreamAI Coding Agent. The user wants: ${intent}

Respond with clean Markdown only.

User Request: ${state.prompt}
        `)

        await deductCredits(state.userId, "coding")

        return {
            ...state,
            aiResponse: res.content,
            artifacts: []
        }

    } catch (error) {
        console.log("coding agent error:", error.message)
        return {
            ...state,
            aiResponse: error?.data?.message || "failed to generate code",
            artifacts: []
        }
    }
}
