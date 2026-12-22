import { getModel } from "../config/llmModels.js"
import { generatePdf } from "../utils/generatePdf.js"
import { deductCredits } from "../utils/deductCredits.js"
import { checkAgentLimit } from "../config/agentLimit.js"
import fs from "fs"
import path from "path"

const FILES_DIR = path.resolve("./generated")
if (!fs.existsSync(FILES_DIR)) fs.mkdirSync(FILES_DIR, { recursive: true })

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
        const filename = `pdf-${Date.now()}.pdf`
        const filepath = path.join(FILES_DIR, filename)
        fs.writeFileSync(filepath, pdfBuffer)

        // Auto-delete after 1 hour
        setTimeout(() => { try { fs.unlinkSync(filepath) } catch {} }, 60 * 60 * 1000)

        const downloadUrl = `${process.env.AGENT_PUBLIC_URL}/api/agent/download/${filename}`

        return {
            ...state,
            aiResponse: `# PDF Generated ✅

**${data.title}**

📥 [Download PDF](${downloadUrl})

_Link expires in 1 hour._`
        }

    } catch (error) {
        console.log(error)
        return {
            ...state,
            aiResponse: error?.data?.message || "failed to generate pdf"
        }
    }
}
