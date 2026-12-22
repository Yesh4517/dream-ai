import { checkAgentLimit } from "../config/agentLimit.js"
import { getModel } from "../config/llmModels.js"
import { deductCredits } from "../utils/deductCredits.js"

const sanitizeJson = (str) => {
    return str.replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/i, "").trim()
}

export const codingAgent = async (state) => {
    try {
        await checkAgentLimit(state.userId, "coding")

        const intentLlm = await getModel("intent")
        const llm = await getModel("coding")

        const intentRes = await intentLlm.invoke(`
You are an intent classifier.

Return ONLY one of these exact values with no extra text:

CODE_GENERATION
CODE_REVIEW
CODE_EXPLANATION
DEBUGGING
OPTIMIZATION
CONVERSION
DOCUMENTATION

User Request:
${state.prompt}
        `)

        const intent = intentRes.content.trim().split("\n")[0].trim()

        if (intent === "CODE_GENERATION") {
            const prompt = `
You are DreamAI Coding Agent.

Generate the requested project.

Default stack:
- HTML
- CSS
- JavaScript

Use React / Next.js / Vue ONLY if explicitly requested.

Rules:
- Responsive
- Modern UI
- CSS Variables
- Flexbox/Grid
- Smooth Scroll
- Hover Effects
- Beautiful spacing
- Single page unless user asks otherwise.

IMAGES: Always use real Unsplash images. Never use placeholders.

Return ONLY valid JSON. No markdown. No explanation. No code block.

Schema:

{
  "files": [
    {
      "name": "index.html",
      "content": "..."
    },
    {
      "name": "style.css",
      "content": "..."
    },
    {
      "name": "script.js",
      "content": "..."
    }
  ]
}

Output must start with { and end with }

User Request:
${state.prompt}
            `
            const res = await llm.invoke(prompt)
            let data
            try {
                data = JSON.parse(sanitizeJson(res.content))
            } catch (e) {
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

        // For non-generation intents (review, debug, explain, etc.)
        const res = await llm.invoke(`
You are DreamAI Coding Agent.

The user's request type is: ${intent}

Respond with clean Markdown only.

Use headings like:

# Overview

## Explanation

## Problems

## Improvements

## Best Practices

## Optimized Code (if needed)

User Request:

${state.prompt}
        `)

        await deductCredits(state.userId, "coding")

        return {
            ...state,
            aiResponse: res.content,
            artifacts: []
        }

    } catch (error) {
        console.log(error)
        return {
            ...state,
            aiResponse: error?.data?.message || "failed to generate code",
            artifacts: []
        }
    }
}
