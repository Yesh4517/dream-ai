import { getModel } from "../config/llmModels.js"
import { generatePdf } from "../utils/generatePdf.js"
import { deductCredits } from "../utils/deductCredits.js"
import { checkAgentLimit } from "../config/agentLimit.js"

const sanitizeJson = (str) => {
    return str.replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/i, "").trim()
}

export const pdfAgent = async (state) => {
    try {
        await checkAgentLimit(state.userId, "pdf")

        const llm = await getModel("pdf")
        const prompt = `
You are an expert document writer.

Return ONLY valid JSON. No markdown. No explanation.

Structure:

{
  "title": "",
  "subtitle": "",
  "sections": [
    {
      "heading": "",
      "points": []
    }
  ]
}

Generate 4-8 sections. Each section should have 3-6 concise bullet points.

Topic: ${state.prompt}
        `

        const res = await llm.invoke(prompt)
        let data
        try {
            data = JSON.parse(sanitizeJson(res.content))
        } catch (e) {
            throw new Error("LLM returned invalid JSON for PDF generation")
        }

        await deductCredits(state.userId, "pdf")

        const pdfBuffer = await generatePdf(data)
        const base64 = pdfBuffer.toString("base64")
        const dataUrl = `data:application/pdf;base64,${base64}`

        return {
            ...state,
            aiResponse: `# PDF Generated ✅

**${data.title}**

📥 [Download PDF](${dataUrl})

> Right-click the link → "Save link as" to download.`
        }

    } catch (error) {
        console.log(error)
        return {
            ...state,
            aiResponse: error?.data?.message || "failed to generate pdf"
        }
    }
}
